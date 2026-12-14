import { useMotionPreference } from './components/useMotionPreference'
import { MotionConfig } from 'framer-motion';
import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SubscriptionProvider } from './context/SubscriptionContext';
import { ToastProvider } from './context/ToastContext';
import { ThemeProvider } from './context/ThemeContext';
import ToastContainer from './components/ui/ToastContainer';
import { ProtectedRoute, AdminRoute, PublicRoute } from './components/RouteGuards';
import Chatbot from './components/Chatbot';

// Layouts
import MainLayout from './layouts/MainLayout';
import DashboardLayout from './layouts/DashboardLayout';
import AdminLayout from './layouts/AdminLayout';

// Public Pages
import LandingPage from './pages/LandingPage';
const LoginPage = lazy(() => import('./pages/auth/LoginPage'));
const SignupPage = lazy(() => import('./pages/auth/SignupPage'));
const ForgotPasswordPage = lazy(() => import('./pages/auth/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('./pages/auth/ResetPasswordPage'));
const CharityListPage = lazy(() => import('./pages/CharityListPage'));
const CharityProfilePage = lazy(() => import('./pages/CharityProfilePage'));
const SupportPage = lazy(() => import('./pages/SupportPage'));

// Dashboard Pages
const DashboardPage = lazy(() => import('./pages/dashboard/DashboardPage'));
const ScoresPage = lazy(() => import('./pages/dashboard/ScoresPage'));
const SubscriptionPage = lazy(() => import('./pages/dashboard/SubscriptionPage'));
const CharityPage = lazy(() => import('./pages/dashboard/CharityPage'));
const RewardsPage = lazy(() => import('./pages/dashboard/RewardsPage'));
const ProfilePage = lazy(() => import('./pages/dashboard/ProfilePage'));

// Admin Pages
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers'));
const AdminDraw = lazy(() => import('./pages/admin/AdminDraw'));
const AdminCharities = lazy(() => import('./pages/admin/AdminCharities'));
const AdminWinners = lazy(() => import('./pages/admin/AdminWinners'));
const AdminSupport = lazy(() => import('./pages/admin/AdminSupport'));

function App() {
  const reduced = useMotionPreference()
  return (
    <BrowserRouter>
      <MotionConfig reducedMotion={reduced?'always':'never'}>
      <ThemeProvider>
        <AuthProvider>
          <SubscriptionProvider>
            <ToastProvider>
              <ToastContainer />
              <Chatbot />
              <Suspense fallback={<div role="status" className="p-24 text-center">Loading…</div>}>
              <Routes>
                {/* Public routes */}
                <Route element={<MainLayout />}>
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/charities" element={<CharityListPage />} />
                  <Route path="/charities/:id" element={<CharityProfilePage />} />
                  <Route path="/support" element={<SupportPage />} />
                  <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
                  <Route path="/signup" element={<PublicRoute><SignupPage /></PublicRoute>} />
                  <Route path="/forgot-password" element={<PublicRoute><ForgotPasswordPage /></PublicRoute>} />
                  <Route path="/reset-password" element={<PublicRoute><ResetPasswordPage /></PublicRoute>} />
                </Route>

                {/* Dashboard routes */}
                <Route path="/dashboard" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
                  <Route index element={<DashboardPage />} />
                  <Route path="scores" element={<ScoresPage />} />
                  <Route path="subscription" element={<SubscriptionPage />} />
                  <Route path="charity" element={<CharityPage />} />
                  <Route path="rewards" element={<RewardsPage />} />
                  <Route path="profile" element={<ProfilePage />} />
                </Route>

                {/* Admin routes */}
                <Route path="/admin" element={<AdminRoute><AdminLayout /></AdminRoute>}>
                  <Route index element={<AdminDashboard />} />
                  <Route path="users" element={<AdminUsers />} />
                  <Route path="draws" element={<AdminDraw />} />
                  <Route path="charities" element={<AdminCharities />} />
                  <Route path="winners" element={<AdminWinners />} />
                  <Route path="support" element={<AdminSupport />} />
                </Route>
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
              </Suspense>
            </ToastProvider>
          </SubscriptionProvider>
        </AuthProvider>
      </ThemeProvider>
      </MotionConfig>
    </BrowserRouter>
  );
}

export default App;
