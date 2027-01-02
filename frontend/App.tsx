import TermsOfService from './components/Legal/TermsOfService';
import PrivacyPolicy from './components/Legal/PrivacyPolicy';
import React, { useState, useEffect, lazy, Suspense, useCallback } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation, Outlet } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './services/api/queryClient';
import { UserRole } from './types';
import { useCurrentUser, useLogout } from './hooks/useAuth';
import { Toaster } from 'sonner';
import { offlineSyncManager } from './src/utils/offlineSync';
import { OfflineIndicator } from './src/components/OfflineIndicator';
import { ServerWarmupBanner } from './components/ServerWarmupBanner';
import { Loader2 } from 'lucide-react';
import { ThemeProvider } from './components/ThemeProvider';
import { AnalyticsTracker } from './components/Analytics/AnalyticsTracker';

// Eager load critical components for initial page
import { Login } from './components/Auth/Login';
import { Register } from './components/Auth/Register';
import { Layout } from './components/Layout';
import { RestrictedAccountModal } from './components/Auth/RestrictedAccountModal';

import { ServiceWorkerUpdateNotifier } from './components/ServiceWorkerUpdateNotifier';
import { PWAInstallPrompt } from './components/PWAInstallPrompt';
import { AboutPage, AlternativePage, BlogListPage, BlogPostPage, ClassRepsPage, ComparePage, DepartmentsPage, DocumentationPage, FeaturesPage, HowItWorksPage, LandingPage, LecturersPage, PaperRegisterPage, PricingPage, VolunteersPage } from './publicPages';

// Lazy load less critical components
import { LoadingScreen } from './components/LoadingScreen';

import { ProtectedRoute } from './components/ProtectedRoute';

// Simple lazy loader with no reload on error (show error boundary instead)
const simpleLazy = (componentImport: () => Promise<any>) =>
  lazy(async () => {
    try {
      const component = await componentImport();
      return component;
    } catch (error) {
      console.error('Failed to load component:', error);
      // Don't reload - let error boundary handle it
      throw error;
    }
  });

const StudentDashboard = simpleLazy(() => import('./components/Dashboard/StudentDashboard').then(m => ({ default: m.StudentDashboard })));
const RepAttendancePage = simpleLazy(() => import('./components/Student/RepAttendancePage').then(m => ({ default: m.RepAttendancePage })));
const AccountPage = simpleLazy(() => import('./components/Lecturer/AccountPage').then(m => ({ default: m.AccountPage })));
const MessagesPage = simpleLazy(() => import('./components/Lecturer/MessagesPage').then(m => ({ default: m.MessagesPage })));
const LecturerHome = simpleLazy(() => import('./components/Lecturer/HomePage').then(m => ({ default: m.HomePage })));
const TakeAttendancePage = simpleLazy(() => import('./components/Lecturer/TakeAttendancePage').then(m => ({ default: m.TakeAttendancePage })));
const RegistersPage = simpleLazy(() => import('./components/Lecturer/RegistersPage').then(m => ({ default: m.RegistersPage })));
const RegisterPage = simpleLazy(() => import('./components/Lecturer/RegisterPage').then(m => ({ default: m.RegisterPage })));
const LecturerCourses = simpleLazy(() => import('./components/Lecturer/CoursesPage').then(m => ({ default: m.CoursesPage })));
const CoursePage = simpleLazy(() => import('./components/Lecturer/CoursePage').then(m => ({ default: m.CoursePage })));
const CourseFormPage = simpleLazy(() => import('./components/Lecturer/CourseFormPage').then(m => ({ default: m.CourseFormPage })));
const TimetablePage = simpleLazy(() => import('./components/Lecturer/TimetablePage').then(m => ({ default: m.TimetablePage })));
const AdminDashboard = simpleLazy(() => import('./components/Dashboard/AdminDashboard').then(m => ({ default: m.AdminDashboard })));
const ClassRepDashboard = simpleLazy(() => import('./components/Dashboard/ClassRepDashboard').then(m => ({ default: m.ClassRepDashboard })));
const ProfilePage = simpleLazy(() => import('./components/Profile/ProfilePage').then(m => ({ default: m.ProfilePage })));
const Onboarding = simpleLazy(() => import('./components/Auth/Onboarding').then(module => ({ default: module.Onboarding })));
const EmailVerificationSent = simpleLazy(() => import('./components/Auth/EmailVerificationSent').then(module => ({ default: module.EmailVerificationSent })));
const VerifyEmail = simpleLazy(() => import('./components/Auth/VerifyEmail').then(module => ({ default: module.VerifyEmail })));
const OTPVerification = simpleLazy(() => import('./components/Auth/OTPVerification').then(module => ({ default: module.OTPVerification })));
const AuthCallback = simpleLazy(() => import('./components/Auth/Callback').then(module => ({ default: module.AuthCallback })));
const ForgotPassword = simpleLazy(() => import('./components/Auth/ForgotPassword').then(module => ({ default: module.ForgotPassword })));
const ResetPassword = simpleLazy(() => import('./components/Auth/ResetPassword').then(module => ({ default: module.ResetPassword })));
const StudentCoursesPage = simpleLazy(() => import('./components/Student/StudentCoursesPage').then(module => ({ default: module.default })));
const SessionsPage = simpleLazy(() => import('./components/Dashboard/SessionsPage').then(module => ({ default: module.SessionsPage })));
const PublicCheckInPage = simpleLazy(() => import('./components/Attendance/PublicCheckInPage').then(module => ({ default: module.PublicCheckInPage })));
const NotificationsPage = simpleLazy(() => import('./components/Notifications/NotificationsPage').then(module => ({ default: module.NotificationsPage })));
const SettingsPage = simpleLazy(() => import('./components/Settings/SettingsPage').then(module => ({ default: module.SettingsPage })));
const NotFound = simpleLazy(() => import('./components/NotFound').then(module => ({ default: module.NotFound })));
const UnauthorizedPage = simpleLazy(() => import('./components/UnauthorizedPage').then(module => ({ default: module.UnauthorizedPage })));
const DevicesPage = simpleLazy(() => import('./components/Security/DevicesPage').then(module => ({ default: module.DevicesPage })));

// Admin Components
const InstitutionManagement = simpleLazy(() => import('./components/Admin/InstitutionManagement').then(module => ({ default: module.InstitutionManagement })));
const InstitutionFormPage = simpleLazy(() => import('./components/Admin/InstitutionFormPage').then(module => ({ default: module.InstitutionFormPage })));
const CollegeFormPage = simpleLazy(() => import('./components/Admin/CollegeFormPage').then(module => ({ default: module.CollegeFormPage })));
const DepartmentFormPage = simpleLazy(() => import('./components/Admin/DepartmentFormPage').then(module => ({ default: module.DepartmentFormPage })));
const UserManagement = simpleLazy(() => import('./components/Admin/UserManagement').then(module => ({ default: module.UserManagement })));
const CourseManagement = simpleLazy(() => import('./components/Admin/CourseManagement').then(module => ({ default: module.CourseManagement })));
const VenueManagement = simpleLazy(() => import('./components/Admin/VenueManagement'));
const DepartmentManagement = simpleLazy(() => import('./components/Admin/DepartmentManagement').then(module => ({ default: module.DepartmentManagement })));
const BlogManagement = simpleLazy(() => import('./components/Admin/BlogManagement').then(module => ({ default: module.BlogManagement })));
const StaffManagement = simpleLazy(() => import('./components/Admin/StaffManagement').then(module => ({ default: module.StaffManagement })));
const EmailMonitor = simpleLazy(() => import('./components/Admin/EmailMonitor').then(module => ({ default: module.EmailMonitor })));
const BillingAdmin = simpleLazy(() => import('./components/Admin/BillingAdmin').then(module => ({ default: module.BillingAdmin })));
const AcceptInvitePage = simpleLazy(() => import('./components/Auth/AcceptInvitePage').then(module => ({ default: module.AcceptInvitePage })));
const CheckoutCallback = simpleLazy(() => import('./components/Billing/CheckoutCallback').then(module => ({ default: module.default })));

const PUBLIC_ROUTE_PREFIXES = [
  '/',
  '/documentation',
  '/volunteers',
  '/features',
  '/how-it-works',
  '/about',
  '/alternatives',
  '/compare',
  '/for-',
  '/blog',
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/terms',
  '/privacy',
  '/auth/callback',
  '/email-verification',
  '/verify-email',
  '/otp-verification',
  '/check-in',
  '/accept-invite',
  '/pricing',
  '/billing',
];

const isPublicPath = (pathname: string): boolean =>
  PUBLIC_ROUTE_PREFIXES.some((page) =>
    page === '/' ? pathname === '/' : pathname.startsWith(page),
  );

// Loading fallback component - for authenticated/protected routes only
const LoadingFallback: React.FC = () => <LoadingScreen message="Loading..." showOnPublicPages={false} />;

// Public routes should not display the preloader.
const PublicLoadingFallback: React.FC = () => null;

const warmUpBackend = () => {
  const rawApi = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
  if (!rawApi) return;

  const backendBase = rawApi.endsWith('/api') ? rawApi : `${rawApi}/api`;
  fetch(`${backendBase}/warmup/`, {
    method: 'GET',
    headers: {
      'Accept': 'application/json',
    },
    signal: AbortSignal.timeout(40000),
  }).catch(() => {});
};

warmUpBackend();

// Wrapper for Layout to handle props from context/hooks
const DashboardLayout: React.FC = () => {
    const { data: user, isLoading } = useCurrentUser();
    const logoutMutation = useLogout();
    const location = useLocation();
    const navigate = useNavigate();
    
    // Determine current page directly from URL to avoid state sync loops
    const pathParts = location.pathname.split('/');
    const currentPage = pathParts.length > 2 && pathParts[1] === 'dashboard' ? pathParts[2] : 'dashboard';

    const handleLogout = useCallback(() => {
        logoutMutation.mutate();
    }, [logoutMutation]);

    const handlePageChange = useCallback((page: string) => {
         const targetPath = page === 'dashboard' ? '/dashboard' : `/dashboard/${page}`;
         if (location.pathname !== targetPath) {
            navigate(targetPath);
         }
    }, [navigate, location.pathname]);

    // Only show loading on first load when no cached user is available.
    if (isLoading && !user) return <LoadingFallback />;
    if (!isLoading && !user) return <Navigate to="/login" replace />;
    const activeUser = user as NonNullable<typeof user>;

    if (activeUser.is_restricted) {
        return (
            <RestrictedAccountModal
                reason={activeUser.restriction_reason}
                note={activeUser.restriction_note}
                restrictedAt={activeUser.restricted_at ?? undefined}
                userEmail={activeUser.email}
                userName={activeUser.full_name}
            />
        );
    }

    return (
        <Layout
        userRole={activeUser.role}
        userName={activeUser.full_name}
            onLogout={handleLogout}
            currentPage={currentPage}
            setCurrentPage={handlePageChange}
        >
            <Suspense fallback={<PublicLoadingFallback />}>
              <Outlet context={{ onLogout: handleLogout }} />
            </Suspense>
        </Layout>
    );
};


const DashboardHome: React.FC = () => {
    const { data: user } = useCurrentUser();
    
    if (!user) return null;

    switch (user.role) {
        case UserRole.STUDENT:
            return <StudentDashboard userName={user.full_name} view="dashboard" />;
        case UserRole.LECTURER:
            return <LecturerHome userName={user.full_name} />;
        case UserRole.ADMIN:
            return <AdminDashboard userName={user.full_name} view="dashboard" />;
        case UserRole.CLASS_REP:
            return <ClassRepDashboard userName={user.full_name} view="dashboard" />;
        default:
            return <Navigate to="/unauthorized" replace />;
    }
};

// Admin Route Guard
const AdminRoute: React.FC<{ children: React.ReactNode; requiredPermission?: string }> = ({ children, requiredPermission }) => {
    const { data: user, isLoading } = useCurrentUser();
  const location = useLocation();
    
    if (isLoading) return <LoadingFallback />;
    if (!user || user.role !== UserRole.ADMIN) {
      return (
        <Navigate
          to="/unauthorized"
          state={{
            message: 'This admin page is restricted to administrator accounts.',
            requiredRole: [UserRole.ADMIN],
            attemptedPath: location.pathname,
          }}
          replace
        />
      );
    }

    if (requiredPermission) {
      const perms = user.permissions;
      const hasRequired = Array.isArray(perms) ? perms.includes(requiredPermission) : true;
      if (!hasRequired) {
        return (
          <Navigate
            to="/unauthorized"
            state={{
              message: 'Your account does not have permission to access this admin page.',
              requiredPermission,
              attemptedPath: location.pathname,
            }}
            replace
          />
        );
      }
    }

    return <>{children}</>;
};

// Lecturer Route Guard
const LecturerRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { data: user, isLoading } = useCurrentUser();
  const location = useLocation();
    
    if (isLoading) return <LoadingFallback />;
    if (!user || user.role !== UserRole.LECTURER) {
      return (
        <Navigate
          to="/unauthorized"
          state={{
            message: 'This page is available only to lecturers.',
            requiredRole: [UserRole.LECTURER],
            attemptedPath: location.pathname,
          }}
          replace
        />
      );
    }

    return <>{children}</>;
};

const OldReportLink: React.FC = () => {
  const params = new URLSearchParams(useLocation().search);
  const session = params.get('sessionId');
  const course = params.get('courseId');
  return <Navigate to={session ? `/dashboard/sessions/${session}` : course ? `/dashboard/courses/${course}` : '/dashboard/courses'} replace />;
};

// Class Rep Route Guard
const ClassRepRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { data: user, isLoading } = useCurrentUser();
  const location = useLocation();
    
    if (isLoading) return <LoadingFallback />;
    if (!user || (user.role !== UserRole.CLASS_REP && user.role !== UserRole.ADMIN)) {
      return (
        <Navigate
          to="/unauthorized"
          state={{
            message: 'This page is available only to class representatives.',
            requiredRole: [UserRole.CLASS_REP, UserRole.ADMIN],
            attemptedPath: location.pathname,
          }}
          replace
        />
      );
    }

    return <>{children}</>;
};

const AppContent: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { data: user, isLoading, isError } = useCurrentUser();
  const [loadTimeout, setLoadTimeout] = useState(false);

  const isPublicRoute = isPublicPath(location.pathname);

  // Safeguard: If loading takes too long (e.g., 10 seconds), show content anyway or an error
  useEffect(() => {
    const timer = setTimeout(() => {
      if (isLoading) {
        console.warn('[AppContent] Loading is taking too long, triggering safeguard.');
        setLoadTimeout(true);
      }
    }, 10000);
    return () => clearTimeout(timer);
  }, [isLoading]);

  useEffect(() => {
    if (isLoading || !user) return;

    const authFlowRoutes = ['/otp-verification', '/email-verification', '/verify-email'];
    const onAuthFlowRoute = authFlowRoutes.some((route) => location.pathname.startsWith(route));

    if (!user.email_verified && !onAuthFlowRoute) {
      navigate(`/otp-verification?email=${encodeURIComponent(user.email)}`, { replace: true });
      return;
    }

    if (user.email_verified && !user.onboarding_complete && location.pathname !== '/onboarding') {
      navigate('/onboarding', { replace: true });
      return;
    }

    if (user.email_verified && user.onboarding_complete && location.pathname === '/onboarding') {
      navigate('/dashboard', { replace: true });
    }
  }, [user, isLoading, navigate, location.pathname]);

  // For public routes, don't show loading screen on initial load
  if (isLoading && !loadTimeout && !isPublicRoute) {
    return <LoadingFallback />;
  }

  if (isError && !user) {
    console.error('[AppContent] Auth error detected');
  }

  return (
    <Suspense fallback={<PublicLoadingFallback />}>
      <main id="main-content">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/documentation" element={<DocumentationPage />} />
          <Route path="/volunteers" element={<VolunteersPage />} />
          <Route path="/features" element={<FeaturesPage />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/alternatives/paper-register" element={<PaperRegisterPage />} />
          <Route path="/alternatives/:slug" element={<AlternativePage />} />
          <Route path="/compare/lecture-attendance-nigeria" element={<ComparePage />} />
          <Route path="/for-lecturers" element={<LecturersPage />} />
          <Route path="/for-departments" element={<DepartmentsPage />} />
          <Route path="/for-class-reps" element={<ClassRepsPage />} />
          <Route path="/blog" element={<BlogListPage />} />
          <Route path="/blog/page/:page" element={<BlogListPage />} />
          <Route path="/blog/:slug" element={<BlogPostPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/otp-verification" element={<OTPVerification />} />
          <Route path="/terms" element={<TermsOfService />} />
          <Route path="/privacy" element={<PrivacyPolicy />} />
          <Route path="/auth/callback" element={<AuthCallback />} />
          <Route path="/email-verification" element={<EmailVerificationSent />} />
          <Route path="/verify-email" element={<VerifyEmail />} />
          <Route path="/check-in/:sessionCode" element={<Suspense fallback={<PublicLoadingFallback />}><PublicCheckInPage /></Suspense>} />
          <Route path="/accept-invite" element={<Suspense fallback={<PublicLoadingFallback />}><AcceptInvitePage /></Suspense>} />
          <Route path="/pricing" element={<Suspense fallback={<PublicLoadingFallback />}><PricingPage /></Suspense>} />
          <Route path="/billing/callback" element={<Suspense fallback={<PublicLoadingFallback />}><CheckoutCallback /></Suspense>} />
          
          <Route
            path="/onboarding"
            element={
              <ProtectedRoute requireEmailVerified>
                <Onboarding />
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute requireEmailVerified requireOnboardingComplete>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
              <Route index element={<DashboardHome />} />
              <Route path="profile" element={user?.role === UserRole.LECTURER ? <AccountPage /> : <ProfilePage />} />
              <Route path="sessions" element={user?.role === UserRole.LECTURER ? <RegistersPage /> : user?.role === UserRole.STUDENT ? <RepAttendancePage /> : <SessionsPage />} />
              <Route path="notifications" element={user?.role === UserRole.LECTURER ? <MessagesPage /> : <NotificationsPage />} />
              <Route path="settings" element={user?.role === UserRole.LECTURER ? <Navigate to="/dashboard/profile" replace /> : <SettingsPage />} />
              <Route path="security" element={<DevicesPage />} />
              
              {/* Common Routes with RBAC */}
              <Route path="analytics" element={
                  user?.role === UserRole.LECTURER ? (
                      <Navigate to="/dashboard/courses" replace />
                  ) : user?.role === UserRole.STUDENT || user?.role === UserRole.CLASS_REP ? (
                      <ProtectedRoute><StudentDashboard userName={user?.full_name || ''} view="analytics" /></ProtectedRoute>
                  ) : (
                    <Navigate
                      to="/unauthorized"
                      state={{
                        message: 'You cannot view analytics for this role.',
                        requiredRole: [UserRole.STUDENT, UserRole.CLASS_REP, UserRole.LECTURER],
                        attemptedPath: '/dashboard/analytics',
                      }}
                      replace
                    />
                  )
              } />

              <Route path="courses" element={
                  user?.role === UserRole.ADMIN ? (
                      <AdminRoute><CourseManagement /></AdminRoute>
                  ) : user?.role === UserRole.LECTURER ? (
                      <LecturerRoute><LecturerCourses /></LecturerRoute>
                  ) : user?.role === UserRole.STUDENT || user?.role === UserRole.CLASS_REP ? (
                      <ProtectedRoute><StudentCoursesPage userName={user?.full_name || ''} /></ProtectedRoute>
                  ) : (
                    <Navigate
                      to="/unauthorized"
                      state={{
                        message: 'You cannot view courses for this role.',
                        requiredRole: [UserRole.STUDENT, UserRole.CLASS_REP, UserRole.LECTURER, UserRole.ADMIN],
                        attemptedPath: '/dashboard/courses',
                      }}
                      replace
                    />
                  )
              } />

              <Route path="sessions/new" element={
                  <LecturerRoute><TakeAttendancePage /></LecturerRoute>
              } />
              <Route path="sessions/:sessionId" element={<LecturerRoute><RegisterPage /></LecturerRoute>} />
              <Route path="courses/new" element={<LecturerRoute><CourseFormPage key="new" /></LecturerRoute>} />
              <Route path="courses/:courseId" element={<LecturerRoute><CoursePage /></LecturerRoute>} />
              <Route path="courses/:courseId/edit" element={<LecturerRoute><CourseFormPage key="edit" /></LecturerRoute>} />

              <Route path="timetable" element={
                  user?.role === UserRole.LECTURER ? (
                      <LecturerRoute><TimetablePage /></LecturerRoute>
                  ) : user?.role === UserRole.CLASS_REP ? (
                      <ClassRepRoute><ClassRepDashboard userName={user.full_name} view="timetable" /></ClassRepRoute>
                  ) : user?.role === UserRole.STUDENT ? (
                      <ProtectedRoute><StudentDashboard userName={user?.full_name || ''} view="timetable" /></ProtectedRoute>
                  ) : (
                    <Navigate
                      to="/unauthorized"
                      state={{
                        message: 'You cannot view timetable for this role.',
                        requiredRole: [UserRole.STUDENT, UserRole.CLASS_REP, UserRole.LECTURER],
                        attemptedPath: '/dashboard/timetable',
                      }}
                      replace
                    />
                  )
              } />

              {/* Admin Specific Routes */}
              <Route path="institutions" element={<AdminRoute requiredPermission="system.settings.manage"><InstitutionManagement /></AdminRoute>} />
              <Route path="institutions/new" element={<AdminRoute requiredPermission="system.settings.manage"><InstitutionFormPage /></AdminRoute>} />
              <Route path="institutions/:id" element={<AdminRoute requiredPermission="system.settings.manage"><InstitutionManagement /></AdminRoute>} />
              <Route path="institutions/:id/edit" element={<AdminRoute requiredPermission="system.settings.manage"><InstitutionFormPage /></AdminRoute>} />
              <Route path="institutions/:id/colleges/new" element={<AdminRoute requiredPermission="system.settings.manage"><CollegeFormPage /></AdminRoute>} />
              <Route path="institutions/:id/colleges/:collegeId" element={<AdminRoute requiredPermission="system.settings.manage"><InstitutionManagement /></AdminRoute>} />
              <Route path="institutions/:id/colleges/:collegeId/edit" element={<AdminRoute requiredPermission="system.settings.manage"><CollegeFormPage /></AdminRoute>} />
              <Route path="institutions/:id/colleges/:collegeId/departments/new" element={<AdminRoute requiredPermission="system.settings.manage"><DepartmentFormPage /></AdminRoute>} />
              <Route path="institutions/:id/colleges/:collegeId/departments/:deptId/edit" element={<AdminRoute requiredPermission="system.settings.manage"><DepartmentFormPage /></AdminRoute>} />
              <Route path="users" element={<AdminRoute requiredPermission="system.users.manage"><UserManagement /></AdminRoute>} />
              <Route path="staff" element={<AdminRoute requiredPermission="system.staff.manage"><StaffManagement /></AdminRoute>} />
               <Route path="venues" element={<AdminRoute requiredPermission="venues.view"><Suspense fallback={<LoadingFallback />}><VenueManagement /></Suspense></AdminRoute>} />
              <Route path="departments" element={<AdminRoute requiredPermission="system.settings.manage"><DepartmentManagement /></AdminRoute>} />
              <Route path="blog" element={<AdminRoute requiredPermission="blog.view"><BlogManagement /></AdminRoute>} />
              <Route path="blog/posts" element={<AdminRoute requiredPermission="blog.view"><BlogManagement /></AdminRoute>} />
              <Route path="blog/categories" element={<AdminRoute requiredPermission="blog.view"><BlogManagement /></AdminRoute>} />
              <Route path="blog/tags" element={<AdminRoute requiredPermission="blog.view"><BlogManagement /></AdminRoute>} />
              <Route path="blog/subscribers" element={<AdminRoute requiredPermission="blog.view"><BlogManagement /></AdminRoute>} />
              <Route path="blog/new" element={<AdminRoute requiredPermission="blog.view"><BlogManagement /></AdminRoute>} />
              <Route path="logs" element={<AdminRoute requiredPermission="system.analytics.view"><AdminDashboard userName={user?.full_name || ''} view="logs" /></AdminRoute>} />
              <Route path="email-monitor" element={<AdminRoute requiredPermission="system.analytics.view"><EmailMonitor /></AdminRoute>} />
              <Route path="billing" element={<AdminRoute requiredPermission="billing.admin"><BillingAdmin /></AdminRoute>} />

              {/* Lecturer Specific Routes */}
              <Route path="reports" element={<LecturerRoute><OldReportLink /></LecturerRoute>} />

              {/* Class Rep Specific Routes */}
              <Route path="class-mgmt" element={<ClassRepRoute><ClassRepDashboard userName={user?.full_name || ''} view="class-mgmt" /></ClassRepRoute>} />
          </Route>
          
          <Route path="/unauthorized" element={<UnauthorizedPage />} />
          <Route path="*" element={<NotFound onBack={() => navigate('/')} />} />
        </Routes>
      </main>
    </Suspense>
  );
};

const App: React.FC = () => {
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const initialPathname = typeof window !== 'undefined' ? window.location.pathname : '/';

  const getHealthEndpoint = () => {
    const rawApi = (import.meta.env.VITE_API_URL || 'http://localhost:8000').trim().replace(/\/+$/, '');
    const apiBase = /\/api$/i.test(rawApi) ? rawApi : `${rawApi}/api`;
    return `${apiBase}/health/`;
  };

  // Initialize offline sync manager
  useEffect(() => {
    offlineSyncManager.init();
    return () => offlineSyncManager.cleanup();
  }, []);

  useEffect(() => {
    let isMounted = true;

    const wakeServer = async () => {
      const minimumSplashMs = 800; // Reduced from 2200 for faster perceived load
      const requestTimeoutMs = 5000;
      const startedAt = Date.now();
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), requestTimeoutMs);

      try {
        await fetch(getHealthEndpoint(), {
          method: 'GET',
          cache: 'no-store',
          signal: controller.signal,
        });
      } catch (err) {
        console.log('Waking server...');
      } finally {
        window.clearTimeout(timeoutId);
        const elapsed = Date.now() - startedAt;
        const remaining = Math.max(0, minimumSplashMs - elapsed);
        window.setTimeout(() => {
          if (isMounted) {
            setIsBootstrapping(false);
          }
        }, remaining);
      }
    };

    wakeServer();

    return () => {
      isMounted = false;
    };
  }, []);

  if (isBootstrapping && !isPublicPath(initialPathname)) {
    return <LoadingScreen message="Preparing your dashboard..." />;
  }

  return (
    <ThemeProvider defaultTheme="system">
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <AnalyticsTracker />
          <OfflineIndicator />
          <ServerWarmupBanner />
          <Toaster position="top-right" richColors closeButton />
          <PWAInstallPrompt />
          <ServiceWorkerUpdateNotifier />
          <AppContent />
        </BrowserRouter>
      </QueryClientProvider>
    </ThemeProvider>
  );
};

export default App;
