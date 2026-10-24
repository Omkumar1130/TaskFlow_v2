import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Button from '../components/ui/Button/Button';
import axiosClient from '../api/axiosClient';
import { API_ENDPOINTS } from '../api/endpoints';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (!token) {
      setError('Missing or invalid reset token. Please request a new link.');
      return;
    }

    setLoading(true);

    try {
      const res = await axiosClient.post(API_ENDPOINTS.AUTH.RESET_PASSWORD, { token, password });
      setMessage(res.message || 'Password has been reset successfully!');
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    } catch (err) {
      let msg = err?.message || 'Failed to reset password.';
      if (err?.errors && Array.isArray(err.errors) && err.errors.length > 0) {
        msg = err.errors.map((e) => e.message).join(' | ');
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ position: 'relative', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', padding: 'var(--space-4)' }}>
      {/* Dynamic ColorFlow Background Iframe */}
      <iframe
        src="https://colorflow-embed.b-cdn.net/embed.html#e=IZGvsQ7i"
        title="Background Ambient Animation"
        frameBorder="0"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          zIndex: 0,
          border: 'none',
          pointerEvents: 'none',
          opacity: 0.9,
        }}
      />

      {/* Frosted Glassmorphism Card */}
      <div
        className="shadow-xl"
        style={{
          position: 'relative',
          zIndex: 1,
          width: '100%',
          maxWidth: '420px',
          padding: 'var(--space-8)',
          borderRadius: 'var(--radius-xl)',
          backgroundColor: 'rgba(255, 255, 255, 0.32)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          border: '1px solid rgba(255, 255, 255, 0.6)',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.2), inset 0 1px 1px rgba(255, 255, 255, 0.8)',
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: 'var(--space-6)' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '44px', height: '44px', borderRadius: '10px', backgroundColor: 'var(--primary-600)', color: '#fff', fontSize: '22px', marginBottom: 'var(--space-3)' }}>
            🔒
          </div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-2xl)', fontWeight: 700 }}>Set new password</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)', marginTop: '4px' }}>
            Must be at least 8 characters with at least one number.
          </p>
        </div>

        {error && (
          <div style={{ padding: 'var(--space-3)', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--status-urgent-bg)', color: 'var(--status-urgent)', fontSize: 'var(--text-xs)', marginBottom: 'var(--space-4)' }}>
            {error}
          </div>
        )}

        {message && (
          <div style={{ padding: 'var(--space-3)', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--status-done-bg)', color: 'var(--status-done)', fontSize: 'var(--text-xs)', marginBottom: 'var(--space-4)' }}>
            {message} Redirecting to login...
          </div>
        )}

        <form onSubmit={handleSubmit} method="POST" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          <div>
            <label htmlFor="new-password" style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, marginBottom: '6px' }}>New Password</label>
            <input
              id="new-password"
              name="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              style={{ width: '100%', height: '40px', padding: '0 12px', borderRadius: 'var(--radius-md)', border: '1px solid rgba(255, 255, 255, 0.7)', backgroundColor: 'rgba(255, 255, 255, 0.45)', backdropFilter: 'blur(8px)', boxShadow: '0 2px 6px rgba(0, 0, 0, 0.04)' }}
            />
          </div>

          <div>
            <label htmlFor="confirm-password" style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, marginBottom: '6px' }}>Confirm New Password</label>
            <input
              id="confirm-password"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              style={{ width: '100%', height: '40px', padding: '0 12px', borderRadius: 'var(--radius-md)', border: '1px solid rgba(255, 255, 255, 0.7)', backgroundColor: 'rgba(255, 255, 255, 0.45)', backdropFilter: 'blur(8px)', boxShadow: '0 2px 6px rgba(0, 0, 0, 0.04)' }}
            />
          </div>

          <Button type="submit" variant="primary" size="lg" isLoading={loading} style={{ width: '100%', marginTop: 'var(--space-2)' }}>
            Reset Password
          </Button>
        </form>

        <p style={{ textAlign: 'center', fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginTop: 'var(--space-6)' }}>
          <Link to="/login" style={{ color: 'var(--primary-600)', fontWeight: 600 }}>Back to sign in</Link>
        </p>
      </div>
    </div>
  );
}
