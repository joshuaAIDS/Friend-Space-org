import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Layout } from './components/Layout';

// Pages
import Landing from './pages/Landing';
import Login from './pages/Login';
import Signup from './pages/Signup';
import JoinRequest from './pages/JoinRequest';
import Pending from './pages/Pending';
import Rejected from './pages/Rejected';
import Dashboard from './pages/Dashboard';
import Profile from './pages/Profile';
import AdminDashboard from './pages/AdminDashboard';
import CommunityChat from './pages/CommunityChat';
import PrivateChats from './pages/PrivateChats';
import Announcements from './pages/Announcements';
import Groups from './pages/Groups';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />

          {/* Protected State Routes */}
          <Route path="/join-request" element={
            <ProtectedRoute requireApproved={false}>
              <JoinRequest />
            </ProtectedRoute>
          } />
          <Route path="/pending" element={
            <ProtectedRoute requireApproved={false}>
              <Pending />
            </ProtectedRoute>
          } />
          <Route path="/rejected" element={
            <ProtectedRoute requireApproved={false}>
              <Rejected />
            </ProtectedRoute>
          } />

          {/* Member Routes */}
          <Route path="/dashboard" element={
            <ProtectedRoute>
              <Layout>
                <Dashboard />
              </Layout>
            </ProtectedRoute>
          } />
          
          <Route path="/profile" element={
            <ProtectedRoute requireApproved={false}>
              <Layout>
                <Profile />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/profile/:uid" element={
            <ProtectedRoute requireApproved={false}>
              <Layout>
                <Profile />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/chat/community" element={
            <ProtectedRoute>
              <Layout>
                <CommunityChat />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/chat/private" element={
            <ProtectedRoute>
              <Layout>
                <PrivateChats />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/chat/:chatId" element={
            <ProtectedRoute>
              <Layout>
                <CommunityChat />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/announcements" element={
            <ProtectedRoute>
              <Layout>
                <Announcements />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/groups" element={
            <ProtectedRoute>
              <Layout>
                <Groups />
              </Layout>
            </ProtectedRoute>
          } />

          {/* Admin Routes */}
          <Route path="/admin" element={
            <ProtectedRoute requireAdmin={true}>
              <Layout>
                <AdminDashboard />
              </Layout>
            </ProtectedRoute>
          } />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
