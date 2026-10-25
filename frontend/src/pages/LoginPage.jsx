import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Button from '../components/ui/Button/Button';
import OAuthButtons from '../features/auth/components/OAuthButtons';
import { useAuth } from '../features/auth/context/AuthContext';
import axiosClient from '../api/axiosClient';
import { API_ENDPOINTS } from '../api/endpoints';

export default function LoginPage() {
  const [searchParams] = useSearchParams();
  const redirectUrl = searchParams.get('redirect') || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await axiosClient.post(API_ENDPOINTS.AUTH.LOGIN, { email, password });
      const { user, accessToken, refreshToken } = res.data;
      login(user, accessToken, refreshToken);
      navigate(redirectUrl);
    } catch (err) {
      let msg = 'Failed to connect to server. Please check your network or try again in a moment.';
      if (err?.response?.data?.message) {
        msg = err.response.data.message;
      } else if (err?.response?.data?.error?.message) {
        msg = err.response.data.error.message;
      } else if (err?.message) {
        msg = err.message;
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
            ⚡
          </div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-2xl)', fontWeight: 700 }}>Log in to TaskFlow</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)', marginTop: '4px' }}>Welcome back! Move your tasks through the flow.</p>
        </div>

        {error && (
          <div style={{ padding: 'var(--space-3)', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--status-urgent-bg)', color: 'var(--status-urgent)', fontSize: 'var(--text-xs)', marginBottom: 'var(--space-4)' }}>
            {error}
          </div>
        )}

        {/* OAuth 1-Click Buttons */}
        <OAuthButtons actionText="Continue with" redirect={redirectUrl} />

        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', margin: 'var(--space-6) 0' }}>
          <div style={{ flex: 1, height: '1px', backgroundColor: 'rgba(0, 0, 0, 0.1)' }} />
          <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>or with email</span>
          <div style={{ flex: 1, height: '1px', backgroundColor: 'rgba(0, 0, 0, 0.1)' }} />
        </div>

        <form onSubmit={handleSubmit} method="POST" autoComplete="on" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          <div>
            <label htmlFor="login-email" style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, marginBottom: '6px' }}>Email</label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              style={{ width: '100%', height: '40px', padding: '0 12px', borderRadius: 'var(--radius-md)', border: '1px solid rgba(255, 255, 255, 0.7)', backgroundColor: 'rgba(255, 255, 255, 0.45)', backdropFilter: 'blur(8px)', boxShadow: '0 2px 6px rgba(0, 0, 0, 0.04)' }}
            />
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <label htmlFor="login-password" style={{ fontSize: 'var(--text-xs)', fontWeight: 600 }}>Password</label>
              <Link to="/forgot-password" style={{ fontSize: 'var(--text-xs)', color: 'var(--primary-600)', fontWeight: 600 }}>
                Forgot?
              </Link>
            </div>
            <input
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              style={{ width: '100%', height: '40px', padding: '0 12px', borderRadius: 'var(--radius-md)', border: '1px solid rgba(255, 255, 255, 0.7)', backgroundColor: 'rgba(255, 255, 255, 0.45)', backdropFilter: 'blur(8px)', boxShadow: '0 2px 6px rgba(0, 0, 0, 0.04)' }}
            />
          </div>

          <Button type="submit" variant="primary" size="lg" isLoading={loading} style={{ width: '100%', marginTop: 'var(--space-2)' }}>
            Sign in
          </Button>
        </form>

        <p style={{ textAlign: 'center', fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginTop: 'var(--space-6)' }}>
          Don't have an account?{' '}
          <Link to="/register" style={{ color: 'var(--primary-600)', fontWeight: 600 }}>Sign up for free</Link>
        </p>
      </div>
    </div>
  );
}
