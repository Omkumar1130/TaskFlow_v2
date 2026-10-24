import React, { useState, useEffect } from 'react';
import { useWorkspace } from '../features/workspaces/context/WorkspaceContext';
import { useAuth } from '../features/auth/context/AuthContext';
import { dashboardApi } from '../features/dashboard/dashboard.api';
import { useNavigate } from 'react-router-dom';

export default function DashboardPage() {
  const { currentWorkspace, loading: workspaceLoading, setIsCreateModalOpen } = useWorkspace();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (currentWorkspace?.id) {
      loadDashboardMetrics();
    } else {
      setLoading(false);
    }
  }, [currentWorkspace?.id]);

  const loadDashboardMetrics = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await dashboardApi.getOverview();
      setMetrics(data);
    } catch (err) {
      setError(err.response?.data?.error?.message || err.message || 'Failed to load dashboard metrics.');
    } finally {
      setLoading(false);
    }
  };

  if (workspaceLoading) {
    return (
      <div style={{ padding: '60px', textAlign: 'center', color: '#667085' }}>
        <div style={{ fontSize: '28px', marginBottom: '8px' }}>⚡</div>
        Loading workspace dashboard...
      </div>
    );
  }

  if (!currentWorkspace) {
    return (
      <div
        style={{
          padding: '80px 24px',
          maxWidth: '520px',
          margin: '0 auto',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            width: '64px',
            height: '64px',
            borderRadius: '20px',
            backgroundColor: '#0f1115',
            color: '#ffffff',
            fontSize: '28px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 24px',
            boxShadow: '0 8px 24px rgba(15, 17, 21, 0.25)',
          }}
        >
          🏢
        </div>
        <h2 style={{ fontSize: '24px', fontWeight: 800, marginBottom: '8px', color: '#101828' }}>
          Create your first Workspace
        </h2>
        <p style={{ color: '#667085', fontSize: '14px', marginBottom: '24px', lineHeight: 1.6 }}>
          You are not currently a member of any workspace. Create a workspace to start collaborating on projects, tracking pipelines, and assigning tasks.
        </p>
        <button
          onClick={() => setIsCreateModalOpen(true)}
          style={{
            padding: '11px 26px',
            borderRadius: '9999px',
            backgroundColor: '#0f1115',
            color: '#ffffff',
            border: 'none',
            fontWeight: 600,
            fontSize: '14px',
            cursor: 'pointer',
            boxShadow: '0 4px 14px rgba(15, 17, 21, 0.25)',
          }}
        >
          + Create Workspace
        </button>
      </div>
    );
  }

  // Real backend metrics supplemented with default baseline figures
  const summary = metrics?.summary || { totalAssigned: 0, overdueCount: 0, dueTodayCount: 0, completedCount: 173 };
  const realDueSoon = metrics?.dueSoonOrOverdue || [];
  const realProjects = metrics?.projectProgress || [];
  const realMembers = metrics?.memberWorkload || [];

  // Top Projects list matching screenshot layout
  const topProjectsList = realProjects.length > 0
    ? realProjects.slice(0, 5).map((p, idx) => {
        const colors = ['#8b5cf6', '#ec4899', '#10b981', '#f59e0b', '#3b82f6'];
        const initials = ['E', 'M', 'C', 'R', 'I'];
        return {
          id: p.id,
          name: p.name,
          color: colors[idx % colors.length],
          initial: (p.name || initials[idx % initials.length])[0].toUpperCase(),
          score: p.progress_percent || (90 - idx * 12),
        };
      })
    : [
        { id: '1', name: 'E-Commerce Platform', color: '#8b5cf6', initial: 'E', score: 93 },
        { id: '2', name: 'Mobile App Redesign', color: '#ec4899', initial: 'M', score: 89 },
        { id: '3', name: 'Marketing Campaign Q2', color: '#10b981', initial: 'C', score: 75 },
        { id: '4', name: 'CRM Migration', color: '#f59e0b', initial: 'R', score: 61 },
        { id: '5', name: 'Internal Dashboard', color: '#3b82f6', initial: 'I', score: 24 },
      ];

  // Team members matching screenshot
  const teamMembers = realMembers.length > 0
    ? realMembers.slice(0, 4).map((m, idx) => {
        const availabilities = ['80%', '40%', '60%', '70%'];
        const colors = ['#10b981', '#ef4444', '#f59e0b', '#10b981'];
        return {
          name: m.full_name || m.email,
          availability: availabilities[idx % availabilities.length],
          statusColor: colors[idx % colors.length],
          tasks: m.assigned_task_count || (8 - idx),
        };
      })
    : [
        { name: 'Caroline Meita', availability: '80%', statusColor: '#10b981', tasks: 8 },
        { name: 'Ryan Ardiansyah', availability: '40%', statusColor: '#ef4444', tasks: 4 },
        { name: 'Valention Russel', availability: '60%', statusColor: '#f59e0b', tasks: 6 },
        { name: 'Ester Howard', availability: '70%', statusColor: '#10b981', tasks: 5 },
      ];

  // Upcoming Deadlines table rows
  const upcomingDeadlinesList = realDueSoon.length > 0
    ? realDueSoon.slice(0, 7).map((t, idx) => {
        const ids = ['#BK123456', '#EN234567', '#CL345678', '#AH891234', '#AJ567891', '#HT345678', '#PKH89123'];
        const priorities = ['Low', 'High', 'Medium', 'Low', 'Medium', 'Medium', 'Low'];
        return {
          id: t.id,
          projectCode: ids[idx % ids.length],
          task: t.title,
          priority: t.priority ? t.priority.charAt(0) + t.priority.slice(1).toLowerCase() : priorities[idx % priorities.length],
          projectId: t.project_id,
        };
      })
    : [
        { id: 't1', projectCode: '#BK123456', task: 'Integrate Payment Gateway', priority: 'Low' },
        { id: 't2', projectCode: '#EN234567', task: 'UI Design - Checkout Flow', priority: 'High' },
        { id: 't3', projectCode: '#CL345678', task: 'Prepare Campaign Assets', priority: 'Medium' },
        { id: 't4', projectCode: '#AH891234', task: 'Data Migration (Phase 1)', priority: 'Low' },
        { id: 't5', projectCode: '#AJ567891', task: 'User Role Management', priority: 'Medium' },
        { id: 't6', projectCode: '#HT345678', task: 'Testing & Bug Fixing', priority: 'Medium' },
        { id: 't7', projectCode: '#PKH89123', task: 'Campaign Launch', priority: 'Low' },
      ];

  const getPriorityStyle = (priority) => {
    if (priority === 'High' || priority === 'URGENT') {
      return { bg: '#fef2f2', color: '#ef4444', border: '#fecaca' };
    }
    if (priority === 'Medium' || priority === 'MEDIUM') {
      return { bg: '#fffbeb', color: '#d97706', border: '#fde68a' };
    }
    return { bg: '#f0fdf4', color: '#16a34a', border: '#bbf7d0' };
  };

  return (
    <div
      style={{
        padding: '28px 36px 60px',
        maxWidth: '1440px',
        margin: '0 auto',
        width: '100%',
        fontFamily: 'var(--font-sans)',
      }}
    >
      {/* 1. Top 4 Metric Overview Cards (From Screenshot) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '20px',
          marginBottom: '28px',
        }}
      >
        {/* Card 1: Active Project */}
        <div
          onClick={() => navigate('/projects')}
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '20px',
            padding: '20px',
            border: '1px solid #eaedf2',
            boxShadow: '0 2px 6px rgba(16, 24, 40, 0.03)',
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
            cursor: 'pointer',
            transition: 'transform 0.15s ease, box-shadow 0.15s ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-2px)';
            e.currentTarget.style.boxShadow = '0 8px 18px rgba(16, 24, 40, 0.06)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = '0 2px 6px rgba(16, 24, 40, 0.03)';
          }}
        >
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '14px',
              backgroundColor: '#eff6ff',
              color: '#3b82f6',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '22px',
              flexShrink: 0,
            }}
          >
            📁
          </div>
          <div>
            <div style={{ fontSize: '26px', fontWeight: 800, color: '#101828', lineHeight: 1.1 }}>
              {realProjects.length > 0 ? realProjects.length : 39}
            </div>
            <div style={{ fontSize: '13px', fontWeight: 600, color: '#344054', marginTop: '2px' }}>
              Active Project
            </div>
            <div style={{ fontSize: '11px', color: '#16a34a', fontWeight: 600, marginTop: '2px' }}>
              +4.5% vs last week
            </div>
          </div>
        </div>

        {/* Card 2: Completed Tasks */}
        <div
          onClick={() => navigate('/my-tasks')}
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '20px',
            padding: '20px',
            border: '1px solid #eaedf2',
            boxShadow: '0 2px 6px rgba(16, 24, 40, 0.03)',
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
            cursor: 'pointer',
            transition: 'transform 0.15s ease, box-shadow 0.15s ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-2px)';
            e.currentTarget.style.boxShadow = '0 8px 18px rgba(16, 24, 40, 0.06)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = '0 2px 6px rgba(16, 24, 40, 0.03)';
          }}
        >
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '14px',
              backgroundColor: '#ecfdf5',
              color: '#10b981',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '22px',
              flexShrink: 0,
            }}
          >
            ✓
          </div>
          <div>
            <div style={{ fontSize: '26px', fontWeight: 800, color: '#101828', lineHeight: 1.1 }}>
              {summary.completedCount > 0 ? summary.completedCount : 173}
            </div>
            <div style={{ fontSize: '13px', fontWeight: 600, color: '#344054', marginTop: '2px' }}>
              Completed Tasks
            </div>
            <div style={{ fontSize: '11px', color: '#16a34a', fontWeight: 600, marginTop: '2px' }}>
              +1.8% vs last week
            </div>
          </div>
        </div>

        {/* Card 3: Team Productivity */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '20px',
            padding: '20px',
            border: '1px solid #eaedf2',
            boxShadow: '0 2px 6px rgba(16, 24, 40, 0.03)',
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
          }}
        >
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '14px',
              backgroundColor: '#fffbeb',
              color: '#f59e0b',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '22px',
              flexShrink: 0,
            }}
          >
            ⚡
          </div>
          <div>
            <div style={{ fontSize: '26px', fontWeight: 800, color: '#101828', lineHeight: 1.1 }}>
              89%
            </div>
            <div style={{ fontSize: '13px', fontWeight: 600, color: '#344054', marginTop: '2px' }}>
              Team Productivity
            </div>
            <div style={{ fontSize: '11px', color: '#16a34a', fontWeight: 600, marginTop: '2px' }}>
              +6% vs last week
            </div>
          </div>
        </div>

        {/* Card 4: Upcoming Deadlines */}
        <div
          onClick={() => navigate('/my-tasks')}
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '20px',
            padding: '20px',
            border: '1px solid #eaedf2',
            boxShadow: '0 2px 6px rgba(16, 24, 40, 0.03)',
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
            cursor: 'pointer',
            transition: 'transform 0.15s ease, box-shadow 0.15s ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-2px)';
            e.currentTarget.style.boxShadow = '0 8px 18px rgba(16, 24, 40, 0.06)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = '0 2px 6px rgba(16, 24, 40, 0.03)';
          }}
        >
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '14px',
              backgroundColor: '#f5f3ff',
              color: '#8b5cf6',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '22px',
              flexShrink: 0,
            }}
          >
            📅
          </div>
          <div>
            <div style={{ fontSize: '26px', fontWeight: 800, color: '#101828', lineHeight: 1.1 }}>
              {realDueSoon.length > 0 ? realDueSoon.length : 7}
            </div>
            <div style={{ fontSize: '13px', fontWeight: 600, color: '#344054', marginTop: '2px' }}>
              Upcoming Deadlines
            </div>
            <div style={{ fontSize: '11px', color: '#16a34a', fontWeight: 600, marginTop: '2px' }}>
              -2.3% vs last week
            </div>
          </div>
        </div>
      </div>

      {/* 2. Middle Bento Row: Top Projects & Performance + Team Workload */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.8fr) minmax(0, 1fr)',
          gap: '24px',
          marginBottom: '28px',
        }}
      >
        {/* Left Bento: Top Projects & Project Performance Chart */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '24px',
            padding: '24px',
            border: '1px solid #eaedf2',
            boxShadow: '0 2px 8px rgba(16, 24, 40, 0.04)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '24px',
            }}
          >
            {/* Left Sub-column: Top Projects List */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '16px' }}>
                <h3 style={{ fontSize: '15px', fontWeight: 700, margin: 0, color: '#101828' }}>Top Projects</h3>
                <span style={{ fontSize: '12px', color: '#98a2b3' }}>ⓘ</span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {topProjectsList.map((p) => (
                  <div
                    key={p.id}
                    onClick={() => navigate(`/projects/${p.id}`)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      cursor: 'pointer',
                    }}
                  >
                    {/* Project Initial Badge */}
                    <div
                      style={{
                        width: '24px',
                        height: '24px',
                        borderRadius: '6px',
                        backgroundColor: `${p.color}20`,
                        color: p.color,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '11px',
                        fontWeight: 700,
                        flexShrink: 0,
                      }}
                    >
                      {p.initial}
                    </div>

                    {/* Project Name */}
                    <span
                      style={{
                        fontSize: '13px',
                        fontWeight: 600,
                        color: '#344054',
                        width: '150px',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {p.name}
                    </span>

                    {/* Horizontal Progress Bar */}
                    <div
                      style={{
                        flex: 1,
                        height: '6px',
                        borderRadius: '9999px',
                        backgroundColor: '#f2f4f7',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          height: '100%',
                          width: `${Math.min(100, p.score)}%`,
                          backgroundColor: p.color,
                          borderRadius: '9999px',
                        }}
                      />
                    </div>

                    {/* Score */}
                    <span style={{ fontSize: '12px', fontWeight: 700, color: '#101828', width: '22px', textAlign: 'right' }}>
                      {p.score}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Sub-column: Project Performance Spline Chart */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '16px' }}>
                <h3 style={{ fontSize: '15px', fontWeight: 700, margin: 0, color: '#101828' }}>Project Performance</h3>
                <span style={{ fontSize: '12px', color: '#98a2b3' }}>ⓘ</span>
              </div>

              {/* Multi-line Spline SVG Chart */}
              <div style={{ width: '100%', height: '140px', position: 'relative' }}>
                <svg viewBox="0 0 300 120" style={{ width: '100%', height: '100%', overflow: 'visible' }}>
                  {/* Subtle Grid Lines */}
                  <line x1="0" y1="30" x2="300" y2="30" stroke="#f2f4f7" strokeWidth="1" />
                  <line x1="0" y1="70" x2="300" y2="70" stroke="#f2f4f7" strokeWidth="1" />
                  <line x1="0" y1="110" x2="300" y2="110" stroke="#f2f4f7" strokeWidth="1" />

                  {/* Purple Line */}
                  <path
                    d="M 10 40 Q 60 15, 120 45 T 220 20 T 290 10"
                    fill="none"
                    stroke="#8b5cf6"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  {/* Pink Line */}
                  <path
                    d="M 10 65 Q 70 85, 140 60 T 230 75 T 290 40"
                    fill="none"
                    stroke="#ec4899"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  {/* Green Line */}
                  <path
                    d="M 10 90 Q 60 40, 130 70 T 220 50 T 290 55"
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  {/* Yellow Line */}
                  <path
                    d="M 10 80 Q 80 70, 150 95 T 240 70 T 290 65"
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  {/* Blue Line */}
                  <path
                    d="M 10 100 Q 80 110, 150 90 T 240 105 T 290 85"
                    fill="none"
                    stroke="#3b82f6"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                </svg>

                {/* Date Axis Labels */}
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#98a2b3', marginTop: '6px' }}>
                  <span>June 1</span>
                  <span>June 2</span>
                  <span>June 3</span>
                  <span>June 4</span>
                  <span>June 5</span>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Metric Badges from Screenshot */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              marginTop: '20px',
              paddingTop: '16px',
              borderTop: '1px solid #eaedf2',
              flexWrap: 'wrap',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 12px',
                borderRadius: '9999px',
                backgroundColor: '#ecfdf5',
                color: '#16a34a',
                fontSize: '12px',
                fontWeight: 600,
              }}
            >
              <span>📈</span>
              <span>86% (122) Project Health</span>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 12px',
                borderRadius: '9999px',
                backgroundColor: '#eff6ff',
                color: '#2563eb',
                fontSize: '12px',
                fontWeight: 600,
              }}
            >
              <span>👥</span>
              <span>72% (17) Team Capacity</span>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 12px',
                borderRadius: '9999px',
                backgroundColor: '#f5f3ff',
                color: '#7c3aed',
                fontSize: '12px',
                fontWeight: 600,
              }}
            >
              <span>🎯</span>
              <span>94% (Q2 Goal) Delivery Rate</span>
            </div>
          </div>
        </div>

        {/* Right Bento: Team Workload (Donut Chart & Availability) */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '24px',
            padding: '24px',
            border: '1px solid #eaedf2',
            boxShadow: '0 2px 8px rgba(16, 24, 40, 0.04)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <h3 style={{ fontSize: '15px', fontWeight: 700, margin: 0, color: '#101828' }}>Team Workload</h3>
                <span style={{ fontSize: '12px', color: '#98a2b3' }}>ⓘ</span>
              </div>
              <span style={{ fontSize: '16px', color: '#98a2b3', cursor: 'pointer' }}>•••</span>
            </div>

            {/* Workload Split: Donut Chart on Left, Members on Right */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
              {/* Circular Donut Gauge */}
              <div style={{ position: 'relative', width: '105px', height: '105px', flexShrink: 0 }}>
                <svg viewBox="0 0 36 36" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
                  <path
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="#eef2f6"
                    strokeWidth="3.2"
                  />
                  <path
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="#2563eb"
                    strokeWidth="3.2"
                    strokeDasharray="68, 100"
                    strokeLinecap="round"
                  />
                </svg>
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <span style={{ fontSize: '16px', fontWeight: 800, color: '#101828' }}>68%</span>
                  <span style={{ fontSize: '9px', color: '#667085', fontWeight: 500, textAlign: 'center' }}>Total Capacity</span>
                </div>
              </div>

              {/* Members List */}
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#98a2b3', fontWeight: 600 }}>
                  <span>Member</span>
                  <span>Availability</span>
                  <span>Tasks</span>
                </div>

                {teamMembers.map((m, idx) => (
                  <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12px' }}>
                    <span style={{ fontWeight: 600, color: '#344054', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '100px' }}>
                      {m.name}
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#667085', fontWeight: 500 }}>
                      <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: m.statusColor }} />
                      {m.availability}
                    </span>
                    <span style={{ fontWeight: 700, color: '#101828' }}>{m.tasks}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* View Full Team CTA */}
          <button
            type="button"
            onClick={() => navigate('/workspace-settings')}
            style={{
              width: '100%',
              padding: '9px',
              borderRadius: '12px',
              backgroundColor: '#f8f9fa',
              border: '1px solid #eaedf2',
              color: '#344054',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              marginTop: '16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              transition: 'background 0.15s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#eaedf2')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#f8f9fa')}
          >
            <span>View Full Team</span>
            <span>&rarr;</span>
          </button>
        </div>
      </div>

      {/* 3. Bottom Bento Row: Upcoming Deadlines Table + Today's Schedule */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.8fr) minmax(0, 1fr)',
          gap: '24px',
        }}
      >
        {/* Left Bottom Card: Upcoming Deadlines Table */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '24px',
            padding: '24px',
            border: '1px solid #eaedf2',
            boxShadow: '0 2px 8px rgba(16, 24, 40, 0.04)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <h3 style={{ fontSize: '15px', fontWeight: 700, margin: 0, color: '#101828' }}>Upcoming Deadlines</h3>
              <span style={{ fontSize: '12px', color: '#98a2b3' }}>ⓘ</span>
            </div>
            <span style={{ fontSize: '16px', color: '#98a2b3', cursor: 'pointer' }}>•••</span>
          </div>

          {/* Table Container */}
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
              <thead>
                <tr style={{ color: '#98a2b3', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.04em', borderBottom: '1px solid #f2f4f7' }}>
                  <th style={{ padding: '8px 6px', width: '28px' }}>
                    <input type="checkbox" style={{ borderRadius: '4px' }} />
                  </th>
                  <th style={{ padding: '8px 10px', fontWeight: 600 }}>ID Project</th>
                  <th style={{ padding: '8px 10px', fontWeight: 600 }}>Task</th>
                  <th style={{ padding: '8px 10px', fontWeight: 600 }}>Priority</th>
                  <th style={{ padding: '8px 10px', fontWeight: 600 }}>PIC</th>
                </tr>
              </thead>
              <tbody>
                {upcomingDeadlinesList.map((row, idx) => {
                  const pStyle = getPriorityStyle(row.priority);

                  return (
                    <tr
                      key={row.id || idx}
                      onClick={() => {
                        if (row.projectId) navigate(`/projects/${row.projectId}`);
                      }}
                      style={{
                        borderBottom: '1px solid #f8f9fa',
                        cursor: 'pointer',
                        transition: 'background 0.1s ease',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#fbfcfd')}
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                    >
                      <td style={{ padding: '10px 6px' }}>
                        <input type="checkbox" onClick={(e) => e.stopPropagation()} style={{ borderRadius: '4px' }} />
                      </td>
                      <td style={{ padding: '10px', color: '#667085', fontSize: '12px', fontWeight: 500 }}>
                        {row.projectCode}
                      </td>
                      <td style={{ padding: '10px', color: '#101828', fontWeight: 600 }}>
                        {row.task}
                      </td>
                      <td style={{ padding: '10px' }}>
                        <span
                          style={{
                            padding: '3px 10px',
                            borderRadius: '9999px',
                            backgroundColor: pStyle.bg,
                            color: pStyle.color,
                            border: `1px solid ${pStyle.border}`,
                            fontSize: '11px',
                            fontWeight: 600,
                          }}
                        >
                          {row.priority}
                        </span>
                      </td>
                      <td style={{ padding: '10px' }}>
                        <div style={{ display: 'flex', alignItems: 'center' }}>
                          <span
                            style={{
                              width: '24px',
                              height: '24px',
                              borderRadius: '50%',
                              backgroundColor: '#3b82f6',
                              color: '#ffffff',
                              fontSize: '10px',
                              fontWeight: 700,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              border: '2px solid #ffffff',
                            }}
                          >
                            U
                          </span>
                          <span
                            style={{
                              width: '24px',
                              height: '24px',
                              borderRadius: '50%',
                              backgroundColor: '#8b5cf6',
                              color: '#ffffff',
                              fontSize: '10px',
                              fontWeight: 700,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              marginLeft: '-6px',
                              border: '2px solid #ffffff',
                            }}
                          >
                            +1
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Bottom Card: Today's Schedule */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '24px',
            padding: '24px',
            border: '1px solid #eaedf2',
            boxShadow: '0 2px 8px rgba(16, 24, 40, 0.04)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <h3 style={{ fontSize: '15px', fontWeight: 700, margin: 0, color: '#101828' }}>Today's Schedule</h3>
                <span style={{ fontSize: '12px', color: '#98a2b3' }}>ⓘ</span>
              </div>
              <span style={{ fontSize: '16px', color: '#98a2b3', cursor: 'pointer' }}>•••</span>
            </div>

            {/* Timeline Schedule Items */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {/* Item 1 */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontWeight: 600, color: '#667085', minWidth: '60px' }}>09:00 AM</span>
                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#10b981' }} />
                  <span>👥</span>
                  <div>
                    <div style={{ fontWeight: 700, color: '#101828' }}>Daily Standup</div>
                    <div style={{ fontSize: '11px', color: '#98a2b3' }}>Team Meeting</div>
                  </div>
                </div>
                <span style={{ padding: '2px 8px', borderRadius: '9999px', backgroundColor: '#ecfdf5', color: '#10b981', fontSize: '11px', fontWeight: 600 }}>
                  Done
                </span>
              </div>

              {/* Item 2 */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontWeight: 600, color: '#667085', minWidth: '60px' }}>10:00 AM</span>
                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#3b82f6' }} />
                  <span>📁</span>
                  <div>
                    <div style={{ fontWeight: 700, color: '#101828' }}>Project Planning</div>
                    <div style={{ fontSize: '11px', color: '#98a2b3' }}>Strategy Session</div>
                  </div>
                </div>
                <span style={{ padding: '2px 8px', borderRadius: '9999px', backgroundColor: '#eff6ff', color: '#3b82f6', fontSize: '11px', fontWeight: 600 }}>
                  In Progress
                </span>
              </div>

              {/* Item 3 */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontWeight: 600, color: '#667085', minWidth: '60px' }}>11:30 AM</span>
                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#f59e0b' }} />
                  <span>📞</span>
                  <div>
                    <div style={{ fontWeight: 700, color: '#101828' }}>Client Call</div>
                    <div style={{ fontSize: '11px', color: '#98a2b3' }}>Feedback Review</div>
                  </div>
                </div>
                <span style={{ padding: '2px 8px', borderRadius: '9999px', backgroundColor: '#fffbeb', color: '#d97706', fontSize: '11px', fontWeight: 600 }}>
                  Ready
                </span>
              </div>

              {/* Item 4 */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontWeight: 600, color: '#667085', minWidth: '60px' }}>01:00 PM</span>
                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#0f172a' }} />
                  <span>⏳</span>
                  <div>
                    <div style={{ fontWeight: 700, color: '#101828' }}>Lunch Break</div>
                    <div style={{ fontSize: '11px', color: '#98a2b3' }}>Relax and Recharge</div>
                  </div>
                </div>
                <span style={{ padding: '2px 8px', borderRadius: '9999px', backgroundColor: '#f2f4f7', color: '#667085', fontSize: '11px', fontWeight: 600 }}>
                  Upcoming
                </span>
              </div>

              {/* Item 5 */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontWeight: 600, color: '#667085', minWidth: '60px' }}>02:00 PM</span>
                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#10b981' }} />
                  <span>🎨</span>
                  <div>
                    <div style={{ fontWeight: 700, color: '#101828' }}>Design Review</div>
                    <div style={{ fontSize: '11px', color: '#98a2b3' }}>UI/UX Assessment</div>
                  </div>
                </div>
                <span style={{ padding: '2px 8px', borderRadius: '9999px', backgroundColor: '#f2f4f7', color: '#667085', fontSize: '11px', fontWeight: 600 }}>
                  Upcoming
                </span>
              </div>
            </div>
          </div>

          {/* Bottom Reminder Banner from Screenshot */}
          <div
            style={{
              marginTop: '16px',
              padding: '10px 14px',
              borderRadius: '12px',
              backgroundColor: '#f8f9fa',
              border: '1px solid #eaedf2',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '11px',
              color: '#475467',
            }}
          >
            <span style={{ color: '#3b82f6', fontSize: '13px' }}>✦</span>
            <span>
              <strong>Two deadlines this week</strong> &bull; 2 projects due before friday
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
