import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Award,
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  Lock,
  Mail,
  Phone,
  PlayCircle,
  Smartphone,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { GoogleSignInButton } from '../components/forms/GoogleSignInButton';

interface LoginProps {
  defaultRegister?: boolean;
}

export const Login: React.FC<LoginProps> = ({
  defaultRegister = false,
}) => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, isLoading: authLoading, login, register } = useAuth();

  const isRegisterParam = defaultRegister || searchParams.get('mode') === 'register';
  const redirectParam = searchParams.get('redirect');

  const [isLoginTab, setIsLoginTab] = useState(!isRegisterParam);
  const [showPassword, setShowPassword] = useState(false);

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');

  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const resolveDestination = (role?: string) => {
    const isSafeRedirect =
      redirectParam &&
      redirectParam.startsWith('/') &&
      !redirectParam.startsWith('//') &&
      !redirectParam.startsWith('/login') &&
      !redirectParam.startsWith('/register');

    if (isSafeRedirect) {
      if (redirectParam.startsWith('/admin') && role !== 'admin' && role !== 'owner') {
        // Ignore unauthorized admin redirect for non-admins
      } else if (
        redirectParam.startsWith('/instructor') &&
        role !== 'instructor' &&
        role !== 'admin' &&
        role !== 'owner'
      ) {
        // Ignore unauthorized instructor redirect for students
      } else {
        return redirectParam;
      }
    }

    if (role === 'admin' || role === 'owner') return '/admin';
    if (role === 'instructor') return '/instructor/dashboard';
    return '/dashboard';
  };

  useEffect(() => {
    setIsLoginTab(!isRegisterParam);
    setErrorMsg('');
    setSuccessMsg('');
  }, [isRegisterParam]);

  useEffect(() => {
    if (!authLoading && isAuthenticated && user) {
      navigate(resolveDestination(user.role), { replace: true });
    }
  }, [authLoading, isAuthenticated, user]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);

    try {
      const res = await login(loginEmail, loginPassword);
      if (res.success && res.user) {
        const dest = resolveDestination(res.user.role);
        setSuccessMsg('Signed in successfully! Redirecting...');
        navigate(dest, { replace: true });
      } else {
        setErrorMsg(res.message || 'Invalid email or password.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Error communicating with server.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (regPassword !== regConfirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    if (regPassword.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);
    try {
      const res = await register(regName, regEmail, regPassword, regPhone);
      if (res.success && res.user) {
        setSuccessMsg('Student account created successfully! Redirecting...');
        navigate(resolveDestination(res.user.role), { replace: true });
      } else {
        setErrorMsg(res.message || 'Registration failed.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Error communicating with server.');
    } finally {
      setLoading(false);
    }
  };

  const portalTitle = isLoginTab ? 'Sign In to E_Learn' : 'Create Student Account';
  const portalSubtitle = isLoginTab
    ? 'Sign in with your Student, Instructor, or Administrator account.'
    : 'Register a new student account to enroll in courses and earn certificates.';

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F8F8F8]">
      {/* Left Brand Panel */}
      <div className="lg:w-5/12 bg-[#171717] text-white p-8 sm:p-12 flex flex-col justify-between">
        <div>
          <Link to="/" className="inline-block bg-white px-3.5 py-2 rounded-xl">
            <img
              src="/assets/images/elearn-logo.png"
              alt="E_Learn Logo"
              className="h-10 w-auto object-contain"
            />
          </Link>
        </div>

        <div className="my-10 space-y-6 max-w-md">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#D62828]/20 border border-[#D62828]/40 text-red-200 text-xs font-bold">
            <Award className="w-3.5 h-3.5" />
            <span>Professional Online Academy</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold leading-tight">
            Master Creative Skills &amp; AI Engineering.
          </h1>
          <p className="text-sm sm:text-base text-neutral-300 leading-relaxed">
            Structured courses in design, video editing, BIM/CAD, and AI software development with verified digital certificates.
          </p>

          <ul className="space-y-3 text-sm text-neutral-300 pt-2">
            <li className="flex items-center gap-3">
              <PlayCircle className="w-4 h-4 text-[#D62828] shrink-0" />
              <span>HD video lessons &amp; project-based workflows</span>
            </li>
            <li className="flex items-center gap-3">
              <FileText className="w-4 h-4 text-[#D62828] shrink-0" />
              <span>Downloadable templates, LUTs &amp; resources</span>
            </li>
            <li className="flex items-center gap-3">
              <Award className="w-4 h-4 text-[#D62828] shrink-0" />
              <span>Verifiable digital completion certificates</span>
            </li>
            <li className="flex items-center gap-3">
              <Smartphone className="w-4 h-4 text-[#D62828] shrink-0" />
              <span>Persistent progress across desktop &amp; mobile</span>
            </li>
          </ul>
        </div>

        <div className="text-xs text-neutral-500">
          © {new Date().getFullYear()} E_Learn Platform. Secure PBKDF2 + JWT Authentication.
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md bg-white rounded-2xl border border-neutral-200 shadow-sm p-7 sm:p-9 space-y-6">
          <div className="space-y-1.5">
            <h2 className="text-2xl font-extrabold text-[#171717]">{portalTitle}</h2>
            <p className="text-xs sm:text-sm text-neutral-500">{portalSubtitle}</p>
          </div>

          {/* Login / Register Switcher */}
          <div className="grid grid-cols-2 p-1 bg-neutral-100 rounded-xl border border-neutral-200">
              <button
                type="button"
                onClick={() => {
                  setIsLoginTab(true);
                  setErrorMsg('');
                }}
                className={`py-2 rounded-lg text-xs font-bold transition-colors ${
                  isLoginTab ? 'bg-white text-[#171717] shadow-sm' : 'text-neutral-600'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsLoginTab(false);
                  setErrorMsg('');
                }}
                className={`py-2 rounded-lg text-xs font-bold transition-colors ${
                  !isLoginTab ? 'bg-white text-[#171717] shadow-sm' : 'text-neutral-600'
                }`}
              >
                Create Account
              </button>
            </div>

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 font-medium flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-[#D62828] shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          {isLoginTab ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#171717]">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-neutral-200 bg-[#F8F8F8] focus:bg-white focus:outline-none focus:border-[#D62828]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#171717]">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-10 py-2.5 text-sm rounded-xl border border-neutral-200 bg-[#F8F8F8] focus:bg-white focus:outline-none focus:border-[#D62828]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-[#171717]"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-[#D62828] hover:bg-[#b81f1f] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                <span>{loading ? 'Signing in...' : 'Sign In'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#171717]">Full Name</label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Tanvir Ahmed"
                    className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-neutral-200 bg-[#F8F8F8] focus:bg-white focus:outline-none focus:border-[#D62828]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#171717]">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-neutral-200 bg-[#F8F8F8] focus:bg-white focus:outline-none focus:border-[#D62828]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#171717]">Phone Number</label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="017XXXXXXXX"
                    className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-neutral-200 bg-[#F8F8F8] focus:bg-white focus:outline-none focus:border-[#D62828]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#171717]">Password</label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Min 6 chars"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-neutral-200 bg-[#F8F8F8] focus:bg-white focus:outline-none focus:border-[#D62828]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#171717]">Confirm</label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={regConfirmPassword}
                    onChange={(e) => setRegConfirmPassword(e.target.value)}
                    placeholder="Repeat"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-neutral-200 bg-[#F8F8F8] focus:bg-white focus:outline-none focus:border-[#D62828]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-[#D62828] hover:bg-[#b81f1f] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                <span>{loading ? 'Creating account...' : 'Create Student Account'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          <div className="relative flex items-center justify-center">
            <div className="border-t border-neutral-200 w-full" />
            <span className="bg-white px-3 text-[11px] font-semibold text-neutral-400 uppercase">
              or
            </span>
            <div className="border-t border-neutral-200 w-full" />
          </div>

          <GoogleSignInButton
            onSuccess={(loggedInUser) => navigate(resolveDestination(loggedInUser?.role), { replace: true })}
            onError={(msg) => setErrorMsg(msg)}
          />

          <div className="pt-3 border-t border-neutral-100 flex items-center justify-between gap-2 text-xs text-neutral-500">
            <Link to="/" className="hover:text-[#171717] font-medium">
              ← Back to Homepage
            </Link>
            <span className="text-[11px] text-neutral-400">
              Single Portal · Role-Based Redirect
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
