import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../features/auth/context/AuthContext';

export default function OAuthCallbackPage() {
  const [searchParams] = useSearchParams();
  const { login } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  useEffect(() => {
    const token = searchParams.get('token');
    const refresh = searchParams.get('refresh');
    const userJson = searchParams.get('user');
    const errorParam = searchParams.get('error');

    if (errorParam) {
      setError(decodeURIComponent(errorParam));
      return;
    }

    if (token && userJson) {
      try {
        const user = JSON.parse(decodeURIComponent(userJson));
        login(user, token, refresh);
        const savedRedirect = localStorage.getItem('taskflow_auth_redirect') || '/';
        localStorage.removeItem('taskflow_auth_redirect');
        navigate(savedRedirect, { replace: true });
      } catch (err) {
        console.error('Failed to parse OAuth user payload:', err);
        setError('Failed to process login authentication data.');
      }
    } else {
      setError('Invalid authorization callback response.');
    }
  }, [searchParams, login, navigate]);

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--bg-app)' }}>
      {error ? (
        <div className="surface" style={{ padding: 'var(--space-6)', maxWidth: '400px', textAlign: 'center' }}>
          <div style={{ color: 'var(--status-urgent)', fontSize: '2rem', marginBottom: 'var(--space-2)' }}>⚠️</div>
          <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 600, marginBottom: 'var(--space-2)' }}>Authentication Error</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)', marginBottom: 'var(--space-4)' }}>{error}</p>
          <button
            onClick={() => navigate('/login')}
            style={{ padding: '8px 16px', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--primary-600)', color: '#fff', fontSize: 'var(--text-sm)' }}
          >
            Back to Login
          </button>
        </div>
      ) : (
        <div style={{ textAlign: 'center' }}>
          <div className="animate-spin" style={{ width: '36px', height: '36px', border: '3px solid var(--border-subtle)', borderTopColor: 'var(--primary-600)', borderRadius: '50%', margin: '0 auto var(--space-4)' }} />
          <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)' }}>Completing your secure sign in...</p>
        </div>
      )}
    </div>
  );
}
