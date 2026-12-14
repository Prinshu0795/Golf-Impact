import { useCallback, useState, useEffect } from 'react';
import { useToast } from '../../context/ToastContext';
import { winnerService } from '../../services';
import { Check, X, IndianRupee } from 'lucide-react';
import Spinner from '../../components/ui/Spinner';
import Modal from '../../components/ui/Modal';

const apiRoot = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/api\/?$/, '');
const STATUS_FILTERS = ['', 'pending', 'approved', 'rejected', 'paid'];

export default function AdminWinners() {
  const [verifications, setVerifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});
  const [reviewModal, setReviewModal] = useState(null);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const { success, error } = useToast();

  const fetchVerifications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await winnerService.getAllVerifications({ status: statusFilter || undefined, page });
      setVerifications(res.verifications || []);
      setPagination(res.pagination || {});
    } catch { error('Failed to load verifications'); }
    finally { setLoading(false); }
  }, [statusFilter, page, error]);

  useEffect(() => {
    const timer = setTimeout(fetchVerifications, 100);
    return () => clearTimeout(timer);
  }, [fetchVerifications]);

  const handleReview = async (status) => {
    setSaving(true);
    try {
      await winnerService.reviewVerification(reviewModal.id, { status, admin_notes: notes });
      success(`Verification ${status}!`);
      setReviewModal(null);
      setNotes('');
      fetchVerifications();
    } catch (e) { error(e.message); }
    finally { setSaving(false); }
  };

  const handleMarkPaid = async (winner) => {
    if (!winner.users?.charity_id) return error('The winner must select a charity first.');
    const gross = Math.round(Number(winner.prize_amount) * 100);
    const share = Math.round(gross * Math.round(Number(winner.users.donation_pct ?? 10)*100) / 10000);
    if (!window.confirm('Confirm external payout of ₹' + ((gross-share)/100).toFixed(2) +
      ' to the player? ₹' + (share/100).toFixed(2) + ' will be logged as a pending charity donation. This does not send funds.')) return;
    try {
      await winnerService.markPaid(winner.id);
      success('Payout recorded. Charity transfer pending.');
      fetchVerifications();
    } catch (e) { error(e.message); }
  };

  const statusColors = { pending: '#fbbf24', approved: '#60a5fa', rejected: '#f87171', paid: '#34d399' };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Winner Verification</h1>
          <p style={{ color: 'var(--text-muted)' }}>{pagination.total || 0} total verifications</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {STATUS_FILTERS.map((s) => (
            <button key={s || 'all'} onClick={() => { setStatusFilter(s); setPage(1); }}
              style={{ padding: '0.375rem 0.875rem', borderRadius: '8px', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s',
                background: statusFilter === s ? `${statusColors[s] || '#6366f1'}18` : 'transparent',
                border: statusFilter === s ? `1px solid ${statusColors[s] || '#6366f1'}40` : '1px solid var(--bg-border-light)',
                color: statusFilter === s ? (statusColors[s] || 'var(--color-primary-light)') : 'var(--text-muted)',
              }}>
              {s ? s.charAt(0).toUpperCase() + s.slice(1) : 'All'}
            </button>
          ))}
        </div>
      </div>

      {loading ? <div style={{ display: 'flex', justifyContent: 'center', paddingTop: '3rem' }}><Spinner size={32} /></div> : (
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--bg-border-light)', borderRadius: '16px', overflow: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr><th>Winner</th><th>Draw</th><th>Prize</th><th>Status</th><th>Proof</th><th>Submitted</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {verifications.length === 0 ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>No verifications found</td></tr>
              ) : verifications.map((v) => (
                <tr key={v.id}>
                  <td>
                    <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.875rem' }}>{v.users?.full_name}</div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{v.users?.email}</div>
                  </td>
                  <td style={{ fontSize: '0.85rem' }}>{v.draws?.draw_type?.toUpperCase()} · {v.draws?.draw_date ? new Date(v.draws.draw_date).toLocaleDateString() : '—'}</td>
                  <td style={{ fontWeight: 700, color: 'var(--amber)', fontFamily: 'inherit' }}>₹{parseFloat(v.prize_amount).toFixed(2)}</td>
                  <td><span className={`badge badge-${v.status === 'paid' ? 'success' : v.status === 'approved' ? 'info' : v.status === 'rejected' ? 'danger' : 'warning'}`}>{v.status}</span></td>
                  <td>
                    {v.proof_url ? (
                      <a href={apiRoot + v.proof_url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--color-primary-light)', fontSize: '0.8rem' }}>View Proof</a>
                    ) : <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Not submitted</span>}
                  </td>
                  <td style={{ fontSize: '0.8rem' }}>{new Date(v.created_at).toLocaleDateString()}</td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.375rem' }}>
                      {v.status === 'pending' && (
                        <button onClick={() => setReviewModal(v)} style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)', borderRadius: '8px', padding: '0.3rem 0.6rem', cursor: 'pointer', color: 'var(--color-primary-light)', fontSize: '0.75rem', fontWeight: 600 }}>
                          Review
                        </button>
                      )}
                      {v.status === 'approved' && (
                        <button onClick={() => handleMarkPaid(v)} style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: '8px', padding: '0.3rem 0.6rem', cursor: 'pointer', color: 'var(--color-primary)', fontSize: '0.75rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                          <IndianRupee size={12} /> Mark Paid
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Review Modal */}
      <Modal isOpen={!!reviewModal} onClose={() => { setReviewModal(null); setNotes(''); }} title="Review Winner Verification">
        {reviewModal && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div style={{ padding: '1rem', background: 'var(--bg-border-light)', borderRadius: '10px' }}>
              <p><strong style={{ color: 'var(--text-primary)' }}>{reviewModal.users?.full_name}</strong></p>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Prize: ₹{parseFloat(reviewModal.prize_amount).toFixed(2)}</p>
              {reviewModal.proof_url && <a href={apiRoot + reviewModal.proof_url} target="_blank" rel="noopener noreferrer" style={{ fontSize: '0.85rem', color: 'var(--color-primary-light)' }}>View Proof Document →</a>}
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>Admin Notes (optional)</label>
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} className="input-field" rows={3} placeholder="Add any notes for the winner..." style={{ resize: 'vertical' }} />
            </div>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button onClick={() => handleReview('rejected')} disabled={saving} className="btn-danger" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                <X size={16} /> Reject
              </button>
              <button onClick={() => handleReview('approved')} disabled={saving} className="btn-primary" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', background: 'linear-gradient(135deg, #10b981, #059669)' }}>
                {saving ? <Spinner size={16} color="white" /> : <Check size={16} />} Approve
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
