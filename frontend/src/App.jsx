import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';

// Components
import LoginForm from './components/LoginForm';
import RegistrationForm from './components/RegistrationForm';
import UserStatusPage from './pages/UserStatusPage';
import AdminDashboard from './pages/AdminDashboard';
import PendingUsersPage from './pages/PendingUsersPage';
import Dashboard from './pages/Dashboard';
import HomePage from './pages/HomePage';
import RegistrationSuccess from './pages/RegistrationSuccess';
import NotFound from './pages/NotFound';

// Layout components
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import AdminRoute from './components/AdminRoute';

function App() {
  const { isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-2 text-sm text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginForm />} />
      <Route path="/register" element={<RegistrationForm />} />
      <Route path="/registration-success" element={<RegistrationSuccess />} />
      <Route path="/status" element={<UserStatusPage />} />

      {/* Protected routes */}
      <Route path="/dashboard" element={
        <ProtectedRoute>
          <Layout>
            <Dashboard />
          </Layout>
        </ProtectedRoute>
      } />

      {/* Admin routes */}
      <Route path="/admin" element={
        <AdminRoute>
          <Layout>
            <Navigate to="/admin/dashboard" replace />
          </Layout>
        </AdminRoute>
      } />
      
      <Route path="/admin/dashboard" element={
        <AdminRoute>
          <Layout>
            <AdminDashboard />
          </Layout>
        </AdminRoute>
      } />
      
      <Route path="/admin/pending-users" element={
        <AdminRoute>
          <Layout>
            <PendingUsersPage />
          </Layout>
        </AdminRoute>
      } />

      {/* 404 */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default App;