import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { adminService } from '../../services';
import { Users, CreditCard, AlertCircle, BarChart3, TrendingUp } from 'lucide-react';
import Spinner from '../../components/ui/Spinner';

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
      className="stat-card" style={{ padding: '1.5rem', background: 'var(--bg-card)', borderRadius: '16px', border: '1px solid var(--bg-border-light)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
        <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: `${color}18`, border: `1px solid ${color}25`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={20} color={color} />
        </div>
      </div>
      <div style={{ fontSize: '2rem', fontWeight: 800, color:'var(--text-primary)', fontFamily: 'inherit', marginBottom: '0.25rem' }}>{value}</div>
      <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{label}</div>
    </motion.div>
  );
}

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminService.getStats().then((res) => setStats(res.stats)).finally(() => setLoading(false));
  }, []);

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', paddingTop: '4rem' }}><Spinner size={36} /></div>;

  return (
    <div>
      <div className="overview-banner" style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '0.25rem' }}>Admin Dashboard</h1>
        <p style={{ color: 'var(--text-muted)' }}>Golf Impact platform overview</p>
      </div>

      <div className="stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2.5rem' }}>
        <StatCard icon={Users} label="Total Users" value={stats?.totalUsers || 0} color="#818cf8" />
        <StatCard icon={CreditCard} label="Active Subscriptions" value={stats?.activeSubscriptions || 0} color="#34d399" />
        <StatCard icon={BarChart3} label="Total Draws" value={stats?.totalDraws || 0} color="#fbbf24" />
        <StatCard icon={AlertCircle} label="Pending Verifications" value={stats?.pendingVerifications || 0} color="#f87171" />
        <StatCard icon={TrendingUp} label="Last 10 payments" value={`₹${(stats?.totalRevenue || 0).toFixed(0)}`} color="#60a5fa" />
      </div>

      {/* Quick Actions */}
      <div style={{ background: 'var(--bg-card)', borderRadius: '16px', border: '1px solid var(--bg-border-light)', padding: '1.5rem' }}>
        <h3 style={{ fontWeight: 700, marginBottom: '1.25rem' }}>Quick Actions</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem' }}>
          {[
            ['/admin/draws','Run a draw'], ['/admin/winners','Review winners'],
            ['/admin/users','Manage users'], ['/admin/charities','Manage charities']
          ].map(([href,label]) => (
            <Link key={href} to={href} className="btn-secondary">{label}</Link>
          ))}
        </div>
      </div>
    </div>
  );
}
