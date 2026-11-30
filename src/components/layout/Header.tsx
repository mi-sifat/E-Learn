import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Shield,
  User as UserIcon,
  X,
  GraduationCap,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../services/api';

export const Header: React.FC = () => {
  const { user, isAuthenticated, isAdmin, isInstructor, logout } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [logoUrl, setLogoUrl] = useState('/assets/images/elearn-logo.png');
  const [siteName, setSiteName] = useState('E_Learn');
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    api.getCmsContent()
      .then((res) => {
        if (res.success && res.content?.branding) {
          if (res.content.branding.logo_url) setLogoUrl(res.content.branding.logo_url);
          if (res.content.branding.site_name) setSiteName(res.content.branding.site_name);
        }
      })
      .catch(() => {});
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (search.trim()) {
      navigate(`/courses?search=${encodeURIComponent(search.trim())}`);
      setMenuOpen(false);
    }
  };

  const navLinks = [
    { label: 'Home', to: '/' },
    { label: 'Courses', to: '/courses' },
    { label: 'Membership', to: '/memberships' },
    { label: 'Verify Certificate', to: '/certificate' },
    { label: 'About', to: '/about' },
    { label: 'Contact', to: '/contact' },
  ];

  const isActive = (path: string) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 transition-all duration-200 border-b ${
        scrolled
          ? 'bg-white/95 backdrop-blur-md border-neutral-200 shadow-sm'
          : 'bg-white border-neutral-100'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-[76px] flex items-center justify-between gap-4">
          {/* Brand Logo */}
          <Link
            to="/"
            onClick={() => {
              if (location.pathname === '/') window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center shrink-0"
            aria-label={`${siteName} Home`}
          >
            <img
              src={logoUrl}
              alt={`${siteName} Logo`}
              className="h-11 sm:h-12 w-auto object-contain"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = '/assets/images/elearn-logo.png';
              }}
            />
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="Main navigation">
            {navLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => {
                  if (location.pathname === item.to) window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors ${
                  isActive(item.to)
                    ? 'text-[#D62828] bg-red-50/80'
                    : 'text-neutral-700 hover:text-[#171717] hover:bg-neutral-100'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Desktop Search + Auth */}
          <div className="hidden lg:flex items-center gap-3">
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search courses..."
                aria-label="Search courses"
                className="w-48 xl:w-56 pl-9 pr-3 py-2 text-sm bg-[#F8F8F8] border border-neutral-200 rounded-lg text-[#171717] placeholder:text-neutral-400 focus:outline-none focus:border-[#D62828] focus:bg-white transition-colors"
              />
            </form>

            {isAuthenticated ? (
              <div className="flex items-center gap-2">
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold bg-neutral-100 text-[#171717] hover:bg-neutral-200 transition-colors"
                >
                  <LayoutDashboard className="w-4 h-4 text-[#D62828]" />
                  <span>{user?.name?.split(' ')[0] || 'Dashboard'}</span>
                </Link>

                {isInstructor && (
                  <Link
                    to="/instructor/dashboard"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold bg-neutral-900 text-white hover:bg-black transition-colors"
                  >
                    <GraduationCap className="w-4 h-4" />
                    <span>Instructor</span>
                  </Link>
                )}

                {isAdmin && (
                  <Link
                    to="/admin"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold bg-[#D62828] text-white hover:bg-[#b81f1f] transition-colors"
                  >
                    <Shield className="w-4 h-4" />
                    <span>Admin</span>
                  </Link>
                )}

                <button
                  type="button"
                  onClick={() => {
                    logout();
                    navigate('/');
                  }}
                  title="Sign out"
                  aria-label="Sign out"
                  className="p-2 rounded-lg text-neutral-500 hover:text-[#D62828] hover:bg-red-50 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-lg text-sm font-semibold text-[#171717] hover:bg-neutral-100 transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/login?mode=register"
                  className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#D62828] text-white hover:bg-[#b81f1f] transition-colors shadow-sm"
                >
                  Register
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Hamburger Button */}
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="lg:hidden p-2 rounded-lg text-[#171717] hover:bg-neutral-100 transition-colors"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {menuOpen && (
        <div className="lg:hidden border-t border-neutral-200 bg-white px-4 py-4 space-y-4 shadow-lg">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search courses..."
              className="w-full pl-9 pr-3 py-2.5 text-sm bg-[#F8F8F8] border border-neutral-200 rounded-lg focus:outline-none focus:border-[#D62828]"
            />
          </form>

          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {navLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`px-3 py-2.5 rounded-lg text-sm font-semibold ${
                  isActive(item.to)
                    ? 'bg-red-50 text-[#D62828]'
                    : 'text-neutral-700 hover:bg-neutral-100'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="pt-3 border-t border-neutral-100 flex flex-col gap-2">
            {isAuthenticated ? (
              <>
                <Link
                  to="/dashboard"
                  className="flex items-center justify-center gap-2 w-full py-2.5 rounded-lg bg-neutral-100 text-[#171717] text-sm font-semibold"
                >
                  <UserIcon className="w-4 h-4 text-[#D62828]" />
                  <span>My Dashboard</span>
                </Link>
                {isInstructor && (
                  <Link
                    to="/instructor/dashboard"
                    className="flex items-center justify-center gap-2 w-full py-2.5 rounded-lg bg-[#171717] text-white text-sm font-semibold"
                  >
                    <GraduationCap className="w-4 h-4" />
                    <span>Instructor Portal</span>
                  </Link>
                )}
                {isAdmin && (
                  <Link
                    to="/admin"
                    className="flex items-center justify-center gap-2 w-full py-2.5 rounded-lg bg-[#D62828] text-white text-sm font-semibold"
                  >
                    <Shield className="w-4 h-4" />
                    <span>Admin Control Center</span>
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    navigate('/');
                    setMenuOpen(false);
                  }}
                  className="flex items-center justify-center gap-2 w-full py-2.5 rounded-lg border border-neutral-200 text-neutral-700 text-sm font-semibold"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/login"
                  className="text-center py-2.5 rounded-lg border border-neutral-300 text-sm font-semibold text-[#171717]"
                >
                  Login
                </Link>
                <Link
                  to="/login?mode=register"
                  className="text-center py-2.5 rounded-lg bg-[#D62828] text-white text-sm font-semibold"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Header;
