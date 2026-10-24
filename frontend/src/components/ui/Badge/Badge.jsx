import React from 'react';

const priorityStyles = {
  URGENT: { color: 'var(--status-urgent)', bg: 'var(--status-urgent-bg)', label: 'Urgent' },
  HIGH: { color: 'var(--status-high)', bg: 'var(--status-high-bg)', label: 'High' },
  MEDIUM: { color: 'var(--status-medium)', bg: 'var(--status-medium-bg)', label: 'Medium' },
  LOW: { color: 'var(--status-low)', bg: 'var(--status-low-bg)', label: 'Low' },
};

export default function Badge({ type = 'priority', value = 'MEDIUM', label = null }) {
  const config = type === 'priority' ? priorityStyles[value] || priorityStyles.MEDIUM : null;

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '2px 8px',
        borderRadius: 'var(--radius-full)',
        fontSize: '0.75rem',
        fontWeight: '600',
        color: config ? config.color : 'inherit',
        backgroundColor: config ? config.bg : 'var(--bg-surface-hover)',
        border: '1px solid transparent',
      }}
    >
      {label || (config ? config.label : value)}
    </span>
  );
}
