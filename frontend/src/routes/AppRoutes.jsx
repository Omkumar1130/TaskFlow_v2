import React, { useState } from 'react';
import { Routes, Route } from 'react-router-dom';
import Sidebar from '../components/layout/Sidebar/Sidebar';
import Topbar from '../components/layout/Topbar/Topbar';
import ProtectedRoute from './ProtectedRoute';
import DashboardPage from '../pages/DashboardPage';
import UserSettingsPage from '../pages/UserSettingsPage';
import WorkspaceSettingsPage from '../pages/WorkspaceSettingsPage';
import AcceptInvitePage from '../pages/AcceptInvitePage';
import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';
import ForgotPasswordPage from '../pages/ForgotPasswordPage';
import ResetPasswordPage from '../pages/ResetPasswordPage';
import OAuthCallbackPage from '../pages/OAuthCallbackPage';
import NotFoundPage from '../pages/NotFoundPage';
import ProjectsPage from '../pages/ProjectsPage';
import ProjectDetailsPage from '../pages/ProjectDetailsPage';
import MyTasksPage from '../pages/MyTasksPage';
import TeamPage from '../pages/TeamPage';
import { WorkspaceProvider, useWorkspace } from '../features/workspaces/context/WorkspaceContext';
import CreateWorkspaceModal from '../features/workspaces/components/CreateWorkspaceModal';

function AppLayout({ theme, toggleTheme }) {
  const { isCreateModalOpen, setIsCreateModalOpen } = useWorkspace();

  return (
    <div
      style={{
        display: 'flex',
        minHeight: '100vh',
        width: '100%',
        backgroundColor: 'var(--bg-app)',
        backgroundImage: 'radial-gradient(ellipse 700px 350px at 85% 0%, rgba(219, 234, 254, 0.55) 0%, transparent 70%)',
        backgroundAttachment: 'fixed',
      }}
    >
      <Sidebar />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <Topbar currentTheme={theme} onToggleTheme={toggleTheme} />
        <main style={{ flex: 1, overflowY: 'auto' }}>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/my-tasks" element={<MyTasksPage />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/projects/:projectId" element={<ProjectDetailsPage />} />
            <Route path="/team" element={<TeamPage />} />
            <Route path="/people" element={<TeamPage />} />
            <Route path="/workspace-settings" element={<WorkspaceSettingsPage />} />
            <Route path="/settings" element={<UserSettingsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>
      </div>
      <CreateWorkspaceModal isOpen={isCreateModalOpen} onClose={() => setIsCreateModalOpen(false)} />
    </div>
  );
}

export default function AppRoutes() {
  const [theme, setTheme] = useState('light');

  const toggleTheme = () => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(nextTheme);
    document.documentElement.setAttribute('data-theme', nextTheme);
  };

  return (
    <Routes>
      {/* Public Auth Routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/oauth-callback" element={<OAuthCallbackPage />} />

      {/* Public / Authenticated Invite Route */}
      <Route
        path="/invite/:token"
        element={
          <WorkspaceProvider>
            <AcceptInvitePage />
          </WorkspaceProvider>
        }
      />

      {/* Protected App Routes with Layout */}
      <Route element={<ProtectedRoute />}>
        <Route
          path="/*"
          element={
            <WorkspaceProvider>
              <AppLayout theme={theme} toggleTheme={toggleTheme} />
            </WorkspaceProvider>
          }
        />
      </Route>
    </Routes>
  );
}
