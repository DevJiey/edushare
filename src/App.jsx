import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import AppLayout from './components/AppLayout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import InstructorDashboardPage from './pages/InstructorDashboardPage';
import AdminUsersPage from './pages/AdminUsersPage';
import AdminModerationPage from './pages/AdminModerationPage';
import AdminAnalyticsPage from './pages/AdminAnalyticsPage';
import AccountSettingsPage from './pages/AccountSettingsPage';

function getRoleHome(user) {
  if (!user) return '/login';
  if (user.role === 'admin') return '/admin/analytics';
  if (user.role === 'instructor') return '/instructor/dashboard';
  return '/student/library';
}

function RoleRedirect() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500 text-sm">
        Loading EduShare...
      </div>
    );
  }
  return <Navigate to={getRoleHome(user)} replace />;
}

function RoleRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500 text-sm">
        Loading EduShare...
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getRoleHome(user)} replace />;
  }
  return <AppLayout>{children}</AppLayout>;
}

function GuestRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  return user ? <Navigate to={getRoleHome(user)} replace /> : children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<RoleRedirect />} />
          <Route path="/dashboard" element={<RoleRedirect />} />

          {/* Guest Auth Routes (No Sidebar / No Navbar) */}
          <Route
            path="/login"
            element={
              <GuestRoute>
                <LoginPage />
              </GuestRoute>
            }
          />
          <Route
            path="/register"
            element={
              <GuestRoute>
                <RegisterPage />
              </GuestRoute>
            }
          />

          {/* BSIT Student Portal */}
          <Route
            path="/student/library"
            element={
              <RoleRoute allowedRoles={['student']}>
                <DashboardPage section="library" />
              </RoleRoute>
            }
          />
          <Route
            path="/student/submissions"
            element={
              <RoleRoute allowedRoles={['student']}>
                <DashboardPage section="submissions" />
              </RoleRoute>
            }
          />
          <Route
            path="/student/curriculum"
            element={
              <RoleRoute allowedRoles={['student']}>
                <DashboardPage section="curriculum" />
              </RoleRoute>
            }
          />
          <Route
            path="/student/account"
            element={
              <RoleRoute allowedRoles={['student']}>
                <AccountSettingsPage />
              </RoleRoute>
            }
          />

          {/* Shared Account Settings (Instructor & Admin) */}
          <Route
            path="/account"
            element={
              <RoleRoute allowedRoles={['student', 'instructor', 'admin']}>
                <AccountSettingsPage />
              </RoleRoute>
            }
          />

          {/* BSIT Instructor (Faculty Verifier) Portal */}
          <Route
            path="/instructor/dashboard"
            element={
              <RoleRoute allowedRoles={['instructor']}>
                <InstructorDashboardPage />
              </RoleRoute>
            }
          />
          <Route
            path="/instructor/library"
            element={
              <RoleRoute allowedRoles={['instructor']}>
                <DashboardPage section="library" />
              </RoleRoute>
            }
          />
          <Route
            path="/instructor/submissions"
            element={
              <RoleRoute allowedRoles={['instructor']}>
                <DashboardPage section="submissions" />
              </RoleRoute>
            }
          />
          <Route
            path="/instructor/curriculum"
            element={
              <RoleRoute allowedRoles={['instructor']}>
                <DashboardPage section="curriculum" />
              </RoleRoute>
            }
          />

          {/* Admin Control Center */}
          <Route
            path="/admin/analytics"
            element={
              <RoleRoute allowedRoles={['admin']}>
                <AdminAnalyticsPage />
              </RoleRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <RoleRoute allowedRoles={['admin']}>
                <AdminUsersPage />
              </RoleRoute>
            }
          />
          <Route
            path="/admin/moderation"
            element={
              <RoleRoute allowedRoles={['admin']}>
                <AdminModerationPage />
              </RoleRoute>
            }
          />
          <Route
            path="/admin/library"
            element={
              <RoleRoute allowedRoles={['admin']}>
                <DashboardPage section="library" />
              </RoleRoute>
            }
          />

          <Route path="*" element={<RoleRedirect />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
