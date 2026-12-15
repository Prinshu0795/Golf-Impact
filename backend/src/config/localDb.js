const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = process.env.LOCAL_DB_DIR || path.join(__dirname, '..', '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

// Ensure directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Initial Seed Data
const INITIAL_DATA = {
  users: [
    {
      id: '00000000-0000-0000-0000-000000000002',
      email: 'user@golfimpact.com',
      password_hash: '$2b$10$TV02xs4gaqddnwtw18/iB.b3zvadHQsMFyFhtXz/yuVy0Qr0aWBJq',
      full_name: 'Test Golfer',
      role: 'user',
      charity_id: '11111111-1111-1111-1111-111111111111',
      donation_pct: 10,
      avatar_url: null,
      phone: '+91 9876543211',
      is_active: true,
      created_at: new Date('2024-01-01').toISOString(),
      updated_at: new Date().toISOString()
    }
  ],
  charities: [
    {
      id: '11111111-1111-1111-1111-111111111111',
      name: 'Junior Golf Foundation India',
      short_description: 'Empowering underprivileged youth through professional athletic coaching, golf training, and educational scholarships.',
      description: 'The Junior Golf Foundation India provides grassroots opportunities for young aspiring athletes from economically disadvantaged backgrounds. Through structured coaching clinics, equipment grants, and academic support, we nurture talent and open pathways to national sports representation.',
      image_url: 'https://images.unsplash.com/photo-1535131749006-b7f58c99034b?w=600&auto=format&fit=crop&q=80',
      banner_url: 'https://images.unsplash.com/photo-1587174486073-ae5e5cff23aa?w=1200&auto=format&fit=crop&q=80',
      website: 'https://juniorgolffoundation.org',
      category: 'Education & Youth',
      is_active: true,
      is_featured: true,
      total_raised: 185000,
      created_at: new Date('2024-01-01').toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: '22222222-2222-2222-2222-222222222222',
      name: 'Clean Water & Greens Initiative',
      short_description: 'Installing solar-powered clean drinking water filtration units in rural communities adjacent to golf courses.',
      description: 'Water scarcity disproportionately affects agrarian villages surrounding major golf resorts. Our initiative funds decentralized water purification plants, rainwater harvesting basins, and groundwater recharging infrastructure, delivering over 50,000 liters of safe drinking water daily.',
      image_url: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=600&auto=format&fit=crop&q=80',
      banner_url: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1200&auto=format&fit=crop&q=80',
      website: 'https://cleanwatergreens.org',
      category: 'Environment',
      is_active: true,
      is_featured: true,
      total_raised: 125000,
      created_at: new Date('2024-01-01').toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: '33333333-3333-3333-3333-333333333333',
      name: 'Caddie Care & Welfare Trust',
      short_description: 'Providing comprehensive medical insurance, emergency relief funds, and vocational training for golf course caddies.',
      description: 'Caddies are the unsung backbone of every golf course. The Caddie Care Trust delivers comprehensive health screenings, orthopedic emergency coverage, and educational stipends for caddie dependents across major golfing centers.',
      image_url: 'https://images.unsplash.com/photo-1593111774240-d529f12cf4bb?w=600&auto=format&fit=crop&q=80',
      banner_url: 'https://images.unsplash.com/photo-1587174486073-ae5e5cff23aa?w=1200&auto=format&fit=crop&q=80',
      website: 'https://caddiecaretrust.org',
      category: 'Healthcare & Welfare',
      is_active: true,
      is_featured: true,
      total_raised: 92000,
      created_at: new Date('2024-01-01').toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: '44444444-4444-4444-4444-444444444444',
      name: 'Grassroots Sports Development Fund',
      short_description: 'Building multi-sport playgrounds and equipment banks in regional public schools.',
      description: 'Creating physical literacy and Olympic sports pathways by providing verified equipment kits and dedicated coach training in rural public schools.',
      image_url: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=600&auto=format&fit=crop&q=80',
      banner_url: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1200&auto=format&fit=crop&q=80',
      website: 'https://grassrootssports.org',
      category: 'Sports',
      is_active: true,
      is_featured: false,
      total_raised: 45000,
      created_at: new Date('2024-01-01').toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: '55555555-5555-5555-5555-555555555555',
      name: 'Retired Groundkeepers Relief Fund',
      short_description: 'Pensions and specialist orthopedic treatments for retired golf course groundskeepers.',
      description: 'Dedicated to the elderly turf and greenkeeping workers who maintained courses for decades without formal retirement benefits.',
      image_url: 'https://images.unsplash.com/photo-1576765608535-5f04d1e3f289?w=600&auto=format&fit=crop&q=80',
      banner_url: 'https://images.unsplash.com/photo-1587174486073-ae5e5cff23aa?w=1200&auto=format&fit=crop&q=80',
      website: 'https://groundkeepersrelief.org',
      category: 'Healthcare & Welfare',
      is_active: true,
      is_featured: false,
      total_raised: 38000,
      created_at: new Date('2024-01-01').toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: '66666666-6666-6666-6666-666666666666',
      name: 'Wildlife Green Corridors',
      short_description: 'Protecting and rewilding avian habitat buffer zones around golf club landscapes.',
      description: 'Partnering with certified golf courses to maintain pesticide-free ecological wetlands and migratory bird nesting corridors.',
      image_url: 'https://images.unsplash.com/photo-1448375240586-882707db888b?w=600&auto=format&fit=crop&q=80',
      banner_url: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1200&auto=format&fit=crop&q=80',
      website: 'https://wildlifegreencorridors.org',
      category: 'Environment',
      is_active: true,
      is_featured: false,
      total_raised: 28000,
      created_at: new Date('2024-01-01').toISOString(),
      updated_at: new Date().toISOString()
    }
  ],
  charity_events: [
    {
      id: 'e1111111-1111-1111-1111-111111111111',
      charity_id: '11111111-1111-1111-1111-111111111111',
      title: 'Annual Youth Invitational Championship',
      description: 'Showcasing 64 talented young golfers with direct scholarship awards.',
      event_date: new Date(Date.now() + 86400000 * 14).toISOString(),
      image_url: 'https://images.unsplash.com/photo-1535131749006-b7f58c99034b?w=600&auto=format&fit=crop&q=80'
    }
  ],
  draws: [
    {
      id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
      draw_type: '5match',
      mode: 'random',
      winning_numbers: [12, 18, 23, 29, 34],
      prize_pool: 250000,
      jackpot_amount: 100000,
      status: 'published',
      draw_date: new Date(Date.now() + 86400000 * 10).toISOString(),
      published_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
      draw_type: '5match',
      mode: 'random',
      winning_numbers: [7, 10, 13, 25, 38],
      prize_pool: 200000,
      jackpot_amount: 80000,
      status: 'published',
      draw_date: new Date(Date.now() - 86400000 * 30).toISOString(),
      published_at: new Date(Date.now() - 86400000 * 30).toISOString(),
      created_at: new Date(Date.now() - 86400000 * 35).toISOString(),
      updated_at: new Date(Date.now() - 86400000 * 30).toISOString()
    }
  ],
  draw_entries: [],
  scores: [
    {
      id: 's1111111-1111-1111-1111-111111111111',
      user_id: '00000000-0000-0000-0000-000000000002',
      score: 31,
      score_date: '2026-10-18',
      notes: 'Morning round at Delhi Golf Club',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 's2222222-2222-2222-2222-222222222222',
      user_id: '00000000-0000-0000-0000-000000000002',
      score: 28,
      score_date: '2026-10-15',
      notes: 'Terrific putting round, 4 under par',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 's3333333-3333-3333-3333-333333333333',
      user_id: '00000000-0000-0000-0000-000000000002',
      score: 32,
      score_date: '2026-10-10',
      notes: 'Solid iron play on back 9',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
  ],
  subscriptions: [
    {
      id: 'sub11111-1111-1111-1111-111111111111',
      user_id: '00000000-0000-0000-0000-000000000002',
      plan: 'monthly',
      status: 'active',
      amount: 799,
      currency: 'INR',
      current_period_start: new Date(Date.now() - 86400000 * 5).toISOString(),
      current_period_end: new Date(Date.now() + 86400000 * 25).toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
  ],
  winner_verifications: [],
  payments: [
    {
      id: 'p1111111-1111-1111-1111-111111111111',
      user_id: '00000000-0000-0000-0000-000000000002',
      amount: 799,
      type: 'subscription',
      status: 'completed',
      created_at: new Date(Date.now() - 86400000 * 5).toISOString()
    }
  ],
  support_tickets: []
};

// Load or initialize DB
function loadDb() {
  if (fs.existsSync(DB_FILE)) return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  saveDb(INITIAL_DATA);
  return INITIAL_DATA;
}

function saveDb(data) {
  const temporary = DB_FILE + '.tmp';
  fs.writeFileSync(temporary, JSON.stringify(data, null, 2));
  fs.renameSync(temporary, DB_FILE);
}

let db;

// Split only top-level fields, preserving nested relation projections.
function project(item, fields) {
  const row = {};
  let depth = 0, start = 0;
  for (let i = 0; i <= fields.length; i++) {
    if (fields[i] === '(') depth++;
    if (fields[i] === ')') depth--;
    if (depth || (fields[i] !== ',' && i !== fields.length)) continue;
    const field = fields.slice(start, i).trim();
    start = i + 1;
    if (field === '*') Object.assign(row, item);
    else if (field.includes('(')) {
      const name = field.split(/[!\s(]/)[0];
      const nested = field.slice(field.indexOf('(') + 1, -1);
      const foreign = { users:'user_id', charities:'charity_id', draws:'draw_id' }[name];
      const key = { charity_events:'charity_id', draw_entries:'draw_id' }[name] || 'user_id';
      const related = (db[name] || []).filter(r => foreign ? r.id === item[foreign] : r[key] === item.id);
      if (name === 'subscriptions') related.sort((a,b) => b.created_at.localeCompare(a.created_at));
      const values = related.map(r => project(r, nested));
      row[name] = foreign ? values[0] || null : values;
    } else if (Object.hasOwn(item, field)) row[field] = item[field];
  }
  return row;
}

class QueryBuilder {
  constructor(tableName) {
    this.tableName = tableName;
    this.filters = [];
    this.selectedFields = '*';
    this.countOption = null;
    this.headOnly = false;
    this.sortFields = [];
    this.limitCount = null;
    this.offsetVal = 0;
    this.isSingle = false;
    this.action = 'select'; // 'select' | 'insert' | 'update' | 'delete'
    this.insertPayload = null;
    this.updatePayload = null;
  }

  select(fields = '*', options = {}) {
    this.selectedFields = fields;
    if (options.count) this.countOption = options.count;
    if (options.head) this.headOnly = true;
    return this;
  }

  insert(data) {
    this.action = 'insert';
    this.insertPayload = data;
    return this;
  }

  update(data) {
    this.action = 'update';
    this.updatePayload = data;
    return this;
  }

  delete() {
    this.action = 'delete';
    return this;
  }

  not(column, operator, value) {
    if (operator !== 'is' || value !== null) throw new Error('Unsupported local filter');
    this.filters.push(item => item[column] != null);
    return this;
  }

  eq(column, value) {
    if (column === 'subscriptions.status') {
      this.filters.push(item => db.subscriptions.some(s => s.user_id === item.id && s.status === value));
      return this;
    }
    this.filters.push(item => {
      if (item[column] === undefined && value === null) return true;
      return String(item[column]) === String(value);
    });
    return this;
  }

  neq(column, value) {
    this.filters.push(item => String(item[column]) !== String(value));
    return this;
  }

  gt(column, value) {
    this.filters.push(item => item[column] > value);
    return this;
  }

  gte(column, value) {
    this.filters.push(item => item[column] >= value);
    return this;
  }

  lt(column, value) {
    this.filters.push(item => item[column] < value);
    return this;
  }

  lte(column, value) {
    this.filters.push(item => item[column] <= value);
    return this;
  }

  in(column, values) {
    this.filters.push(item => values.map(String).includes(String(item[column])));
    return this;
  }

  ilike(column, pattern) {
    const cleanPattern = pattern.replace(/^%|%$/g, '').toLowerCase();
    this.filters.push(item => {
      const val = item[column];
      return val ? String(val).toLowerCase().includes(cleanPattern) : false;
    });
    return this;
  }

  order(column, options = {}) {
    if (options.foreignTable) return this;
    const { ascending = true } = options;
    this.sortFields.push({ column, ascending });
    return this;
  }

  limit(count, options = {}) {
    if (options.foreignTable) return this;
    this.limitCount = count;
    return this;
  }

  range(from, to) {
    this.offsetVal = from;
    this.limitCount = to - from + 1;
    return this;
  }

  single() {
    this.isSingle = true;
    return this;
  }

  async execute() {
    db = loadDb();
    if (!db[this.tableName]) {
      db[this.tableName] = [];
    }

    const tableData = db[this.tableName];

    if (this.action === 'insert') {
      const itemsToInsert = Array.isArray(this.insertPayload) ? this.insertPayload : [this.insertPayload];
      if (this.tableName === 'users' && itemsToInsert.some(item => tableData.some(u=>u.email===item.email))) {
        return {data:null, error:{code:'23505'}};
      }
      const inserted = itemsToInsert.map(item => ({
        ...(this.tableName === 'users' ? {role:'user', is_active:true} : {}),
        ...(this.tableName === 'charities' ? {is_active:true, total_raised:0} : {}),
        id: item.id || crypto.randomUUID(),
        created_at: item.created_at || new Date().toISOString(),
        updated_at: new Date().toISOString(),
        ...item
      }));

      db[this.tableName].push(...inserted);
      saveDb(db);

      const results = inserted.map(item => project(item, this.selectedFields));
      return { data: this.isSingle ? results[0] : results, error: null };
    }

    if (this.action === 'update') {
      let updatedCount = 0;
      const updatedItems = [];

      db[this.tableName] = tableData.map(item => {
        const matches = this.filters.every(fn => fn(item));
        if (matches) {
          updatedCount++;
          const updated = { ...item, ...this.updatePayload, updated_at: new Date().toISOString() };
          updatedItems.push(project(updated, this.selectedFields));
          return updated;
        }
        return item;
      });

      saveDb(db);
      return { data: this.isSingle ? updatedItems[0] || null : updatedItems, error: null };
    }

    if (this.action === 'delete') {
      let deletedCount = 0;
      db[this.tableName] = tableData.filter(item => {
        const matches = this.filters.every(fn => fn(item));
        if (matches) {
          deletedCount++;
          return false;
        }
        return true;
      });

      saveDb(db);
      return { data: null, error: null, count: deletedCount };
    }

    // Default: 'select'
    let filtered = tableData.filter(item => this.filters.every(fn => fn(item)));
    const totalCount = filtered.length;

    if (this.sortFields.length > 0) {
      filtered.sort((a, b) => {
        for (const { column, ascending } of this.sortFields) {
          if (a[column] < b[column]) return ascending ? -1 : 1;
          if (a[column] > b[column]) return ascending ? 1 : -1;
        }
        return 0;
      });
    }

    if (this.offsetVal > 0) {
      filtered = filtered.slice(this.offsetVal);
    }
    if (this.limitCount !== null) {
      filtered = filtered.slice(0, this.limitCount);
    }

    const enriched = filtered.map(item => project(item, this.selectedFields));

    if (this.headOnly) {
      return { data: null, count: totalCount, error: null };
    }

    if (this.isSingle) {
      const singleItem = enriched[0] || null;
      if (!singleItem) {
        return { data: null, error: { code: 'PGRST116', message: 'Row not found' }, count: 0 };
      }
      return { data: singleItem, count: 1, error: null };
    }

    return {
      data: enriched,
      count: totalCount,
      error: null
    };
  }

  // Promise resolution interface
  then(onFulfilled, onRejected) {
    return this.execute().then(onFulfilled, onRejected);
  }

  catch(onRejected) {
    return this.execute().catch(onRejected);
  }
}

const localDb = {
  async rpc(name, params) {
    if (name === 'signup_challenge') {
      const {address_digest:key, code_digest:hash, operation} = params;
      const data = loadDb();
      const now = Date.now();
      data.signup_challenges = (data.signup_challenges || []).filter(c => c.sent > now - 600000);
      const saved = data.signup_challenges.find(c => c.key === key);
      if (operation === 'issue') {
        if (saved && now - saved.sent < 60000) return {data:false};
        if (saved) data.signup_challenges.splice(data.signup_challenges.indexOf(saved),1);
        data.signup_challenges.push({key,hash,sent:now,attempts:0});
      } else {
        if (!saved || (operation==='verify' && saved.attempts >= 5)) return {data:false};
        if (operation==='verify') saved.attempts++;
        if (saved.hash !== hash) {
          saveDb(data);
          return {data:false};
        }
        data.signup_challenges.splice(data.signup_challenges.indexOf(saved),1);
      }
      saveDb(data);
      return {data:true};
    }
    const {verification_id} = params;
    if (name !== 'record_prize_payout') throw new Error('Unsupported local operation');
    const data = loadDb();
    const prize = data.winner_verifications.find(v => v.id === verification_id && v.status === 'approved');
    if (!prize) return {data:null};
    const golfer = data.users.find(u => u.id === prize.user_id);
    if (!golfer?.charity_id) return {data:{missing_charity:true}};
    const donation = Math.round(Math.round(prize.prize_amount * 100) *
      Math.round((golfer.donation_pct ?? 10) * 100) / 10000) / 100;
    prize.status = 'paid';
    prize.paid_at = new Date().toISOString();
    data.charity_donations ??= [];
    data.charity_donations.push({
      id:crypto.randomUUID(), draw_id:prize.draw_id, charity_id:golfer.charity_id,
      user_id:golfer.id, amount:donation, status:'pending', type:'prize_percentage', created_at:prize.paid_at
    });
    saveDb(data);
    return {data:{verification:prize, donation}};
  },
  from(tableName) {
    return new QueryBuilder(tableName);
  }
};

module.exports = localDb;
