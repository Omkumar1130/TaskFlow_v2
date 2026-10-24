import React, { useState } from 'react';
import Button from '../../../components/ui/Button/Button';
import { useAuth } from '../../auth/context/AuthContext';
import axiosClient from '../../../api/axiosClient';
import UserAvatar from '../../../components/common/UserAvatar';

const timezones = [
  'UTC',
  'Asia/Kolkata',
  'America/New_York',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Berlin',
  'Asia/Tokyo',
];

const PRESET_AVATARS = [
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&h=256&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&h=256&q=80',
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=256&h=256&q=80',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=256&h=256&q=80',
  'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=256&h=256&q=80',
  'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=256&h=256&q=80',
];

export default function ProfileSettingsForm() {
  const { user, login } = useAuth();
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url || '');
  const [timezone, setTimezone] = useState(user?.timezone || 'UTC');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Reject immediately if file is too large (> 1.5MB)
    if (file.size > 1.5 * 1024 * 1024) {
      setError('photo size should be smaller');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        // Create an offscreen canvas to resize the photo to max 256x256
        const canvas = document.createElement('canvas');
        const MAX_DIM = 256;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_DIM) {
            height = Math.round((height * MAX_DIM) / width);
            width = MAX_DIM;
          }
        } else {
          if (height > MAX_DIM) {
            width = Math.round((width * MAX_DIM) / height);
            height = MAX_DIM;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.82);

        // If compressed data URL is still excessive, return error
        if (compressedDataUrl.length > 300000) {
          setError('photo size should be smaller');
          return;
        }

        setAvatarUrl(compressedDataUrl);
        setError('');
      };
      img.onerror = () => {
        setError('photo size should be smaller');
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    setError('');

    try {
      const res = await axiosClient.patch('/api/v1/users/profile', {
        full_name: fullName,
        avatar_url: avatarUrl,
        timezone,
      });
      if (res.data) {
        setMessage('Profile updated successfully!');
        const token = localStorage.getItem('taskflow_access_token');
        const refreshToken = localStorage.getItem('taskflow_refresh_token');
        login(res.data, token, refreshToken);
      }
    } catch (err) {
      const serverMsg =
        err.response?.data?.error?.message ||
        err.response?.data?.message ||
        err.message ||
        'Failed to update profile.';
      setError(serverMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="surface" style={{ padding: 'var(--space-6)', maxWidth: '640px', borderRadius: '16px', border: '1px solid #eaedf2', backgroundColor: '#ffffff' }}>
      <h2 style={{ fontSize: '18px', fontWeight: 700, color: '#101828', marginBottom: '4px' }}>Profile Settings</h2>
      <p style={{ color: '#667085', fontSize: '13px', marginBottom: '24px' }}>
        Manage your public display name, photo, and preferences so teammates easily recognize you.
      </p>

      {message && (
        <div style={{ padding: '10px 14px', borderRadius: '8px', backgroundColor: '#ecfdf5', color: '#047857', fontSize: '13px', marginBottom: '16px' }}>
          {message}
        </div>
      )}

      {error && (
        <div style={{ padding: '10px 14px', borderRadius: '8px', backgroundColor: '#fef2f2', color: '#b91c1c', fontSize: '13px', marginBottom: '16px' }}>
          {error}
        </div>
      )}

      {/* Avatar Live Preview & Picker */}
      <div style={{ padding: '16px', borderRadius: '12px', backgroundColor: '#f8f9fa', border: '1px solid #eaedf2', marginBottom: '20px' }}>
        <div style={{ fontSize: '12px', fontWeight: 700, color: '#344054', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '12px' }}>
          Profile Photo & Avatar
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap', marginBottom: '14px' }}>
          <UserAvatar
            name={fullName}
            email={user?.email}
            avatarUrl={avatarUrl}
            size={64}
            borderRadius="16px"
          />

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <label
                style={{
                  display: 'inline-block',
                  padding: '6px 12px',
                  borderRadius: '8px',
                  backgroundColor: '#0f1115',
                  color: '#ffffff',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Upload File
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  style={{ display: 'none' }}
                />
              </label>

              {avatarUrl && (
                <button
                  type="button"
                  onClick={() => setAvatarUrl('')}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '8px',
                    border: '1px solid #eaedf2',
                    backgroundColor: '#ffffff',
                    color: '#ef4444',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Reset to Initials
                </button>
              )}
            </div>
            <div style={{ fontSize: '11px', color: '#98a2b3', marginTop: '6px' }}>
              Distinct colors are automatically generated when no photo is uploaded.
            </div>
          </div>
        </div>

        {/* Preset Quick Selectors */}
        <div>
          <div style={{ fontSize: '11px', fontWeight: 600, color: '#667085', marginBottom: '8px' }}>
            Or choose a preset photo:
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {PRESET_AVATARS.map((url, i) => (
              <img
                key={i}
                src={url}
                alt={`Preset ${i + 1}`}
                onClick={() => setAvatarUrl(url)}
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  cursor: 'pointer',
                  objectFit: 'cover',
                  border: avatarUrl === url ? '2px solid #3b82f6' : '2px solid transparent',
                  boxShadow: avatarUrl === url ? '0 0 0 2px rgba(59, 130, 246, 0.2)' : 'none',
                  transition: 'all 0.15s ease',
                }}
              />
            ))}
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div>
          <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#344054', marginBottom: '6px' }}>
            Email (Read-only)
          </label>
          <input
            type="email"
            disabled
            value={user?.email || ''}
            style={{ width: '100%', height: '40px', padding: '0 12px', borderRadius: '10px', border: '1px solid #eaedf2', backgroundColor: '#f8f9fa', color: '#667085', fontSize: '13px' }}
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#344054', marginBottom: '6px' }}>
            Full Name
          </label>
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            style={{ width: '100%', height: '40px', padding: '0 12px', borderRadius: '10px', border: '1px solid #eaedf2', backgroundColor: '#ffffff', fontSize: '13px' }}
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#344054', marginBottom: '6px' }}>
            Photo URL (Optional)
          </label>
          <input
            type="url"
            value={avatarUrl}
            onChange={(e) => setAvatarUrl(e.target.value)}
            placeholder="https://example.com/photo.jpg"
            style={{ width: '100%', height: '40px', padding: '0 12px', borderRadius: '10px', border: '1px solid #eaedf2', backgroundColor: '#ffffff', fontSize: '13px' }}
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#344054', marginBottom: '6px' }}>
            Timezone
          </label>
          <select
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            style={{ width: '100%', height: '40px', padding: '0 12px', borderRadius: '10px', border: '1px solid #eaedf2', backgroundColor: '#ffffff', fontSize: '13px' }}
          >
            {timezones.map((tz) => (
              <option key={tz} value={tz}>{tz}</option>
            ))}
          </select>
        </div>

        <Button type="submit" variant="primary" size="md" isLoading={loading} style={{ alignSelf: 'flex-start', marginTop: '4px' }}>
          Save Changes
        </Button>
      </form>

      {/* Danger Zone: Account Deletion */}
      <div
        style={{
          marginTop: 'var(--space-8)',
          paddingTop: 'var(--space-6)',
          borderTop: '1px solid var(--border-subtle)',
        }}
      >
        <h3 style={{ fontSize: 'var(--text-md)', fontWeight: 700, color: '#ef4444', marginBottom: '4px' }}>
          Danger Zone
        </h3>
        <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginBottom: 'var(--space-4)' }}>
          Permanently delete your user account. If you own any workspaces, you must transfer ownership or delete them first.
        </p>
        <button
          type="button"
          onClick={async () => {
            if (!window.confirm('Are you ABSOLUTELY SURE you want to delete your account? This action cannot be undone.')) return;
            try {
              setLoading(true);
              await axiosClient.delete('/api/v1/users/account');
              alert('Your account has been deleted.');
              window.location.href = '/login';
            } catch (err) {
              alert(err?.response?.data?.error?.message || err.message || 'Failed to delete account.');
            } finally {
              setLoading(false);
            }
          }}
          disabled={loading}
          style={{
            padding: '8px 16px',
            backgroundColor: 'rgba(239, 68, 68, 0.1)',
            color: '#ef4444',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            borderRadius: 'var(--radius-md)',
            fontWeight: 600,
            fontSize: 'var(--text-xs)',
            cursor: 'pointer',
          }}
        >
          🗑️ Delete My Account
        </button>
      </div>
    </div>
  );
}
