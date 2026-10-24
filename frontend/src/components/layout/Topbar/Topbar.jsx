import React, { useState } from 'react';
import { useAuth } from '../../../features/auth/context/AuthContext';
import NotificationBell from '../../../features/notifications/components/NotificationBell';
import ShortcutsHelpModal from '../../common/ShortcutsHelpModal';
import { useKeyboardShortcuts } from '../../../hooks/useKeyboardShortcuts';
import UserAvatar from '../../common/UserAvatar';

export default function Topbar({ onToggleTheme, currentTheme = 'light' }) {
  const { user, logout } = useAuth();
  const [isHelpOpen, setIsHelpOpen] = useState(false);

  useKeyboardShortcuts({
    onOpenSearch: () => {
      const searchInput = document.getElementById('sidebar-search-input');
      if (searchInput) searchInput.focus();
    },
    onOpenHelp: () => setIsHelpOpen((prev) => !prev),
  });

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 18) return 'Good Afternoon';
    return 'Good Evening';
  };

  const displayName = user?.full_name || (user?.email ? user.email.split('@')[0] : 'Soke Bahtera');

  return (
    <>
      <header
        style={{
          minHeight: '68px',
          backgroundColor: 'rgba(255, 255, 255, 0.85)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          borderBottom: '1px solid #eaedf2',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 32px',
          position: 'sticky',
          top: 0,
          zIndex: 15,
        }}
      >
        {/* Left: Greeting & Subtitle (From Screenshot) */}
        <div>
          <h2
            style={{
              fontSize: '18px',
              fontWeight: 800,
              color: '#101828',
              margin: 0,
              letterSpacing: '-0.02em',
            }}
          >
            {getGreeting()}, {displayName}.
          </h2>
          <p
            style={{
              fontSize: '12px',
              color: '#667085',
              margin: '2px 0 0 0',
              fontWeight: 500,
            }}
          >
            Here's what's happening across your workspace today.
          </p>
        </div>

        {/* Right: Notification + Date Range Pill + Theme + User */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {/* Shortcuts Help */}
          <button
            type="button"
            onClick={() => setIsHelpOpen(true)}
            title="Keyboard Shortcuts (?)"
            style={{
              background: '#ffffff',
              border: '1px solid #eaedf2',
              padding: '6px 10px',
              borderRadius: '9999px',
              fontSize: '13px',
              color: '#475467',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              boxShadow: '0 1px 3px rgba(16, 24, 40, 0.04)',
            }}
          >
            ⌨️
          </button>

          {/* Notification Bell */}
          <div
            style={{
              backgroundColor: '#ffffff',
              border: '1px solid #eaedf2',
              borderRadius: '9999px',
              padding: '2px',
              display: 'flex',
              alignItems: 'center',
              boxShadow: '0 1px 3px rgba(16, 24, 40, 0.04)',
            }}
          >
            <NotificationBell />
          </div>

          {/* Date Range Picker Pill (From Screenshot) */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '7px 16px',
              backgroundColor: '#ffffff',
              border: '1px solid #eaedf2',
              borderRadius: '9999px',
              fontSize: '13px',
              fontWeight: 600,
              color: '#344054',
              boxShadow: '0 1px 3px rgba(16, 24, 40, 0.04)',
              cursor: 'pointer',
            }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#667085" strokeWidth="2">
              <rect x="3" y="4" width="18" height="18" rx="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
            <span>1 June - 30 June 2026</span>
          </div>

          {/* Theme Switcher */}
          <button
            type="button"
            onClick={onToggleTheme}
            title="Toggle theme"
            style={{
              padding: '7px 12px',
              borderRadius: '9999px',
              backgroundColor: '#ffffff',
              border: '1px solid #eaedf2',
              fontSize: '12px',
              fontWeight: 600,
              color: '#475467',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: '0 1px 3px rgba(16, 24, 40, 0.04)',
            }}
          >
            <span>{currentTheme === 'light' ? '🌙' : '☀️'}</span>
          </button>

          {/* User Profile & Logout */}
          {user && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginLeft: '4px' }}>
              <UserAvatar
                user={user}
                size={32}
                borderRadius="50%"
                style={{ boxShadow: '0 2px 6px rgba(16, 24, 40, 0.12)' }}
              />

              <button
                type="button"
                onClick={logout}
                title="Logout"
                style={{
                  fontSize: '12px',
                  fontWeight: 600,
                  color: '#ef4444',
                  padding: '6px 12px',
                  borderRadius: '9999px',
                  border: '1px solid rgba(239, 68, 68, 0.2)',
                  background: 'rgba(239, 68, 68, 0.05)',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.12)')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.05)')}
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </header>

      <ShortcutsHelpModal isOpen={isHelpOpen} onClose={() => setIsHelpOpen(false)} />
    </>
  );
}
