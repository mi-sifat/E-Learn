import React from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  TrendingUp,
  FileBarChart2,
  BookOpen,
  Layers,
  Users,
  UserCheck,
  CreditCard,
  Tag,
  Star,
  Globe,
  FileText,
  HelpCircle,
  Search,
  Shield,
  Activity,
  Settings,
  Database,
  ChevronLeft,
  ChevronRight,
  X
} from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';

export interface AdminNavGroup {
  title: string;
  items: Array<{
    id: string;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }>;
}

interface AdminSidebarProps {
  activeSection: string;
  onSelectSection: (id: string) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  pendingOrdersCount?: number;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  activeSection,
  onSelectSection,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  pendingOrdersCount = 0,
}) => {
  const { user } = useAuth();

  const navGroups: AdminNavGroup[] = [
    {
      title: 'Overview',
      items: [
        { id: 'overview', label: 'Dashboard Home', icon: <LayoutDashboard className="w-4 h-4" /> },
        { id: 'analytics', label: 'Sales & Analytics', icon: <TrendingUp className="w-4 h-4" /> },
        { id: 'reports', label: 'Financial Reports', icon: <FileBarChart2 className="w-4 h-4" /> },
      ],
    },
    {
      title: 'Learning Management',
      items: [
        { id: 'courses', label: 'Course Catalog', icon: <BookOpen className="w-4 h-4" /> },
        { id: 'categories', label: 'Categories CMS', icon: <Layers className="w-4 h-4" /> },
        { id: 'students', label: 'Student Directory', icon: <Users className="w-4 h-4" /> },
        { id: 'instructors', label: 'Instructors', icon: <UserCheck className="w-4 h-4" /> },
      ],
    },
    {
      title: 'Business & Sales',
      items: [
        {
          id: 'orders',
          label: 'Orders & Payments',
          icon: <CreditCard className="w-4 h-4" />,
          badge: pendingOrdersCount > 0 ? pendingOrdersCount : undefined,
        },
        { id: 'coupons', label: 'Coupons & Discounts', icon: <Tag className="w-4 h-4" /> },
        { id: 'memberships', label: 'Memberships', icon: <CreditCard className="w-4 h-4" /> },
        { id: 'reviews', label: 'Reviews Moderation', icon: <Star className="w-4 h-4" /> },
      ],
    },
    {
      title: 'Website CMS',
      items: [
        { id: 'cms_home', label: 'Homepage Content', icon: <Globe className="w-4 h-4" /> },
        { id: 'cms_pages', label: 'Website Pages', icon: <FileText className="w-4 h-4" /> },
        { id: 'cms_faq', label: 'FAQ & Policies', icon: <HelpCircle className="w-4 h-4" /> },
        { id: 'cms_seo', label: 'SEO & Branding', icon: <Search className="w-4 h-4" /> },
      ],
    },
    {
      title: 'Administration',
      items: [
        { id: 'staff', label: 'Admin Staff & Roles', icon: <Shield className="w-4 h-4" /> },
        { id: 'logs', label: 'System Audit Logs', icon: <Activity className="w-4 h-4" /> },
      ],
    },
    {
      title: 'System',
      items: [
        { id: 'settings', label: 'Gateway Settings', icon: <Settings className="w-4 h-4" /> },
        { id: 'system', label: 'Backup & Health', icon: <Database className="w-4 h-4" /> },
      ],
    },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#171717] text-slate-300 select-none">
      {/* Brand Header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-white/10 flex-shrink-0">
        <Link to="/" className="flex items-center gap-3 text-white overflow-hidden">
          <img
            src="/assets/images/elearn-logo.png"
            alt="E_Learn"
            className="h-8 object-contain brightness-0 invert"
          />
          {!collapsed && (
            <span className="text-[10px] font-extrabold bg-[#D62828] text-white px-2 py-0.5 rounded tracking-wider uppercase">
              Control
            </span>
          )}
        </Link>
        <div className="flex items-center gap-1">
          {/* Mobile close */}
          <button
            onClick={onCloseMobile}
            className="lg:hidden text-slate-400 hover:text-white p-1 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
          {/* Desktop collapse toggle */}
          <button
            onClick={onToggleCollapse}
            className="hidden lg:flex text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Nav links */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {navGroups.map((group, gIdx) => (
          <div key={gIdx} className="space-y-1">
            {!collapsed && (
              <h4 className="px-3 text-[10px] font-extrabold tracking-wider text-slate-400 uppercase">
                {group.title}
              </h4>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      onSelectSection(item.id);
                      onCloseMobile();
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                      isActive
                        ? 'bg-[#D62828] text-white font-bold shadow-md shadow-red-950/40'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white'
                    }`}
                    title={collapsed ? item.label : undefined}
                  >
                    <span className={isActive ? 'text-white' : 'text-slate-400'}>
                      {item.icon}
                    </span>
                    {!collapsed && (
                      <span className="flex-1 text-left truncate">{item.label}</span>
                    )}
                    {!collapsed && item.badge !== undefined && (
                      <span className="bg-white text-[#D62828] text-[10px] font-black px-1.5 py-0.2 rounded-full">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Footer Profile pill */}
      <div className="p-3 border-t border-white/10 bg-black/30 flex items-center gap-3">
        <img
          src={user?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80'}
          alt={user?.name || 'Admin'}
          className="w-8 h-8 rounded-full border border-white/20 object-cover flex-shrink-0"
        />
        {!collapsed && (
          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold text-white truncate">{user?.name || 'Administrator'}</div>
            <div className="text-[10px] text-slate-400 truncate">{user?.email}</div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <aside
        className={`hidden lg:block fixed inset-y-0 left-0 z-30 transition-all duration-300 ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Off-canvas Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <div className="relative w-72 max-w-full flex-1">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};
