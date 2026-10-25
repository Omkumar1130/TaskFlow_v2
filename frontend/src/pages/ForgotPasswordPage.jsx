import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button/Button';
import axiosClient from '../api/axiosClient';
import { API_ENDPOINTS } from '../api/endpoints';

export default function ForgotPasswordPage() {
  const [step, setStep] = useState('email'); // 'email' | 'otp'
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0); // in seconds
  const navigate = useNavigate();

  // 2-minute countdown timer effect
  useEffect(() => {
    let interval = null;
    if (resendCooldown > 0) {
      interval = setInterval(() => {
        setResendCooldown((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [resendCooldown]);

  const formatCooldown = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = (seconds % 60).toString().padStart(2, '0');
    return `${mins}:${secs}`;
  };

  // Step 1: Send 6-Digit OTP to User's Email
  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      const res = await axiosClient.post(API_ENDPOINTS.AUTH.FORGOT_PASSWORD, { email });
      setMessage(res.message || 'A 6-digit verification code has been sent to your email.');
      setStep('otp');
      setResendCooldown(120); // 2-minute cooldown
    } catch (err) {
      let msg = 'Failed to connect to server. Please try again in a moment.';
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

  // Resend OTP with 2-minute cooldown
  const handleResendOtp = async () => {
    if (resendCooldown > 0 || loading) return;
    setError('');
    setMessage('');
    setLoading(true);

    try {
      const res = await axiosClient.post(API_ENDPOINTS.AUTH.FORGOT_PASSWORD, { email });
      setMessage(res.message || 'A fresh 6-digit verification code has been sent to your email.');
      setResendCooldown(120); // Reset 2-minute cooldown
    } catch (err) {
      let msg = err?.message || 'Failed to resend verification code.';
      if (err?.errors && Array.isArray(err.errors) && err.errors.length > 0) {
        msg = err.errors.map((e) => e.message).join(' | ');
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify OTP and Set New Password
  const handleVerifyAndReset = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (otp.length !== 6) {
      setError('Verification code must be exactly 6 digits.');
      return;
    }

    setLoading(true);

    try {
      const res = await axiosClient.post(API_ENDPOINTS.AUTH.RESET_PASSWORD, {
        email,
        otp,
        password,
      });
      setMessage(res.message || 'Password reset successfully! Redirecting to login...');
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    } catch (err) {
      let msg = err?.message || 'Failed to reset password. Please check your OTP.';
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
          maxWidth: '430px',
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
          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '48px', height: '48px', borderRadius: '12px', backgroundColor: 'var(--primary-600)', color: '#fff', fontSize: '24px', marginBottom: 'var(--space-3)' }}>
            {step === 'email' ? '✉️' : '🔐'}
          </div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-2xl)', fontWeight: 700 }}>
            {step === 'email' ? 'Reset Password' : 'Enter Verification Code'}
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)', marginTop: '4px' }}>
            {step === 'email'
              ? 'Enter your registered email to receive a 6-digit OTP'
              : `Enter the 6-digit code sent to ${email}`}
          </p>
        </div>

        {error && (
          <div style={{ padding: 'var(--space-3)', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--status-urgent-bg)', color: 'var(--status-urgent)', fontSize: 'var(--text-xs)', marginBottom: 'var(--space-4)' }}>
            {error}
          </div>
        )}

        {message && (
          <div style={{ padding: 'var(--space-3)', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--status-done-bg)', color: 'var(--status-done)', fontSize: 'var(--text-xs)', marginBottom: 'var(--space-4)' }}>
            {message}
          </div>
        )}

        {/* STEP 1: Email Form */}
        {step === 'email' && (
          <form onSubmit={handleSendOtp} method="POST" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            <div>
              <label htmlFor="forgot-email" style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, marginBottom: '6px' }}>Your Email Address</label>
              <input
                id="forgot-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                style={{ width: '100%', height: '42px', padding: '0 12px', borderRadius: 'var(--radius-md)', border: '1px solid rgba(255, 255, 255, 0.7)', backgroundColor: 'rgba(255, 255, 255, 0.45)', backdropFilter: 'blur(8px)', boxShadow: '0 2px 6px rgba(0, 0, 0, 0.04)' }}
              />
            </div>

            <Button type="submit" variant="primary" size="lg" isLoading={loading} style={{ width: '100%', marginTop: 'var(--space-2)' }}>
              Send 6-Digit Code
            </Button>
          </form>
        )}

        {/* STEP 2: OTP Verification & New Password Form */}
        {step === 'otp' && (
          <form onSubmit={handleVerifyAndReset} method="POST" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            <div>
              <label htmlFor="reset-otp" style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, marginBottom: '6px' }}>6-Digit Verification Code</label>
              <input
                id="reset-otp"
                name="otp"
                type="text"
                maxLength={6}
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                placeholder="123456"
                style={{
                  width: '100%',
                  height: '46px',
                  padding: '0 12px',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid rgba(255, 255, 255, 0.7)',
                  backgroundColor: 'rgba(255, 255, 255, 0.45)',
                  backdropFilter: 'blur(8px)',
                  fontSize: '1.25rem',
                  letterSpacing: '6px',
                  textAlign: 'center',
                  fontWeight: 700,
                  boxShadow: '0 2px 6px rgba(0, 0, 0, 0.04)',
                }}
              />
            </div>

            <div>
              <label htmlFor="new-password" style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, marginBottom: '6px' }}>New Password (min. 8 characters + 1 number)</label>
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
                style={{ width: '100%', height: '42px', padding: '0 12px', borderRadius: 'var(--radius-md)', border: '1px solid rgba(255, 255, 255, 0.7)', backgroundColor: 'rgba(255, 255, 255, 0.45)', backdropFilter: 'blur(8px)', boxShadow: '0 2px 6px rgba(0, 0, 0, 0.04)' }}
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
                style={{ width: '100%', height: '42px', padding: '0 12px', borderRadius: 'var(--radius-md)', border: '1px solid rgba(255, 255, 255, 0.7)', backgroundColor: 'rgba(255, 255, 255, 0.45)', backdropFilter: 'blur(8px)', boxShadow: '0 2px 6px rgba(0, 0, 0, 0.04)' }}
              />
            </div>

            <Button type="submit" variant="primary" size="lg" isLoading={loading} style={{ width: '100%', marginTop: 'var(--space-2)' }}>
              Verify & Update Password
            </Button>

            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 'var(--space-2)' }}>
              <button
                type="button"
                onClick={() => setStep('email')}
                style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}
              >
                ← Change Email
              </button>
              <button
                type="button"
                onClick={handleResendOtp}
                disabled={resendCooldown > 0 || loading}
                style={{
                  fontSize: 'var(--text-xs)',
                  color: resendCooldown > 0 ? 'var(--text-muted)' : 'var(--primary-600)',
                  fontWeight: 600,
                  cursor: resendCooldown > 0 ? 'not-allowed' : 'pointer',
                  opacity: resendCooldown > 0 ? 0.75 : 1,
                  background: 'none',
                  border: 'none',
                  padding: 0,
                }}
              >
                {resendCooldown > 0 ? `Resend Code in ${formatCooldown(resendCooldown)}` : 'Resend Code'}
              </button>
            </div>
          </form>
        )}

        <p style={{ textAlign: 'center', fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginTop: 'var(--space-6)' }}>
          <Link to="/login" style={{ color: 'var(--primary-600)', fontWeight: 600 }}>Back to sign in</Link>
        </p>
      </div>
    </div>
  );
}
