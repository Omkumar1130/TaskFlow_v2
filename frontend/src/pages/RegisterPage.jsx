import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Button from '../components/ui/Button/Button';
import OAuthButtons from '../features/auth/components/OAuthButtons';
import { useAuth } from '../features/auth/context/AuthContext';
import axiosClient from '../api/axiosClient';
import { API_ENDPOINTS } from '../api/endpoints';

export default function RegisterPage() {
  const [searchParams] = useSearchParams();
  const redirectUrl = searchParams.get('redirect') || '/';

  const [fullName, setFullName] = useState('');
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
      const res = await axiosClient.post(API_ENDPOINTS.AUTH.REGISTER, { full_name: fullName, email, password });
      const { user, accessToken, refreshToken } = res.data;
      login(user, accessToken, refreshToken);
      navigate(redirectUrl);
    } catch (err) {
      let msg = err?.message || 'Registration failed.';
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

      <div
        className="shadow-xl"
        style={{
          position: 'relative',
          zIndex: 1,
          width: '100%',
          maxWidth: '440px',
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
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-2xl)', fontWeight: 700 }}>Get started with TaskFlow</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)', marginTop: '4px' }}>Free forever for small teams. No credit card required.</p>
        </div>

        {error && (
          <div style={{ padding: 'var(--space-3)', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--status-urgent-bg)', color: 'var(--status-urgent)', fontSize: 'var(--text-xs)', marginBottom: 'var(--space-4)' }}>
            {error}
          </div>
        )}

        {/* OAuth 1-Click Buttons */}
        <OAuthButtons actionText="Sign up with" redirect={redirectUrl} />

        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', margin: 'var(--space-6) 0' }}>
          <div style={{ flex: 1, height: '1px', backgroundColor: 'rgba(0, 0, 0, 0.1)' }} />
          <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>or with email</span>
          <div style={{ flex: 1, height: '1px', backgroundColor: 'rgba(0, 0, 0, 0.1)' }} />
        </div>

        <form onSubmit={handleSubmit} method="POST" autoComplete="on" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          <div>
            <label htmlFor="register-name" style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, marginBottom: '6px' }}>Full Name</label>
            <input
              id="register-name"
              name="fullName"
              type="text"
              autoComplete="name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Alex Johnson"
              style={{ width: '100%', height: '40px', padding: '0 12px', borderRadius: 'var(--radius-md)', border: '1px solid rgba(255, 255, 255, 0.7)', backgroundColor: 'rgba(255, 255, 255, 0.45)', backdropFilter: 'blur(8px)', boxShadow: '0 2px 6px rgba(0, 0, 0, 0.04)' }}
            />
          </div>

          <div>
            <label htmlFor="register-email" style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, marginBottom: '6px' }}>Work Email</label>
            <input
              id="register-email"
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
            <label htmlFor="register-password" style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, marginBottom: '6px' }}>Password (min. 8 characters + 1 number)</label>
            <input
              id="register-password"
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

          <Button type="submit" variant="primary" size="lg" isLoading={loading} style={{ width: '100%', marginTop: 'var(--space-2)' }}>
            Create Account
          </Button>
        </form>

        <p style={{ textAlign: 'center', fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginTop: 'var(--space-6)' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: 'var(--primary-600)', fontWeight: 600 }}>Sign in</Link>
        </p>
      </div>
    </div>
  );
}
