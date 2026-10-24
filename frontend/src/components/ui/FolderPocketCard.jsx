import React, { useState } from 'react';

/**
 * FolderPocketCard
 * 
 * Implements the 3D tactile folder pocket card design:
 * - Stacked paper note sheets peeking out from behind a curved front pocket flap
 * - Fully supports real project data: tasks, progress bars, open/private tags, creator, action menus
 * - Active state: rich azure blue gradient with crisp white typography
 * - Default state: velvety white surface with soft drop shadows and charcoal typography
 * - Smooth micro-animations: paper sheets slide up on hover, card elevates
 */
export default function FolderPocketCard({
  title,
  description,
  taskCount = 0,
  completedCount = 0,
  tag,
  tagColor,
  icon = '📁',
  creatorName,
  memberCount,
  isActive = false,
  onClick,
  menuItems,
  isArchived = false,
}) {
  const [isHovered, setIsHovered] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const total = Number(taskCount) || 0;
  const completed = Number(completedCount) || 0;
  const progressPercent = total > 0 ? Math.round((completed / total) * 100) : 0;

  const displayTasks = `${total} ${total === 1 ? 'task' : 'tasks'}`;
  const previewSnippet = description || 'Create tasks, track workflows, and collaborate with your team.';

  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false);
        setMenuOpen(false);
      }}
      style={{
        position: 'relative',
        width: '100%',
        minHeight: '290px',
        borderRadius: '26px',
        backgroundColor: isActive ? 'transparent' : '#ffffff',
        cursor: 'pointer',
        userSelect: 'none',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'flex-end',
        overflow: 'visible',
        border: isActive ? '1px solid rgba(59, 130, 246, 0.5)' : '1px solid rgba(0, 0, 0, 0.06)',
        boxShadow: isActive
          ? isHovered
            ? '0 20px 38px -6px rgba(52, 118, 245, 0.45), 0 8px 16px -4px rgba(52, 118, 245, 0.25)'
            : '0 14px 30px -4px rgba(52, 118, 245, 0.35), 0 4px 10px -2px rgba(52, 118, 245, 0.2)'
          : isHovered
            ? '0 18px 36px -4px rgba(16, 24, 40, 0.08), 0 6px 12px -2px rgba(16, 24, 40, 0.04)'
            : '0 8px 24px -4px rgba(16, 24, 40, 0.04), 0 2px 6px -1px rgba(16, 24, 40, 0.02)',
        transform: isHovered ? 'translateY(-4px)' : 'translateY(0)',
        transition: 'transform 0.25s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.25s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.2s ease',
      }}
    >
      {/* Upper Pocket Chamber / Back Interior Tray */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '160px',
          backgroundColor: isActive ? '#3b82f6' : '#eef2f8',
          borderTopLeftRadius: '26px',
          borderTopRightRadius: '26px',
          overflow: 'hidden',
        }}
      >
        {/* Subtle interior lighting */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: isActive
              ? 'linear-gradient(180deg, rgba(255,255,255,0.2) 0%, rgba(0,0,0,0.1) 100%)'
              : 'linear-gradient(180deg, #f5f8fc 0%, #e5ebf4 100%)',
          }}
        />

        {/* Paper Sheet 1 (Back Layer) */}
        <div
          style={{
            position: 'absolute',
            top: isHovered ? '12px' : '18px',
            left: '26px',
            right: '26px',
            height: '95px',
            backgroundColor: '#ffffff',
            borderRadius: '16px 16px 0 0',
            opacity: isActive ? 0.92 : 0.75,
            transform: 'rotate(-1.2deg)',
            boxShadow: '0 2px 6px rgba(0,0,0,0.06)',
            transition: 'top 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        />

        {/* Paper Sheet 2 (Front Layer with Preview Notes) */}
        <div
          style={{
            position: 'absolute',
            top: isHovered ? '18px' : '26px',
            left: '20px',
            right: '20px',
            height: '110px',
            backgroundColor: '#ffffff',
            borderRadius: '16px 16px 0 0',
            border: '1px solid rgba(0,0,0,0.04)',
            boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
            padding: '12px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
            transition: 'top 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          {/* Note content snippet */}
          <div
            style={{
              fontSize: '11px',
              fontWeight: 500,
              lineHeight: 1.35,
              color: '#475467',
              maxWidth: '88%',
              overflow: 'hidden',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
            }}
          >
            {previewSnippet}
          </div>

          {/* Micro placeholder task lines */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '2px', opacity: 0.35 }}>
            <div style={{ width: '65%', height: '4px', borderRadius: '2px', backgroundColor: '#98a2b3' }} />
            <div style={{ width: '40%', height: '4px', borderRadius: '2px', backgroundColor: '#98a2b3' }} />
          </div>
        </div>
      </div>

      {/* Front Flap & Card Body (Overlaps the sheets with curved pocket cutout) */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          marginTop: '80px',
          zIndex: 2,
          display: 'flex',
          flexDirection: 'column',
          borderRadius: '0 0 26px 26px',
          overflow: 'hidden',
        }}
      >
        {/* Curved Flap Top Edge SVG */}
        <div style={{ width: '100%', height: '36px', overflow: 'hidden', position: 'relative' }}>
          <svg
            viewBox="0 0 320 36"
            preserveAspectRatio="none"
            style={{
              display: 'block',
              width: '100%',
              height: '36px',
            }}
          >
            <defs>
              <linearGradient id={isActive ? 'blueFlapGrad' : 'whiteFlapGrad'} x1="0" y1="0" x2="0" y2="1">
                {isActive ? (
                  <>
                    <stop offset="0%" stopColor="#5694f7" />
                    <stop offset="100%" stopColor="#4a8cf8" />
                  </>
                ) : (
                  <>
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="100%" stopColor="#ffffff" />
                  </>
                )}
              </linearGradient>
            </defs>
            <path
              d="M 0 16 C 30 16, 50 32, 90 32 L 230 32 C 270 32, 290 8, 320 8 L 320 36 L 0 36 Z"
              fill={isActive ? 'url(#blueFlapGrad)' : '#ffffff'}
            />
          </svg>
        </div>

        {/* Flap Body Container */}
        <div
          style={{
            background: isActive
              ? 'linear-gradient(180deg, #4a8cf8 0%, #3576f5 100%)'
              : '#ffffff',
            padding: '2px 22px 20px 22px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            minHeight: '140px',
          }}
        >
          {/* Header Row: Title & Action Menu */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: 1 }}>
                <span style={{ fontSize: '16px', flexShrink: 0, opacity: isActive ? 0.95 : 0.85 }}>{icon}</span>
                <h3
                  style={{
                    fontSize: '16px',
                    fontWeight: 700,
                    margin: 0,
                    color: isActive ? '#ffffff' : '#101828',
                    letterSpacing: '-0.02em',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                  title={title}
                >
                  {title}
                </h3>
              </div>

              {/* Tag & Menu Toggle */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                {tag && (
                  <span
                    style={{
                      fontSize: '10px',
                      fontWeight: 600,
                      padding: '2px 7px',
                      borderRadius: '9999px',
                      backgroundColor: isActive ? 'rgba(255, 255, 255, 0.2)' : tagColor || 'rgba(16, 24, 40, 0.06)',
                      color: isActive ? '#ffffff' : '#344054',
                    }}
                  >
                    {tag}
                  </span>
                )}

                {menuItems && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setMenuOpen(!menuOpen);
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: '2px 6px',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      color: isActive ? 'rgba(255, 255, 255, 0.9)' : '#98a2b3',
                      fontSize: '16px',
                      lineHeight: 1,
                    }}
                  >
                    ⋮
                  </button>
                )}
              </div>
            </div>

            {/* Sub-label: task count */}
            <div
              style={{
                fontSize: '12px',
                fontWeight: 500,
                color: isActive ? 'rgba(255, 255, 255, 0.85)' : '#667085',
                marginTop: '4px',
              }}
            >
              {displayTasks}
            </div>
          </div>

          {/* Progress Bar & Footer Details (Original Functionality Restored) */}
          <div style={{ marginTop: '12px' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '11px',
                color: isActive ? 'rgba(255, 255, 255, 0.85)' : '#667085',
                marginBottom: '5px',
                fontWeight: 600,
              }}
            >
              <span>Progress</span>
              <span>{completed}/{total} ({progressPercent}%)</span>
            </div>

            {/* Visual Progress Bar */}
            <div
              style={{
                height: '5px',
                borderRadius: '9999px',
                backgroundColor: isActive ? 'rgba(255, 255, 255, 0.25)' : '#eaedf2',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  height: '100%',
                  width: `${progressPercent}%`,
                  backgroundColor: isActive ? '#ffffff' : '#10b981',
                  borderRadius: '9999px',
                  transition: 'width 0.3s ease',
                }}
              />
            </div>

            {/* Bottom Meta */}
            <div
              style={{
                fontSize: '11px',
                color: isActive ? 'rgba(255, 255, 255, 0.72)' : '#98a2b3',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginTop: '8px',
              }}
            >
              <span>{creatorName ? `By ${creatorName}` : 'Team Project'}</span>
              {memberCount !== undefined && memberCount > 1 && (
                <span>👥 {memberCount}</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Floating 3-Dots Action Menu */}
      {menuOpen && menuItems && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            position: 'absolute',
            bottom: '20px',
            right: '20px',
            minWidth: '160px',
            backgroundColor: '#ffffff',
            border: '1px solid rgba(0,0,0,0.08)',
            borderRadius: '12px',
            boxShadow: '0 12px 28px -4px rgba(16, 24, 40, 0.16)',
            zIndex: 40,
            overflow: 'hidden',
            padding: '4px',
          }}
          onMouseLeave={() => setMenuOpen(false)}
        >
          {menuItems.map((item, idx) => (
            <button
              key={idx}
              type="button"
              disabled={item.disabled}
              onClick={() => {
                setMenuOpen(false);
                item.onClick();
              }}
              style={{
                width: '100%',
                padding: '8px 12px',
                textAlign: 'left',
                background: 'none',
                border: 'none',
                fontSize: '12px',
                fontWeight: item.danger ? 600 : 500,
                color: item.danger ? '#ef4444' : item.color || '#101828',
                cursor: item.disabled ? 'not-allowed' : 'pointer',
                opacity: item.disabled ? 0.45 : 1,
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
              onMouseEnter={(e) => {
                if (!item.disabled) e.currentTarget.style.backgroundColor = item.danger ? '#fef2f2' : '#f4f6fa';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'transparent';
              }}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
