import React from 'react';
import ProfileSettingsForm from '../features/settings/components/ProfileSettingsForm';

export default function UserSettingsPage() {
  return (
    <div style={{ padding: 'var(--space-8)' }} className="animate-fade-in">
      <div style={{ marginBottom: 'var(--space-6)' }}>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-2xl)', fontWeight: 700 }}>Account & Preferences</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)', marginTop: '4px' }}>
          Update your profile details and personal configuration.
        </p>
      </div>

      <ProfileSettingsForm />
    </div>
  );
}
