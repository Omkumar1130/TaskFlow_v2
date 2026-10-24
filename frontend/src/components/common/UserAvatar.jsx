import React, { useState } from 'react';

const AVATAR_PALETTES = [
  { bg: '#eff6ff', text: '#1d4ed8', border: '#bfdbfe' }, // Blue
  { bg: '#ecfdf5', text: '#047857', border: '#a7f3d0' }, // Emerald
  { bg: '#fef3c7', text: '#b45309', border: '#fde68a' }, // Amber
  { bg: '#f3e8ff', text: '#7e22ce', border: '#e9d5ff' }, // Purple
  { bg: '#fce7f3', text: '#be185d', border: '#fbcfe8' }, // Pink
  { bg: '#e0e7ff', text: '#4338ca', border: '#c7d2fe' }, // Indigo
  { bg: '#ccfbf1', text: '#0f766e', border: '#99f6e4' }, // Teal
  { bg: '#ffedd5', text: '#c2410c', border: '#fed7aa' }, // Orange
  { bg: '#f1f5f9', text: '#334155', border: '#cbd5e1' }, // Slate
  { bg: '#fee2e2', text: '#b91c1c', border: '#fecaca' }, // Rose
];

export function getAvatarColor(identifier) {
  if (!identifier) return AVATAR_PALETTES[0];
  const str = String(identifier).toLowerCase();
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return AVATAR_PALETTES[Math.abs(hash) % AVATAR_PALETTES.length];
}

export function getInitials(name, email) {
  if (name && name.trim()) {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return parts[0].slice(0, 2).toUpperCase();
  }
  if (email && email.trim()) {
    return email.trim().slice(0, 2).toUpperCase();
  }
  return 'U';
}

export default function UserAvatar({
  user,
  name,
  email,
  avatarUrl,
  size = 32,
  borderRadius = '8px',
  style = {},
  showBorder = true,
  title,
}) {
  const [imgError, setImgError] = useState(false);

  const finalName = user?.full_name || user?.name || name || '';
  const finalEmail = user?.email || email || '';
  const finalAvatar = user?.avatar_url || avatarUrl;
  const identifier = user?.id || finalEmail || finalName;

  const initials = getInitials(finalName, finalEmail);
  const palette = getAvatarColor(identifier);
  const displayTitle = title || finalName || finalEmail;

  const hasValidImage = Boolean(finalAvatar && !imgError);

  const containerStyle = {
    width: `${size}px`,
    height: `${size}px`,
    borderRadius: borderRadius,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    overflow: 'hidden',
    userSelect: 'none',
    position: 'relative',
    backgroundColor: hasValidImage ? '#f2f4f7' : palette.bg,
    color: palette.text,
    border: showBorder ? `1px solid ${hasValidImage ? 'rgba(0,0,0,0.08)' : palette.border}` : 'none',
    fontSize: `${Math.max(10, Math.round(size * 0.38))}px`,
    fontWeight: 700,
    letterSpacing: '-0.02em',
    ...style,
  };

  if (hasValidImage) {
    return (
      <div style={containerStyle} title={displayTitle}>
        <img
          src={finalAvatar}
          alt={finalName || 'User'}
          onError={() => setImgError(true)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
          }}
        />
      </div>
    );
  }

  return (
    <div style={containerStyle} title={displayTitle}>
      {initials}
    </div>
  );
}
