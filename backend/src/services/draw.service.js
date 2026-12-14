const { randomInt } = require('node:crypto');
const supabase = require('../config/supabase');

// Draw type to numbers count mapping
const DRAW_TYPE_NUMBERS = {
  '3match': 3,
  '4match': 4,
  '5match': 5,
};

// Prize pool allocation percentages
const PRIZE_ALLOCATION = {
  '5match': 0.40,
  '4match': 0.35,
  '3match': 0.25,
};

// Score range for draw numbers
const MIN_NUMBER = 1;
const MAX_NUMBER = 45;

/**
 * Generate random draw numbers
 */
const generateRandomNumbers = (count) => {
  const numbers = new Set();
  while (numbers.size < count) {
    numbers.add(randomInt(MIN_NUMBER, MAX_NUMBER + 1));
  }
  return Array.from(numbers).sort((a, b) => a - b);
};

/**
 * Generate weighted numbers based on user score frequencies
 */
const generateAlgorithmicNumbers = async (count) => {
  // Aggregate all user scores and weight by frequency
  const { data: scores } = await supabase
    .from('scores')
    .select('score');

  if (!scores || scores.length === 0) {
    return generateRandomNumbers(count);
  }

  // Build frequency map
  const frequencyMap = {};
  scores.forEach(({ score }) => {
    if (score < MIN_NUMBER || score > MAX_NUMBER) return;
    frequencyMap[score] = (frequencyMap[score] || 0) + 1;
  });

  // Build weighted array
  const weightedPool = [];
  Object.entries(frequencyMap).forEach(([score, freq]) => {
    for (let i = 0; i < freq; i++) {
      weightedPool.push(parseInt(score));
    }
  });

  // Select unique weighted numbers
  const selected = new Set();
  let attempts = 0;
  while (weightedPool.length && selected.size < count && attempts < 1000) {
    const idx = randomInt(weightedPool.length);
    selected.add(weightedPool[idx]);
    attempts++;
  }

  // Fill remaining with random if needed
  while (selected.size < count) {
    selected.add(randomInt(MIN_NUMBER, MAX_NUMBER + 1));
  }

  return Array.from(selected).sort((a, b) => a - b);
};

/**
 * Count matches between user numbers and winning numbers
 */
const countMatches = (userNumbers, winningNumbers) => {
  const winningSet = new Set(winningNumbers);
  return [...new Set(userNumbers)].filter((n) => winningSet.has(n)).length;
};

function isCurrent(sub, now) {
  const start = sub.starts_at || sub.current_period_start;
  const end = sub.expires_at || sub.current_period_end;
  return sub.status === 'active' && (!start || Date.parse(start) <= now) && (!end || Date.parse(end) > now);
}

// Sum annualized amounts in paise before dividing, so yearly rounding is applied once.
async function monthlyRevenue(now) {
  let annualPaise = 0;
  const size = 500;
  for (let offset = 0; ; offset += size) {
    const {data, error} = await supabase.from('subscriptions')
      .select('id, plan, status, amount, currency, starts_at, expires_at, current_period_start, current_period_end')
      .eq('status', 'active').order('id').range(offset, offset + size - 1);
    if (error) throw error;
    for (const sub of data) {
      if (!isCurrent(sub, now) || (sub.currency && sub.currency !== 'INR')) continue;
      const paise = Math.round(Number(sub.amount) * 100);
      if (!Number.isSafeInteger(paise) || paise < 0) throw new Error('Invalid subscription amount');
      annualPaise += paise * (sub.plan === 'yearly' ? 1 : 12);
    }
    if (data.length < size) return Math.round(annualPaise / 12);
  }
}

async function prepareDraw({draw_type, mode, draw_date, jackpot_amount = 0}) {
  const jackpot = Math.round(Number(jackpot_amount) * 100);
  if (!Object.hasOwn(DRAW_TYPE_NUMBERS, draw_type) || !['random','algorithmic'].includes(mode)
      || !Number.isSafeInteger(jackpot) || jackpot < 0) {
    throw Object.assign(new Error('Invalid draw type, mode or rollover.'), {statusCode:400});
  }
  const count = DRAW_TYPE_NUMBERS[draw_type];
  const now = Date.now();
  const revenue = await monthlyRevenue(now);
  const pool = Math.round(revenue * PRIZE_ALLOCATION[draw_type]) + jackpot;
  const numbers = mode === 'algorithmic' ? await generateAlgorithmicNumbers(count) : generateRandomNumbers(count);
  const entries = [];
  for (let offset = 0; ; offset += 500) {
    const {data, error} = await supabase.from('users')
      .select('id, subscriptions!inner (status, starts_at, expires_at, current_period_start, current_period_end), scores (score, score_date)')
      .eq('subscriptions.status','active').eq('is_active',true).order('id').range(offset,offset+499);
    if (error) throw error;
    for (const user of data) {
      if (!user.subscriptions.some(sub => isCurrent(sub,now))) continue;
      const played = user.scores.filter(s => s.score >= MIN_NUMBER && s.score <= MAX_NUMBER)
        .sort((a,b) => b.score_date.localeCompare(a.score_date)).slice(0,5).map(s=>s.score);
      if (!played.length) continue;
      const matches = countMatches(played, numbers);
      entries.push({user_id:user.id, numbers_played:played, matches, is_winner:matches === count});
    }
    if (data.length < 500) break;
  }
  return {
    record:{draw_type, mode, draw_date, winning_numbers:numbers, prize_pool:pool/100, jackpot_amount:jackpot/100},
    entries, monthly_revenue:revenue/100
  };
}

async function simulate(params) {
  const {record, entries, monthly_revenue} = await prepareDraw(params);
  return {...record, monthly_revenue, simulated:true, total_entries:entries.length,
    winners_count:entries.filter(e => e.is_winner).length};
}

async function runDraw(params) {
  const {record, entries} = await prepareDraw(params);
  const {data:draw, error} = await supabase.from('draws')
    .insert({...record, status:'simulated', created_by:params.created_by}).select().single();
  if (error) throw error;
  if (entries.length) {
    const {error:saveError} = await supabase.from('draw_entries')
      .insert(entries.map(entry => ({...entry, draw_id:draw.id})));
    if (saveError) throw saveError;
  }
  return draw;
}

/**
 * Create winner verification records after publish
 */
const createWinnerVerifications = async (drawId) => {
  const { data: draw, error: drawError } = await supabase
    .from('draws')
    .select('prize_pool, winning_numbers, draw_type')
    .eq('id', drawId)
    .single();

  if (drawError) throw drawError;
  const { data: winnerEntries, error: winnerError } = await supabase
    .from('draw_entries')
    .select('id, user_id')
    .eq('draw_id', drawId)
    .eq('is_winner', true);

  if (winnerError) throw winnerError;
  if (!winnerEntries || winnerEntries.length === 0) {
    // Jackpot rolls over
    await supabase.from('draws').update({ jackpot_rolled_over: true }).eq('id', drawId);
    return;
  }

  const paise = Math.round(Number(draw.prize_pool) * 100);
  const prizeShare = Math.floor(paise / winnerEntries.length);

  const verifications = winnerEntries.map((entry, index) => ({
    user_id: entry.user_id,
    draw_id: drawId,
    draw_entry_id: entry.id,
    prize_amount: (prizeShare + (index < paise % winnerEntries.length ? 1 : 0)) / 100,
    status: 'pending',
  }));

  const {error} = await supabase.from('winner_verifications').insert(verifications);
  if (error) throw error;
};

module.exports = { simulate, runDraw, createWinnerVerifications, generateRandomNumbers };
