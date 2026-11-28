import { Suspense, lazy, useEffect, type ReactNode } from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { CoursesPage } from './pages/CoursesPage';
import { InternshipPage } from './pages/InternshipPage';
import { ContactPage } from './pages/ContactPage';
import { PortalAuthProvider, usePortalAuth } from './context/PortalAuthContext';
import type { PortalRole } from './types/portal';

const PortalLoginPage = lazy(() =>
  import('./pages/portal/PortalLoginPage').then((m) => ({
    default: m.PortalLoginPage,
  }))
);
const StudentPortal = lazy(() =>
  import('./pages/portal/StudentPortal').then((m) => ({
    default: m.StudentPortal,
  }))
);
const TeacherPortal = lazy(() =>
  import('./pages/portal/TeacherPortal').then((m) => ({
    default: m.TeacherPortal,
  }))
);
const AdminPortal = lazy(() =>
  import('./pages/portal/AdminPortal').then((m) => ({
    default: m.AdminPortal,
  }))
);

function PortalLoadingFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F5F5F3] px-4">
      <div className="flex items-center gap-3 rounded-xl border border-[#B8B8B5]/60 bg-white px-5 py-3.5 shadow-sm">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#080808] border-t-transparent" />
        <span className="font-display text-sm font-semibold text-[#080808]">
          Loading IDH Portal...
        </span>
      </div>
    </div>
  );
}

function ScrollManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const targetId = hash.slice(1);
      const scrollToTarget = () => {
        const element = document.getElementById(targetId);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth' });
          return true;
        }
        return false;
      };
      if (!scrollToTarget()) {
        const raf = window.requestAnimationFrame(() => {
          scrollToTarget();
        });
        return () => window.cancelAnimationFrame(raf);
      }
      return;
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname, hash]);

  return null;
}

function ProtectedPortalRoute({
  allowedRole,
  children,
}: {
  allowedRole: PortalRole;
  children: ReactNode;
}) {
  const { user, token } = usePortalAuth();

  if (!user || !token) {
    return <Navigate to={`/portal?role=${allowedRole}`} replace />;
  }

  if (user.role !== allowedRole) {
    return <Navigate to={`/portal/${user.role}`} replace />;
  }

  return <>{children}</>;
}

function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[#080808]">
      <Navbar />
      <main className="flex-1 overflow-x-clip">{children}</main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <PortalAuthProvider>
        <ScrollManager />
        <Suspense fallback={<PortalLoadingFallback />}>
          <Routes>
            <Route
              path="/"
              element={
                <PublicLayout>
                  <HomePage />
                </PublicLayout>
              }
            />
            <Route
              path="/about"
              element={
                <PublicLayout>
                  <AboutPage />
                </PublicLayout>
              }
            />
            <Route
              path="/courses"
              element={
                <PublicLayout>
                  <CoursesPage />
                </PublicLayout>
              }
            />
            <Route
              path="/internship"
              element={
                <PublicLayout>
                  <InternshipPage />
                </PublicLayout>
              }
            />
            <Route
              path="/contact"
              element={
                <PublicLayout>
                  <ContactPage />
                </PublicLayout>
              }
            />

            {/* Academy Management Portal Routes */}
            <Route path="/portal" element={<PortalLoginPage />} />
            <Route
              path="/portal/student"
              element={
                <ProtectedPortalRoute allowedRole="student">
                  <StudentPortal />
                </ProtectedPortalRoute>
              }
            />
            <Route
              path="/portal/teacher"
              element={
                <ProtectedPortalRoute allowedRole="teacher">
                  <TeacherPortal />
                </ProtectedPortalRoute>
              }
            />
            <Route
              path="/portal/admin"
              element={
                <ProtectedPortalRoute allowedRole="admin">
                  <AdminPortal />
                </ProtectedPortalRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </PortalAuthProvider>
    </BrowserRouter>
  );
}
