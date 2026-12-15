import BrandLogo from '../../components/BrandLogo'
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm, useWatch } from 'react-hook-form';
import { motion } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { authService, charityService } from '../../services';
import { Eye, EyeOff, Mail, Lock, User, Heart } from 'lucide-react';
import Spinner from '../../components/ui/Spinner';

export default function SignupPage() {
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [charities, setCharities] = useState([]);
  const { signup } = useAuth();
  const { success, error } = useToast();
  const navigate = useNavigate();
  const { register, handleSubmit, control, formState: { errors } } = useForm({ defaultValues: { donation_pct: 10 } });

  useEffect(() => {
    charityService.getCharities().then((res) => setCharities(res.charities || [])).catch(() => { });
  }, []);

  const [address, setAddress] = useState('');
  const [code, setCode] = useState('');
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    if (!remaining) return;
    const timer = setTimeout(() => setRemaining(remaining - 1), 1000);
    return () => clearTimeout(timer);
  }, [remaining]);

  const sendCode = async (email) => {
    setLoading(true);
    try {
      await authService.requestCode(email);
      setAddress(email);
      setCode('');
      setRemaining(60);
      success('Verification code sent. Check your inbox.');
    } catch (err) {
      error(err.message || 'Unable to send code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async (data) => {
    if (loading) return;
    if (!address) return sendCode(data.email.trim());
    setLoading(true);
    try {
      await signup({...data, email:address, code});
      success('Account created! Welcome to Golf Impact 🎯');
      navigate('/dashboard');
    } catch (err) {
      error(err.message || 'Signup failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const donationPct = useWatch({control, name:'donation_pct', defaultValue:10});

  return (
    <div className="auth-page" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem 1.5rem', paddingTop: '6rem', background: 'var(--bg-base)', position: 'relative' }}>
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at center top, rgba(16,185,129,0.08) 0%, transparent 60%)', pointerEvents: 'none' }} />
      <div className="bg-grid" style={{ position: 'absolute', inset: 0, opacity: 0.3, pointerEvents: 'none' }} />

      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
        style={{ width: '100%', maxWidth: '480px', position: 'relative', zIndex: 1 }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <BrandLogo/>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '0.25rem' }}>{address ? 'Check your inbox' : 'Create Your Account'}</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{address
            ? <>Enter the code sent to <strong style={{overflowWrap:'anywhere'}}>{address}</strong>. It expires in 10 minutes.</>
            : 'Join Golf Impact and start making a difference'}</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} style={{ background: 'var(--bg-card)', border: '1px solid var(--bg-border-light)', borderRadius: '20px', padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div style={{display:address ? 'none' : 'contents'}}>
          {/* Full Name */}
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>Full Name</label>
            <div style={{ position: 'relative' }}>
              <User size={16} color="#64748b" style={{ position: 'absolute', left: '0.875rem', top: '50%', transform: 'translateY(-50%)' }} />
              <input {...register('full_name', { required: 'Full name is required', minLength: { value: 2, message: 'Name must be at least 2 characters' } })}
                type="text" className="input-field" placeholder=" Enter Your Name " id="signup-name"
                style={{ paddingLeft: '2.5rem' }} />
            </div>
            {errors.full_name && <p style={{ color: 'var(--danger)', fontSize: '0.8rem', marginTop: '0.375rem' }}>{errors.full_name.message}</p>}
          </div>

          {/* Email */}
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>Email Address</label>
            <div style={{ position: 'relative' }}>
              <Mail size={16} color="#64748b" style={{ position: 'absolute', left: '0.875rem', top: '50%', transform: 'translateY(-50%)' }} />
              <input {...register('email', { required: 'Email is required', pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email' } })}
                type="email" className="input-field" placeholder="you@example.com" id="signup-email"
                style={{ paddingLeft: '2.5rem' }} />
            </div>
            {errors.email && <p style={{ color: 'var(--danger)', fontSize: '0.8rem', marginTop: '0.375rem' }}>{errors.email.message}</p>}
          </div>

          {/* Password */}
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>Password</label>
            <div style={{ position: 'relative' }}>
              <Lock size={16} color="#64748b" style={{ position: 'absolute', left: '0.875rem', top: '50%', transform: 'translateY(-50%)' }} />
              <input {...register('password', { required: 'Password is required', minLength: { value: 8, message: 'Minimum 8 characters' } })}
                type={showPw ? 'text' : 'password'} className="input-field" placeholder="Min 8 characters" id="signup-password"
                style={{ paddingLeft: '2.5rem', paddingRight: '3rem' }} />
              <button type="button" aria-label="Toggle password visibility" onClick={() => setShowPw(!showPw)} style={{ position: 'absolute', right: '0.875rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {errors.password && <p style={{ color: 'var(--danger)', fontSize: '0.8rem', marginTop: '0.375rem' }}>{errors.password.message}</p>}
          </div>

          {/* Charity Selection */}
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
              <Heart size={14} style={{ display: 'inline', marginRight: '0.375rem', verticalAlign: 'middle' }} />
              Choose a Charity
            </label>
            <select {...register('charity_id')} className="input-field" id="signup-charity" style={{ cursor: 'pointer' }}>
              <option value="">Select a charity (optional)</option>
              {charities.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          {/* Donation percentage */}
          <div>
            <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.625rem' }}>
              <span>Donation Percentage</span>
              <span style={{ color: 'var(--color-primary)', fontWeight: 700 }}>{donationPct}%</span>
            </label>
            <input {...register('donation_pct', { min: 10, max: 100 })}
              type="range" min="10" max="100" step="5" id="signup-donation"
              style={{ width: '100%', accentColor: 'var(--color-primary)', cursor: 'pointer' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
              <span>10% (min)</span><span>100%</span>
            </div>
          </div>

          </div>
          {address && <motion.div initial={{opacity:0,y:8}} animate={{opacity:1,y:0}}>
            <label htmlFor="signup-code">Six-digit verification code</label>
            <input id="signup-code" className="input-field" autoFocus required autoComplete="one-time-code"
              inputMode="numeric" pattern="[0-9]{6}" maxLength={6} placeholder="000000" value={code}
              onChange={event => setCode(event.target.value.replace(/[^0-9]/g,''))}
              style={{textAlign:'center',letterSpacing:'0.35em',fontSize:'1.5rem',marginTop:'0.6rem'}} />
            <div style={{display:'flex',justifyContent:'space-between',flexWrap:'wrap',gap:'0.75rem',marginTop:'1rem'}}>
              <button type="button" disabled={loading} style={{color:'var(--color-primary)'}}
                onClick={() => {setAddress(''); setCode('');}}>Change email</button>
              <button type="button" disabled={loading || remaining > 0} onClick={() => sendCode(address)}
                style={{color:remaining ? 'var(--text-muted)' : 'var(--color-primary)'}}>
                {remaining ? 'Resend in ' + remaining + 's' : 'Resend code'}
              </button>
            </div>
          </motion.div>}

          <button type="submit" className="btn-primary" id="signup-submit" disabled={loading}
            style={{ width: '100%', padding: '0.875rem', fontSize: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
            {loading ? <><Spinner size={18} color="white" /> {address ? 'Verifying...' : 'Sending code...'}</> : address ? 'Verify & create account' : 'Send verification code'}
          </button>

          <p style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            Already have an account?{' '}
            <Link to="/login" style={{ color: 'var(--color-primary)', fontWeight: 600 }}>Sign in</Link>
          </p>
        </form>
      </motion.div>
    </div>
  );
}
