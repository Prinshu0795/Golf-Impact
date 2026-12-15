const {createHmac, randomInt} = require('node:crypto');
const nodemailer = require('nodemailer');
const disposable = new Set(require('disposable-email-domains'));
const wildcards = new Set(require('disposable-email-domains/wildcard'));
const db = require('../config/supabase');

function signupEmail(raw) {
  if (typeof raw !== 'string') return null;
  const email = raw.trim().toLowerCase();
  if (email.length > 254 || email.includes('..') ||
    !/^[a-z0-9!#$%&'*+/=?^_{}|~-]+(?:\.[a-z0-9!#$%&'*+/=?^_{}|~-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(email)) return null;
  const [name,domain] = email.split('@');
  if (name.length > 64 || disposable.has(domain)) return null;
  const parts = domain.split('.');
  if (['invalid','test','example','localhost'].includes(parts.at(-1)) ||
      ['example.org','example.net','example.com'].includes(parts.slice(-2).join('.'))) return null;
  if (parts.some((_,i) => wildcards.has(parts.slice(i).join('.')))) return null;
  return email;
}

async function challenge(email, code, operation) {
  const digest = value => createHmac('sha256',process.env.JWT_SECRET).update(value).digest('hex');
  const {data,error} = await db.rpc('signup_challenge', {
    address_digest:digest('signup-address:'+email),
    code_digest:digest('signup-code:'+email+':'+code),
    operation
  });
  if (error) throw new Error('Email verification storage unavailable');
  return data === true;
}

async function sendCode(email) {
  const {SMTP_HOST,SMTP_PORT,SMTP_USER,SMTP_PASS} = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) throw new Error('Email delivery unavailable');
  const code = String(randomInt(100000,1000000));
  if (!await challenge(email,code,'issue')) return false;
  try {
    const port = Number(SMTP_PORT || 587);
    const transport = nodemailer.createTransport({
      host:SMTP_HOST, port, secure:port===465, requireTLS:true,
      auth:{user:SMTP_USER,pass:SMTP_PASS}, connectionTimeout:10000, socketTimeout:15000
    });
    await transport.sendMail({
      from:{name:'Golf Impact',address:SMTP_USER}, to:{address:email},
      subject:'Verify your Golf Impact email',
      text:'Your Golf Impact verification code is '+code+'. It expires in 10 minutes. Never share it. If you did not request it, ignore this message.'
    });
    return true;
  } catch {
    await challenge(email,code,'cancel');
    throw new Error('Email delivery unavailable');
  }
}

module.exports = {signupEmail, sendCode, challenge};
