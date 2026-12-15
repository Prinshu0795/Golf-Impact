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
      charity_id: null,
      donation_pct: 10,
      avatar_url: null,
      phone: '+91 9876543211',
      is_active: true,
      created_at: new Date('2024-01-01').toISOString(),
      updated_at: new Date().toISOString()
    }
  ],
  charities: require('./charities.json').map(charity => ({
    ...charity, is_active:true, total_raised:0,
    created_at:new Date().toISOString(), updated_at:new Date().toISOString()
  })),
  charity_events: [],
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
    if (!data.charities.some(c => c.id === golfer?.charity_id && c.is_active)) return {data:{missing_charity:true}};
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
