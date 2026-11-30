import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AuthProvider } from './contexts/AuthContext';
import { ToastProvider } from './components/common/Toast';
import { MainLayout } from './components/layout/MainLayout';
import { Home } from './pages/Home';
import { Courses } from './pages/Courses';
import { Login } from './pages/Login';

// Lazy-loaded routes for optimal initial bundle size and fast page transitions
const CourseDetails = lazy(() => import('./pages/CourseDetails').then(m => ({ default: m.CourseDetails })));
const Dashboard = lazy(() => import('./pages/Dashboard').then(m => ({ default: m.Dashboard })));
const Classroom = lazy(() => import('./pages/Classroom').then(m => ({ default: m.Classroom })));
const Admin = lazy(() => import('./pages/Admin').then(m => ({ default: m.Admin })));
const InstructorDashboard = lazy(() => import('./pages/InstructorDashboard').then(m => ({ default: m.InstructorDashboard })));
const About = lazy(() => import('./pages/About').then(m => ({ default: m.About })));
const Contact = lazy(() => import('./pages/Contact').then(m => ({ default: m.Contact })));
const Certificate = lazy(() => import('./pages/Certificate').then(m => ({ default: m.Certificate })));
const Memberships = lazy(() => import('./pages/Memberships').then(m => ({ default: m.Memberships })));
const FAQ = lazy(() => import('./pages/FAQ').then(m => ({ default: m.FAQ })));
const Legal = lazy(() => import('./pages/Legal').then(m => ({ default: m.Legal })));

const PageLoader: React.FC = () => (
  <div className="min-h-[60vh] flex items-center justify-center gap-2.5 text-neutral-500">
    <Loader2 className="w-6 h-6 text-[#D62828] animate-spin" />
    <span className="text-sm font-medium">Loading...</span>
  </div>
);

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Unexpected rendering error' };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-slate-50 text-center space-y-3">
          <h2 className="text-xl font-bold text-slate-900">Something went wrong</h2>
          <p className="text-sm text-red-600 font-mono max-w-lg">{this.state.message}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 rounded-lg bg-[#D62828] text-white text-sm font-bold"
          >
            Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Suspense fallback={<PageLoader />}>
          <Routes>
            {/* Public & Student Pages with Standard Navbar & Footer */}
            <Route element={<MainLayout />}>
              <Route path="/" element={<Home />} />
              <Route path="/courses" element={<Courses />} />
              <Route path="/course/:id" element={<CourseDetails />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/about" element={<About />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/certificate" element={<Certificate />} />
              <Route path="/memberships" element={<Memberships />} />
              <Route path="/faq" element={<FAQ />} />
              <Route path="/terms" element={<Legal />} />
              <Route path="/privacy" element={<Legal />} />
              <Route path="/refund" element={<Legal />} />
            </Route>

            {/* Full-Screen Standalone Layouts */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Login defaultRegister />} />
            <Route path="/admin/login" element={<Navigate to="/login" replace />} />
            <Route path="/instructor/login" element={<Navigate to="/login" replace />} />
            <Route path="/classroom/:courseId" element={<Classroom />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/admin/dashboard" element={<Admin />} />
            <Route path="/instructor" element={<InstructorDashboard />} />
            <Route path="/instructor/dashboard" element={<InstructorDashboard />} />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
    </ErrorBoundary>
  );
};

export default App;
