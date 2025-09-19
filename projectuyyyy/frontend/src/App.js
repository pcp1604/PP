import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import { useTheme } from './contexts/ThemeContext';

// Layout Components
import Layout from './components/Layout/Layout';
import AuthLayout from './components/Layout/AuthLayout';

// Auth Components
import Login from './pages/Auth/Login';
import Register from './pages/Auth/Register';

// Student Pages
import StudentDashboard from './pages/Student/Dashboard';
import CourseCatalog from './pages/Student/CourseCatalog';
import CourseDetail from './pages/Student/CourseDetail';
import LessonView from './pages/Student/LessonView';
import QuizView from './pages/Student/QuizView';
import Progress from './pages/Student/Progress';
import Profile from './pages/Student/Profile';

// Teacher Pages
import TeacherDashboard from './pages/Teacher/Dashboard';
import CourseManagement from './pages/Teacher/CourseManagement';
import CourseCreate from './pages/Teacher/CourseCreate';
import CourseEdit from './pages/Teacher/CourseEdit';
import LessonCreate from './pages/Teacher/LessonCreate';
import LessonEdit from './pages/Teacher/LessonEdit';
import Analytics from './pages/Teacher/Analytics';
import StudentManagement from './pages/Teacher/StudentManagement';

// Admin Pages
import AdminDashboard from './pages/Admin/Dashboard';
import UserManagement from './pages/Admin/UserManagement';

// Common Pages
import NotFound from './pages/Common/NotFound';
import LoadingSpinner from './components/UI/LoadingSpinner';

// Protected Route Component
const ProtectedRoute = ({ children, allowedRoles = [] }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingSpinner />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return children;
};

// Public Route Component (redirect if authenticated)
const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingSpinner />;
  }

  if (user) {
    // Redirect based on user role
    const redirectPath = user.role === 'admin' ? '/admin' : 
                        user.role === 'teacher' ? '/teacher' : '/student';
    return <Navigate to={redirectPath} replace />;
  }

  return children;
};

function App() {
  const { theme } = useTheme();

  return (
    <div className={`min-h-screen ${theme === 'dark' ? 'dark' : ''}`}>
      <div className="min-h-screen bg-background text-foreground">
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={
            <PublicRoute>
              <AuthLayout>
                <Login />
              </AuthLayout>
            </PublicRoute>
          } />
          <Route path="/register" element={
            <PublicRoute>
              <AuthLayout>
                <Register />
              </AuthLayout>
            </PublicRoute>
          } />

          {/* Student Routes */}
          <Route path="/student" element={
            <ProtectedRoute allowedRoles={['student']}>
              <Layout>
                <StudentDashboard />
              </Layout>
            </ProtectedRoute>
          } />
          <Route path="/student/courses" element={
            <ProtectedRoute allowedRoles={['student']}>
              <Layout>
                <CourseCatalog />
              </Layout>
            </ProtectedRoute>
          } />
          <Route path="/student/courses/:id" element={
            <ProtectedRoute allowedRoles={['student']}>
              <Layout>
                <CourseDetail />
              </Layout>
            </ProtectedRoute>
          } />
          <Route path="/student/lessons/:id" element={
            <ProtectedRoute allowedRoles={['student']}>
              <Layout>
                <LessonView />
              </Layout>
            </ProtectedRoute>
          } />
          <Route path="/student/quizzes/:id" element={
            <ProtectedRoute allowedRoles={['student']}>
              <Layout>
                <QuizView />
              </Layout>
            </ProtectedRoute>
          } />
          <Route path="/student/progress" element={
            <ProtectedRoute allowedRoles={['student']}>
              <Layout>
                <Progress />
              </Layout>
            </ProtectedRoute>
          } />
          <Route path="/student/profile" element={
            <ProtectedRoute allowedRoles={['student']}>
              <Layout>
                <Profile />
              </Layout>
            </ProtectedRoute>
          } />

          {/* Teacher Routes */}
          <Route path="/teacher" element={
            <ProtectedRoute allowedRoles={['teacher', 'admin']}>
              <Layout>
                <TeacherDashboard />
              </Layout>
            </ProtectedRoute>
          } />
          <Route path="/teacher/courses" element={
            <ProtectedRoute allowedRoles={['teacher', 'admin']}>
              <Layout>
                <CourseManagement />
              </Layout>
            </ProtectedRoute>
          } />
          <Route path="/teacher/courses/create" element={
            <ProtectedRoute allowedRoles={['teacher', 'admin']}>
              <Layout>
                <CourseCreate />
              </Layout>
            </ProtectedRoute>
          } />
          <Route path="/teacher/courses/:id/edit" element={
            <ProtectedRoute allowedRoles={['teacher', 'admin']}>
              <Layout>
                <CourseEdit />
              </Layout>
            </ProtectedRoute>
          } />
          <Route path="/teacher/lessons/create" element={
            <ProtectedRoute allowedRoles={['teacher', 'admin']}>
              <Layout>
                <LessonCreate />
              </Layout>
            </ProtectedRoute>
          } />
          <Route path="/teacher/lessons/:id/edit" element={
            <ProtectedRoute allowedRoles={['teacher', 'admin']}>
              <Layout>
                <LessonEdit />
              </Layout>
            </ProtectedRoute>
          } />
          <Route path="/teacher/analytics" element={
            <ProtectedRoute allowedRoles={['teacher', 'admin']}>
              <Layout>
                <Analytics />
              </Layout>
            </ProtectedRoute>
          } />
          <Route path="/teacher/students" element={
            <ProtectedRoute allowedRoles={['teacher', 'admin']}>
              <Layout>
                <StudentManagement />
              </Layout>
            </ProtectedRoute>
          } />

          {/* Admin Routes */}
          <Route path="/admin" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <Layout>
                <AdminDashboard />
              </Layout>
            </ProtectedRoute>
          } />
          <Route path="/admin/users" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <Layout>
                <UserManagement />
              </Layout>
            </ProtectedRoute>
          } />

          {/* Default Redirects */}
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/dashboard" element={<Navigate to="/student" replace />} />
          
          {/* 404 Route */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>
    </div>
  );
}

export default App;
