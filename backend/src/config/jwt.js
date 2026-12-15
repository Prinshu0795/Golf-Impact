const jwt = require('jsonwebtoken');
const {createHmac} = require('node:crypto');

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

const signToken = (payload) => {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
};

const sessionTag = user => createHmac('sha256',JWT_SECRET)
  .update(JSON.stringify(['session',user.id,user.email,user.role,user.password_hash])).digest('hex');
const issueSession = user => signToken({
  id:user.id, email:user.email, role:user.role, session:sessionTag(user)
});

const verifyToken = (token) => {
  return jwt.verify(token, JWT_SECRET);
};

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
};

module.exports = { issueSession, sessionTag, verifyToken, cookieOptions };
