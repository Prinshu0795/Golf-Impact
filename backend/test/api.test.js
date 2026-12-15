const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'golf-impact-'));
Object.assign(process.env, {
  SMTP_HOST:'test.invalid', SMTP_USER:'mock', SMTP_PASS:'mock', USE_LOCAL_DB: 'true', LOCAL_DB_DIR: dir, NODE_ENV: 'test',
  JWT_SECRET: crypto.randomUUID(), RAZORPAY_SECRET: crypto.randomUUID(),
  RAZORPAY_WEBHOOK_SECRET: crypto.randomUUID(), RAZORPAY_KEY_ID: 'test'
});
let sent, failMail = false;
require('nodemailer').createTransport = () => ({
  async sendMail({text}) {
    if (failMail) throw new Error('offline');
    sent = text.match(/\b\d{6}\b/)[0];
  }
});
const app = require('../index');
const db = require('../src/config/supabase');
const { issueSession } = require('../src/config/jwt');
const account = { full_name:'Sample Player', email:'player@golfimpact.org', password:'test-account-123' };
let server, base, player, admin;

async function request(url, token, body, expected = 200, method = body ? 'POST' : 'GET') {
  const response = await fetch(base + url, {
    method, headers: { 'Content-Type':'application/json', ...(token && { Authorization:'Bearer ' + token }) },
    body: JSON.stringify(body)
  });
  const result = await response.json();
  assert.equal(response.status, expected, url + ' ' + result.message);
  assert.ok(!JSON.stringify(result).includes('password_hash'));
  return result;
}

before(async () => {
  server = app.listen(0, '127.0.0.1');
  await require('node:events').once(server, 'listening');
  base = 'http://127.0.0.1:' + server.address().port + '/api';
  await request('/auth/signup-code', null, account, 202);
  await request('/auth/signup-code', null, account, 429);
  await request('/auth/signup', null, account, 400);
  await request('/auth/signup', null, {...account,code:'000000'}, 400);
  await request('/auth/signup', null, {...account,email:'other@golfimpact.org',code:sent}, 400);
  player = (await request('/auth/signup', null, {...account, code:sent}, 201)).token;
  const {data} = await db.from('users').insert({email:'admin@example.test',role:'admin',is_active:true}).select().single();
  admin = issueSession(data);
});
after(async () => {
  await new Promise(resolve => server.close(resolve));
  if (fs.existsSync(path.join(dir,'db.json'))) fs.unlinkSync(path.join(dir, 'db.json'));
  fs.rmdirSync(dir);
});

test('account creation, login, access control and empty subscription', async () => {
  await request('/auth/signup', null, account, 409);
  const {token} = await request('/auth/login', null, account);
  await request('/auth/change-password', token, {current_password:'wrong',new_password:'test-account-456'},400,'PUT');
  assert.equal((await request('/auth/me', token)).user.role, 'user');
  await request('/admin/users', player, undefined, 403);
  await request('/scores', null, undefined, 401);
  await request('/admin/users', admin);
  assert.equal((await request('/subscriptions/status', token)).subscription, null);
});

test('Indian directory has distinct profiles with official websites and no demo totals', async () => {
  const {charities} = await request('/charities');
  const listings = require('../src/config/charities.json');
  assert.ok(listings.length >= 10);
  assert.equal(new Set(listings.map(c=>c.website)).size,listings.length);
  assert.equal(charities.length,listings.length);
  for (const listing of listings) {
    const {charity} = await request('/charities/'+listing.id);
    assert.equal(charity.name,listing.name);
    assert.equal(charity.website,listing.website);
    assert.equal(new URL(charity.website).protocol,'https:');
    assert.equal(Number(charity.total_raised),0);
  }
  const {charities:matches} = await request('/charities?search=Akshaya');
  assert.equal(matches.length,1);
});

test('category search, charity selection and profile', async () => {
  const {categories} = await request('/charities/categories');
  assert.ok(categories.length);
  const {charities} = await request('/charities?category=' + encodeURIComponent(categories[0]));
  const charity = charities[0];
  await request('/charities/select', player, {charity_id:charity.id, donation_pct:15}, 200, 'PUT');
  assert.equal((await request('/users/profile', player)).user.charities.id, charity.id);
  assert.ok((await request('/charities/' + charity.id)).charity.donor_count > 0);
});

test('score validation, chronology, duplicate handling, edits and deletion', async () => {
  const add = (day, score, status) => request('/scores', player, {score,score_date:'2025-03-' + day}, status);
  for (const score of [0,46,4.2,'12abc']) await add(10,score,400);
  await add(32,20,400);
  for (const day of [14,10,11,12,13,15]) await add(day,day,201);
  await add(11,20,409);
  const {scores} = await request('/scores',player);
  assert.deepEqual(scores.map(s => s.score),[15,14,13,12,11]);
  const url = '/scores/' + scores[0].id;
  await request(url,player,{score_date:'2025-03-13'},409,'PUT');
  await request(url,player,{score:23},200,'PUT');
  await request(url,player,undefined,200,'DELETE');
  assert.equal((await request('/scores',player)).scores.length,4);
});

test('support inbox, status changes and removal', async () => {
  await request('/support/message',null,{name:'Player',email:account.email,message:'Test request'});
  const {messages} = await request('/support/messages',admin);
  assert.equal(messages.length,1);
  const url = '/support/messages/' + messages[0].id;
  await request(url+'/status',admin,{status:'resolved'},200,'PUT');
  await request(url,admin,undefined,200,'DELETE');
});

test('draw simulation, publication and duplicate publication guard', async () => {
  await db.from('subscriptions').insert([
    {status:'active',plan:'yearly',amount:7999,currency:'INR'},
    {status:'active',plan:'monthly',amount:500,expires_at:'2020-01-01'},
    {status:'cancelled',plan:'monthly',amount:999},
    {status:'active',plan:'monthly',amount:300,starts_at:'2099-01-01'}
  ]);
  const params = {draw_type:'3match',mode:'algorithmic',jackpot_amount:10};
  const {result} = await request('/draws/simulate',admin,params);
  assert.equal(result.total_entries,1);
  assert.equal(result.monthly_revenue,1465.58);
  assert.equal(result.prize_pool,376.40);
  assert.equal(new Set(result.winning_numbers).size,3);
  assert.ok(result.winning_numbers.every(n=>n>=1 && n<=45));
  const {draw} = await request('/draws/run',admin,params,201);
  assert.equal(draw.prize_pool,result.prize_pool);
  const publish = '/draws/' + draw.id + '/publish';
  await request(publish,admin,{});
  await request(publish,admin,{},400);
  assert.ok((await request('/draws')).draws.some(d => d.id===draw.id));
});

test('payment verification against synthetic local records and unsigned webhook rejection',async () => {
  await request('/payments/webhook', null, {}, 400);
  const {user} = await request('/auth/me',player);
  await db.from('payments').insert({provider_order_id:'order',user_id:user.id,amount:799,currency:'INR',status:'pending'});
  const payload = {plan:'monthly', razorpay_order_id:'order', razorpay_payment_id:'payment',
    razorpay_signature:crypto.createHmac('sha256',process.env.RAZORPAY_SECRET).update('order|payment').digest('hex')};
  await request('/payments/verify',player,{...payload,plan:'yearly'},400);
  await request('/payments/verify',player,payload);
  await request('/payments/verify',player,payload,409);
  assert.equal((await request('/subscriptions/status',player)).subscription.status,'active');
  await request('/subscriptions/cancel',player,{});
});

test('approved payout creates exactly one pending donation', async () => {
  const {user} = await request('/auth/me',player);
  const {draws} = await request('/draws');
  const {data:prize} = await db.from('winner_verifications').insert({
    user_id:user.id, draw_id:draws[0].id, prize_amount:1000, status:'pending'
  }).select().single();
  const path = '/winners/' + prize.id;
  await request(path+'/mark-paid',admin,{},400,'PUT');
  await request(path+'/review',admin,{status:'approved'},200,'PUT');
  await db.from('charities').update({is_active:false}).eq('id',user.charity_id);
  await request('/charities/select',player,{charity_id:user.charity_id},404,'PUT');
  await request(path+'/mark-paid',admin,{},409,'PUT');
  await db.from('charities').update({is_active:true}).eq('id',user.charity_id);
  const result = await request(path+'/mark-paid',admin,{},200,'PUT');
  assert.equal(result.donation,150);
  await request(path+'/mark-paid',admin,{},400,'PUT');
  await request(path+'/review',admin,{status:'approved'},409,'PUT');
  const {data} = await db.from('charity_donations').select('*').eq('user_id',user.id);
  assert.equal(data.length,1);
  assert.equal(data[0].status,'pending');
});

test('rejects dummy addresses and fails closed on delivery errors', async () => {
  for (const email of ['bad','a@example.com','a@example.test','a@mailinator.com','x..y@gmail.com']) {
    await request('/auth/signup-code', null, {email}, 400);
  }
  const email = 'other@golfimpact.org';
  failMail = true;
  await request('/auth/signup-code', null, {email}, 503);
  failMail = false;
  await request('/auth/signup-code', null, {email}, 202);
  for (let i=0;i<5;i++) await request('/auth/signup',null,{...account,email,code:'000000'},400);
  await request('/auth/signup',null,{...account,email,code:sent},400);
});

test('verification codes expire and cannot be reused', async () => {
  const {challenge} = require('../src/services/verification');
  const check = op => challenge('expiry@golfimpact.org','123456',op);
  assert.ok(await check('issue'));
  assert.ok(await check('verify'));
  assert.equal(await check('verify'),false);
  assert.ok(await check('issue'));
  const now = Date.now;
  try {
    Date.now = () => now()+601000;
    assert.equal(await check('verify'),false);
  } finally { Date.now = now; }
});

test('password and role changes invalidate previous sessions', async () => {
  const {token} = await request('/auth/change-password',player,{
    current_password:account.password,new_password:'changed-test-123'
  },200,'PUT');
  await request('/auth/me',player,undefined,401);
  await request('/auth/me',token);
  await db.from('users').update({role:'admin'}).eq('email',account.email);
  await request('/admin/users',token,undefined,401);
});
