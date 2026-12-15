const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const supabase = require('../config/supabase');
const { issueSession, cookieOptions } = require('../config/jwt');
const {signupEmail, sendCode, challenge} = require('../services/verification');

async function registered(email) {
  const {data,error} = await supabase.from('users').select('id').eq('email',email).limit(1);
  if (error) throw error;
  return data.length > 0;
}

async function requestCode(req,res) {
  const email = signupEmail(req.body?.email);
  if (!email) return res.status(400).json({message:'Enter a valid, non-disposable email address.'});
  try {
    if (await registered(email)) return res.status(409).json({message:'An account already exists. Please sign in.'});
    if (!await sendCode(email)) return res.status(429).json({message:'Wait one minute before requesting a new code.'});
    return res.status(202).json({success:true,message:'Check your inbox for a six-digit code.'});
  } catch {
    return res.status(503).json({message:'Unable to send a verification code. Please try again later.'});
  }
}

// POST /api/auth/signup
const signup = async (req, res, next) => {
  try {
    const { password, full_name, charity_id, donation_pct = 10, code } = req.body || {};
    const email = signupEmail(req.body?.email);

    // Validation
    if (!email || typeof password !== 'string' || typeof full_name !== 'string' || !full_name.trim()) {
      return res.status(400).json({ success: false, message: 'Email, password, and full name are required.' });
    }
    if (password.length < 8) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters.' });
    }
    if (!Number.isFinite(Number(donation_pct)) || donation_pct < 10 || donation_pct > 100) {
      return res.status(400).json({ success: false, message: 'Donation percentage must be between 10% and 100%.' });
    }

    if (await registered(email)) {
      return res.status(409).json({message:'An account already exists. Please sign in.'});
    }
    if (charity_id) {
      const {data: charity, error} = await supabase.from('charities').select('id')
        .eq('id',charity_id).eq('is_active',true).limit(1);
      if (error || !charity.length) return res.status(400).json({message:'Please select an available charity.'});
    }
    if (typeof code !== 'string' || !/^[0-9]{6}$/.test(code) || !await challenge(email,code,'verify')) {
      return res.status(400).json({message:'Invalid or expired verification code. Check your email or request a new code.'});
    }

    // Hash password
    const password_hash = await bcrypt.hash(password, 12);

    // Create user
    const { data: user, error } = await supabase
      .from('users')
      .insert({
        email,
        email_verified_at: new Date().toISOString(),
        password_hash,
        full_name,
        charity_id: charity_id || null,
        donation_pct: parseFloat(donation_pct),
      })
      .select('id, email, full_name, role, charity_id, donation_pct')
      .single();

    if (error) throw error;

    // Sign token
    const token = issueSession({...user,password_hash});
    res.cookie('token', token, cookieOptions);

    res.status(201).json({
      success: true,
      message: 'Account created successfully!',
      user: { id: user.id, email: user.email, full_name: user.full_name, role: user.role, charity_id: user.charity_id, donation_pct: user.donation_pct },
      token,
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/login
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    // Find user with password
    const { data: user, error } = await supabase
      .from('users')
      .select('id, email, full_name, role, password_hash, is_active, charity_id, donation_pct')
      .eq('email', email.toLowerCase())
      .single();

    if (error || !user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    if (!user.is_active) {
      return res.status(403).json({ success: false, message: 'Your account has been deactivated. Contact support.' });
    }

    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const token = issueSession(user);
    res.cookie('token', token, cookieOptions);

    const { password_hash, ...userWithoutPassword } = user;

    res.json({
      success: true,
      message: 'Logged in successfully!',
      user: userWithoutPassword,
      token,
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/logout
const logout = (req, res) => {
  res.clearCookie('token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  });
  res.json({ success: true, message: 'Logged out successfully.' });
};

// GET /api/auth/me
const getMe = async (req, res, next) => {
  try {
    const { data: user, error } = await supabase
      .from('users')
      .select(`
        id, email, full_name, role, charity_id, donation_pct, avatar_url, phone, created_at,
        charities (id, name, short_description, image_url),
        subscriptions (id, plan, status, current_period_end, cancel_at_period_end)
      `)
      .eq('id', req.user.id)
      .order('created_at', { foreignTable: 'subscriptions', ascending: false })
      .limit(1, { foreignTable: 'subscriptions' })
      .single();

    if (error) throw error;

    res.json({ success: true, user });
  } catch (err) {
    next(err);
  }
};

// PUT /api/auth/change-password
const changePassword = async (req, res, next) => {
  try {
    const { current_password, new_password } = req.body;

    if (!current_password || !new_password) {
      return res.status(400).json({ success: false, message: 'Current and new passwords are required.' });
    }
    if (new_password.length < 8) {
      return res.status(400).json({ success: false, message: 'New password must be at least 8 characters.' });
    }

    const { data: user } = await supabase
      .from('users')
      .select('password_hash')
      .eq('id', req.user.id)
      .single();

    const isValid = await bcrypt.compare(current_password, user.password_hash);
    if (!isValid) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect.' });
    }

    const password_hash = await bcrypt.hash(new_password, 12);
    const {error:updateError} = await supabase.from('users').update({ password_hash }).eq('id', req.user.id);
    if (updateError) throw updateError;
    const token = issueSession({...req.user,password_hash});
    res.cookie('token',token,cookieOptions);

    res.json({ success: true, token, message: 'Password changed successfully.' });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/forgot-password
const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: 'Email is required.' });
    }

    const { data: user, error } = await supabase
      .from('users')
      .select('id, email, password_hash')
      .eq('email', email.toLowerCase())
      .single();

    if (error || !user) {
      return res.json({ success: true, message: 'If an account with that email exists, a reset link has been sent.' });
    }

    const secret = process.env.JWT_SECRET + user.password_hash;
    const token = jwt.sign({ id: user.id, email: user.email }, secret, { expiresIn: '15m' });

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const resetLink = `${frontendUrl}/reset-password?token=${token}&id=${user.id}`;

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.ethereal.email',
      port: process.env.SMTP_PORT || 587,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    try {
      if (process.env.SMTP_USER && process.env.SMTP_PASS) {
        await transporter.sendMail({
          from: '"Golf Impact Support" <golfimpact.support@gmail.com>',
          to: user.email,
          subject: 'Reset your password - Golf Impact',
          html: `<p>You requested a password reset. Click the link below to set a new password. This link expires in 15 minutes.</p><p><a href="${resetLink}">Reset Password</a></p>`,
        });
      } else if (process.env.NODE_ENV === 'development') {
        console.log('\\n--- PASSWORD RESET LINK ---');
        console.log(resetLink);
        console.log('---------------------------\\n');
      }
    } catch (emailErr) {
      console.error('Email send failed:', emailErr);

    }

    res.json({ success: true, message: 'If an account with that email exists, a reset link has been sent.' });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/reset-password
const resetPassword = async (req, res, next) => {
  try {
    const { id, token, new_password } = req.body;

    if (!id || !token || !new_password) {
      return res.status(400).json({ success: false, message: 'Invalid request parameters.' });
    }
    if (new_password.length < 8) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters.' });
    }

    const { data: user, error } = await supabase
      .from('users')
      .select('id, password_hash')
      .eq('id', id)
      .single();

    if (error || !user) {
      return res.status(400).json({ success: false, message: 'Invalid or expired token.' });
    }

    const secret = process.env.JWT_SECRET + user.password_hash;
    try {
      jwt.verify(token, secret);
    } catch (err) {
      return res.status(400).json({ success: false, message: 'Invalid or expired token.' });
    }

    const password_hash = await bcrypt.hash(new_password, 12);
    const { error: updateError } = await supabase.from('users').update({ password_hash }).eq('id', user.id);

    if (updateError) throw updateError;

    res.json({ success: true, message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
};

module.exports = { requestCode, signup, login, logout, getMe, changePassword, forgotPassword, resetPassword };
