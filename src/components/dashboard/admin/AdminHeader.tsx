import React from 'react';
import { Link } from 'react-router-dom';
import {
  Menu,
  Bell,
  ExternalLink,
  Plus,
  LogOut,
  ShieldAlert,
  Search
} from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { Button } from '../../common/Button';

interface AdminHeaderProps {
  onOpenMobileSidebar: () => void;
  pendingOrdersCount?: number;
  onQuickAddCourse: () => void;
  onQuickVerifyOrders: () => void;
  collapsed: boolean;
}

export const AdminHeader: React.FC<AdminHeaderProps> = ({
  onOpenMobileSidebar,
  pendingOrdersCount = 0,
  onQuickAddCourse,
  onQuickVerifyOrders,
  collapsed,
}) => {
  const { user, logout } = useAuth();

  return (
    <header
      className={`h-16 bg-white border-b border-slate-200 fixed top-0 right-0 z-20 transition-all duration-300 flex items-center justify-between px-4 sm:px-6 ${
        collapsed ? 'left-0 lg:left-20' : 'left-0 lg:left-64'
      }`}
    >
      {/* Left items */}
      <div className="flex items-center gap-3">
        {/* Mobile menu trigger */}
        <button
          onClick={onOpenMobileSidebar}
          className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Global Breadcrumb */}
        <div className="hidden sm:flex items-center gap-2 text-xs font-semibold text-slate-500">
          <span className="text-slate-900 font-bold">Admin Console</span>
          <span>/</span>
          <span className="text-[#D62828] font-bold">Management Panel</span>
        </div>
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-3">
        {/* Quick verify button */}
        {pendingOrdersCount > 0 && (
          <button
            onClick={onQuickVerifyOrders}
            className="hidden md:flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 text-amber-900 border border-amber-200 rounded-lg text-xs font-bold hover:bg-amber-100 transition animate-pulse"
          >
            <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
            <span>{pendingOrdersCount} Pending TrxIDs</span>
          </button>
        )}

        {/* Quick add course button */}
        <Button
          variant="primary"
          size="sm"
          leftIcon={<Plus className="w-3.5 h-3.5" />}
          onClick={onQuickAddCourse}
          className="hidden sm:inline-flex"
        >
          New Course
        </Button>

        {/* View public site */}
        <Link
          to="/"
          target="_blank"
          className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition"
          title="Open public website in new tab"
        >
          <ExternalLink className="w-4 h-4" />
        </Link>

        {/* User profile & logout */}
        <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
          <div className="hidden md:block text-right">
            <div className="text-xs font-bold text-slate-900 leading-tight">{user?.name?.split(' ')[0]}</div>
            <div className="text-[10px] text-slate-500 uppercase font-semibold">Super Admin</div>
          </div>
          <button
            onClick={logout}
            className="p-2 rounded-lg text-red-600 hover:bg-red-50 transition"
            title="Log out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
