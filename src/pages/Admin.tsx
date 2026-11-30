import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle,
  CreditCard,
  DollarSign,
  Download,
  Edit2,
  ExternalLink,
  Layers,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Shield,
  Star,
  Tag,
  Trash2,
  TrendingUp,
  UserCheck,
  Users,
  XCircle,
  AlertCircle,
  Globe,
  Database,
  Activity,
  FileText
} from 'lucide-react';
import {
  ActivityLog,
  AdminAnalytics,
  Category,
  CMSContent,
  Coupon,
  Course,
  Enrollment,
  HeroBanner,
  MembershipOrder,
  MembershipPlan,
  Order,
  PlatformHighlight,
  PlatformSettings,
  Review,
  StudentDetailProfile,
  SystemHealth,
  User
} from '../types';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { AdminSidebar } from '../components/dashboard/admin/AdminSidebar';
import { AdminHeader } from '../components/dashboard/admin/AdminHeader';
import { StatCard } from '../components/dashboard/common/StatCard';
import { StatusBadge } from '../components/dashboard/common/StatusBadge';
import { SearchInput } from '../components/dashboard/common/SearchInput';
import { ConfirmModal } from '../components/dashboard/common/ConfirmModal';
import { TabGroup } from '../components/dashboard/common/TabGroup';
import { Drawer } from '../components/dashboard/common/Drawer';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';

export const Admin: React.FC = () => {
  const { user, isAdmin, isOwner, isAuthenticated, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();

  // Navigation state
  const [activeSection, setActiveSection] = useState<string>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState<boolean>(false);

  // Data states
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [instructors, setInstructors] = useState<User[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [students, setStudents] = useState<User[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [membershipPlans, setMembershipPlans] = useState<MembershipPlan[]>([]);
  const [membershipOrders, setMembershipOrders] = useState<MembershipOrder[]>([]);
  const [editingPlan, setEditingPlan] = useState<Partial<MembershipPlan> | null>(null);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [cmsContent, setCmsContent] = useState<CMSContent>({});
  const [staffUsers, setStaffUsers] = useState<User[]>([]);
  const [systemHealth, setSystemHealth] = useState<SystemHealth | null>(null);
  const [backups, setBackups] = useState<Array<{ name: string; created_at: string }>>([]);
  const [settings, setSettings] = useState<PlatformSettings>({});
  const [loading, setLoading] = useState(true);

  // Search & Filter states
  const [orderFilter, setOrderFilter] = useState<string>('all');
  const [orderSearch, setOrderSearch] = useState<string>('');
  const [studentSearch, setStudentSearch] = useState<string>('');
  const [courseSearch, setCourseSearch] = useState<string>('');

  // Selected Student 360 Drawer state
  const [selectedStudentDetail, setSelectedStudentDetail] = useState<StudentDetailProfile | null>(null);
  const [loadingStudentDetail, setLoadingStudentDetail] = useState<boolean>(false);

  // Modals state
  const [rejectingOrder, setRejectingOrder] = useState<Order | null>(null);
  const [rejectionReason, setRejectionReason] = useState<string>('');

  // Course Edit Modal
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [isEditingCourse, setIsEditingCourse] = useState(false);
  const [courseEditTab, setCourseEditTab] = useState<'basic' | 'landing' | 'faq' | 'curriculum'>('basic');
  const [uploadingThumb, setUploadingThumb] = useState(false);

  // Instructor Modal
  const [isInstructorModalOpen, setIsInstructorModalOpen] = useState(false);
  const [instName, setInstName] = useState('');
  const [instEmail, setInstEmail] = useState('');
  const [instPhone, setInstPhone] = useState('');
  const [instPass, setInstPass] = useState('');
  const [instAssigned, setInstAssigned] = useState<string[]>([]);

  // Category Modal
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [catId, setCatId] = useState<string | undefined>(undefined);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catImage, setCatImage] = useState('');
  const [catVisible, setCatVisible] = useState(true);
  const [catOrder, setCatOrder] = useState<number>(1);

  // Coupon Modal
  const [isCouponModalOpen, setIsCouponModalOpen] = useState(false);
  const [cpnCode, setCpnCode] = useState('');
  const [cpnType, setCpnType] = useState<'percent' | 'fixed'>('percent');
  const [cpnValue, setCpnValue] = useState<number>(10);
  const [cpnMaxUses, setCpnMaxUses] = useState<number>(100);

  // Staff Admin Modal
  const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPass, setStaffPass] = useState('');
  const [staffPhone, setStaffPhone] = useState('');

  // Feedback Notification
  const [alertMsg, setAlertMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (!authLoading && (!isAuthenticated || !isAdmin)) {
      navigate('/login?redirect=/admin');
    }
  }, [authLoading, isAuthenticated, isAdmin, navigate]);

  const loadAllData = async () => {
    setLoading(true);
    try {
      const [
        anRes, oRes, cRes, iRes, catRes, sRes, rRes, logRes, cpnRes, cmsRes, staffRes, healthRes, bkRes, setRes, memPlanRes, memOrdRes
      ] = await Promise.all([
        api.getAdminAnalytics().catch(() => ({ success: false, analytics: null })),
        api.getAdminOrders().catch(() => ({ success: false, orders: [] })),
        api.getCourses().catch(() => ({ success: false, courses: [] })),
        api.getAdminInstructors().catch(() => ({ success: false, instructors: [] })),
        api.getCategories().catch(() => ({ success: false, categories: [] })),
        api.getAdminStudents().catch(() => ({ success: false, users: [], enrollments: [] })),
        api.getAdminReviews().catch(() => ({ success: false, reviews: [] })),
        api.getAdminLogs().catch(() => ({ success: false, logs: [] })),
        api.getAdminCoupons().catch(() => ({ success: false, coupons: [] })),
        api.getCmsContent().catch(() => ({ success: false, content: {} })),
        api.getAdminUsers().catch(() => ({ success: false, admins: [] })),
        api.getSystemHealth().catch(() => ({ success: false, health: null })),
        api.getSystemBackups().catch(() => ({ success: false, backups: [] })),
        api.getSettings().catch(() => ({ success: false, settings: {} })),
        api.getAdminMemberships().catch(() => ({ success: false, memberships: [] })),
        api.getAdminMembershipOrders().catch(() => ({ success: false, orders: [] }))
      ]);

      if (anRes.success && anRes.analytics) setAnalytics(anRes.analytics);
      if (oRes.success) setOrders(oRes.orders);
      if (cRes.success) setCourses(cRes.courses);
      if (iRes.success) setInstructors(iRes.instructors);
      if (catRes.success) setCategories(catRes.categories);
      if (sRes.success) {
        setStudents(sRes.users);
        setEnrollments(sRes.enrollments || []);
      }
      if (rRes.success) setReviews(rRes.reviews);
      if (logRes.success) setLogs(logRes.logs);
      if (cpnRes.success) setCoupons(cpnRes.coupons);
      if (cmsRes.success) setCmsContent(cmsRes.content);
      if (staffRes.success) setStaffUsers(staffRes.admins);
      if (healthRes.success && healthRes.health) setSystemHealth(healthRes.health);
      if (bkRes.success) setBackups(bkRes.backups);
      if (setRes.success) setSettings(setRes.settings);
      if (memPlanRes.success) setMembershipPlans(memPlanRes.memberships);
      if (memOrdRes.success) setMembershipOrders(memOrdRes.orders);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      loadAllData();
    }
  }, [isAdmin]);

  // View Student 360 Profile
  const handleOpenStudentDetail = async (studentId: string) => {
    setLoadingStudentDetail(true);
    try {
      const res = await api.getStudentDetail(studentId);
      if (res.success) {
        setSelectedStudentDetail({
          student: res.student,
          enrollments: res.enrollments,
          orders: res.orders,
          courses_progress: res.courses_progress
        });
      }
    } catch (err: any) {
      setAlertMsg({ type: 'error', text: 'Could not load student profile: ' + err.message });
    } finally {
      setLoadingStudentDetail(false);
    }
  };

  // Toggle Student Status (Active / Suspended)
  const handleToggleStudentStatus = async (studentId: string, currentStatus?: string) => {
    const nextStatus = currentStatus === 'suspended' ? 'active' : 'suspended';
    try {
      const res = await api.updateStudentStatus(studentId, nextStatus);
      if (res.success) {
        setAlertMsg({ type: 'success', text: res.message });
        if (selectedStudentDetail && selectedStudentDetail.student.id === studentId) {
          setSelectedStudentDetail({
            ...selectedStudentDetail,
            student: { ...selectedStudentDetail.student, status: nextStatus }
          });
        }
        loadAllData();
      }
    } catch (err: any) {
      setAlertMsg({ type: 'error', text: err.message });
    }
  };

  // Approve Order
  const handleApproveOrder = async (order: Order) => {
    if (!window.confirm(`Approve Order #${order.order_number} for ${order.student_name}? This immediately unlocks the classroom for the student.`)) {
      return;
    }
    try {
      const res = await api.approveAdminOrder(order.id);
      if (res.success) {
        setAlertMsg({ type: 'success', text: res.message || `Order #${order.order_number} approved!` });
        loadAllData();
      }
    } catch (err: any) {
      setAlertMsg({ type: 'error', text: err.message || 'Failed to approve order.' });
    }
  };

  // Reject Order
  const handleConfirmRejectOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectingOrder) return;
    try {
      const res = await api.rejectAdminOrder(rejectingOrder.id, rejectionReason);
      if (res.success) {
        setAlertMsg({ type: 'success', text: `Order #${rejectingOrder.order_number} rejected.` });
        setRejectingOrder(null);
        setRejectionReason('');
        loadAllData();
      }
    } catch (err: any) {
      setAlertMsg({ type: 'error', text: err.message || 'Failed to reject order.' });
    }
  };

  // Course Save
  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCourse) return;

    const syncedCourse: Course = {
      ...editingCourse,
      lessons_count: (editingCourse.lessons || []).length,
    };

    try {
      const res = await api.saveAdminCourse(syncedCourse);
      if (res.success) {
        setAlertMsg({ type: 'success', text: 'Course saved successfully!' });
        setIsEditingCourse(false);
        setEditingCourse(null);
        setCourseEditTab('basic');
        loadAllData();
      }
    } catch (err: any) {
      setAlertMsg({ type: 'error', text: err.message || 'Failed to save course.' });
    }
  };

  // Course Delete
  const handleDeleteCourse = async (id: string) => {
    if (!window.confirm('Delete this course permanently?')) return;
    try {
      const res = await api.deleteAdminCourse(id);
      if (res.success) {
        setAlertMsg({ type: 'success', text: 'Course deleted successfully!' });
        loadAllData();
      }
    } catch (err: any) {
      setAlertMsg({ type: 'error', text: err.message || 'Failed to delete course.' });
    }
  };

  // Category Save & Delete
  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName) return;
    try {
      const res = await api.saveAdminCategory({
        id: catId,
        name: catName,
        description: catDesc,
        image_url: catImage,
        is_visible: catVisible,
        order: catOrder,
      });
      if (res.success) {
        setAlertMsg({ type: 'success', text: 'Category saved!' });
        setIsCategoryModalOpen(false);
        setCatId(undefined);
        setCatName('');
        setCatDesc('');
        setCatImage('');
        setCatVisible(true);
        setCatOrder(1);
        loadAllData();
      }
    } catch (err: any) {
      setAlertMsg({ type: 'error', text: err.message });
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (!window.confirm('Delete this category?')) return;
    try {
      const res = await api.deleteAdminCategory(id);
      if (res.success) {
        setAlertMsg({ type: 'success', text: 'Category deleted!' });
        loadAllData();
      }
    } catch (err: any) {
      setAlertMsg({ type: 'error', text: err.message });
    }
  };

  // Coupon Save & Delete
  const handleSaveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cpnCode) return;
    try {
      const res = await api.saveAdminCoupon({
        code: cpnCode,
        discount_type: cpnType,
        value: cpnValue,
        max_uses: cpnMaxUses,
        active: true
      });
      if (res.success) {
        setAlertMsg({ type: 'success', text: 'Coupon created successfully!' });
        setIsCouponModalOpen(false);
        setCpnCode('');
        loadAllData();
      }
    } catch (err: any) {
      setAlertMsg({ type: 'error', text: err.message });
    }
  };

  const handleDeleteCoupon = async (id: string) => {
    if (!window.confirm('Delete this coupon code?')) return;
    try {
      const res = await api.deleteAdminCoupon(id);
      if (res.success) {
        setAlertMsg({ type: 'success', text: 'Coupon deleted!' });
        loadAllData();
      }
    } catch (err: any) {
      setAlertMsg({ type: 'error', text: err.message });
    }
  };

  // Instructor Save
  const handleSaveInstructor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!instName || !instEmail) return;
    try {
      const res = await api.saveAdminInstructor({
        name: instName,
        email: instEmail,
        phone: instPhone,
        password: instPass || undefined,
        assigned_courses: instAssigned
      });
      if (res.success) {
        setAlertMsg({ type: 'success', text: 'Instructor profile saved!' });
        setIsInstructorModalOpen(false);
        setInstName('');
        setInstEmail('');
        setInstPass('');
        setInstAssigned([]);
        loadAllData();
      }
    } catch (err: any) {
      setAlertMsg({ type: 'error', text: err.message });
    }
  };

  // Staff Admin Save
  const handleSaveStaffAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffName || !staffEmail) return;
    try {
      const res = await api.saveAdminUser({
        name: staffName,
        email: staffEmail,
        phone: staffPhone,
        password: staffPass || 'admin123456',
        permissions: ['dashboard:view', 'courses:manage', 'orders:manage', 'students:view']
      });
      if (res.success) {
        setAlertMsg({ type: 'success', text: 'Admin staff account created!' });
        setIsStaffModalOpen(false);
        setStaffName('');
        setStaffEmail('');
        setStaffPass('');
        setStaffPhone('');
        loadAllData();
      }
    } catch (err: any) {
      setAlertMsg({ type: 'error', text: err.message });
    }
  };

  // CMS Content Save
  const handleSaveCMS = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.saveCmsContent(cmsContent);
      if (res.success) {
        setAlertMsg({ type: 'success', text: 'Website CMS content published successfully!' });
      }
    } catch (err: any) {
      setAlertMsg({ type: 'error', text: err.message });
    }
  };

  // Trigger System Backup
  const handleCreateBackup = async () => {
    try {
      const res = await api.createSystemBackup();
      if (res.success) {
        setAlertMsg({ type: 'success', text: res.message });
        loadAllData();
      }
    } catch (err: any) {
      setAlertMsg({ type: 'error', text: err.message });
    }
  };

  // Export Financial CSV
  const handleExportCSV = () => {
    const headers = ['Order Number', 'Student Name', 'Email', 'Course', 'Amount', 'Method', 'TrxID', 'Status', 'Date'];
    const rows = orders.map(o => [
      o.order_number,
      o.student_name,
      o.student_email,
      `"${o.course_title.replace(/"/g, '""')}"`,
      o.amount,
      o.payment_method,
      o.transaction_id,
      o.status,
      o.created_at ? o.created_at.split('T')[0] : ''
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `elearn_orders_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Filtered Lists
  const pendingOrdersCount = orders.filter(o => o.status === 'Under Review' || o.status === 'Pending').length;

  const filteredOrders = orders.filter(o => {
    if (orderFilter !== 'all' && o.status.toLowerCase() !== orderFilter.toLowerCase()) return false;
    if (orderSearch) {
      const q = orderSearch.toLowerCase();
      const matchOrder = (o.order_number || '').toLowerCase().includes(q);
      const matchName = (o.student_name || '').toLowerCase().includes(q);
      const matchEmail = (o.student_email || '').toLowerCase().includes(q);
      const matchTrx = (o.transaction_id || '').toLowerCase().includes(q);
      const matchCourse = (o.course_title || '').toLowerCase().includes(q);
      if (!matchOrder && !matchName && !matchEmail && !matchTrx && !matchCourse) return false;
    }
    return true;
  });

  const filteredStudents = students.filter(st => {
    if (!studentSearch) return true;
    const q = studentSearch.toLowerCase();
    return (
      (st.name || '').toLowerCase().includes(q) ||
      (st.email || '').toLowerCase().includes(q) ||
      (st.phone || '').toLowerCase().includes(q)
    );
  });

  const filteredCourses = courses.filter(c => {
    if (!courseSearch) return true;
    const q = courseSearch.toLowerCase();
    return (
      (c.title || '').toLowerCase().includes(q) ||
      (c.category || '').toLowerCase().includes(q)
    );
  });

  if (!isAdmin) {
    return null;
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans antialiased text-slate-900">
      {/* Dynamic Left Sidebar */}
      <AdminSidebar
        activeSection={activeSection}
        onSelectSection={(id) => setActiveSection(id)}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        pendingOrdersCount={pendingOrdersCount}
      />

      {/* Top Navbar */}
      <AdminHeader
        onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
        pendingOrdersCount={pendingOrdersCount}
        onQuickAddCourse={() => {
          const newC: Course = {
            id: 'course-' + Date.now(),
            title: 'New Course',
            category: categories[0]?.name || 'Graphic Design',
            regular_price: 4000,
            discount_price: 2000,
            duration: '2 Months',
            lessons_count: 0,
            thumbnail: 'assets/images/elearn-logo.png',
            description: 'Course description.',
            lessons: [],
            resources: []
          };
          setEditingCourse(newC);
          setIsEditingCourse(true);
        }}
        onQuickVerifyOrders={() => setActiveSection('orders')}
        collapsed={sidebarCollapsed}
      />

      {/* Main Content Area */}
      <main
        className={`flex-1 pt-20 pb-12 px-4 sm:px-6 lg:px-8 transition-all duration-300 ${
          sidebarCollapsed ? 'lg:pl-24' : 'lg:pl-68'
        }`}
      >
        <div className="max-w-7xl mx-auto space-y-6">
          
          {/* Notification Feedback Toast */}
          {alertMsg && (
            <div
              className={`p-4 rounded-xl text-xs font-bold flex items-center justify-between shadow-sm animate-fade-in ${
                alertMsg.type === 'success'
                  ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                  : 'bg-red-50 text-red-900 border border-red-200'
              }`}
            >
              <span>{alertMsg.text}</span>
              <button
                onClick={() => setAlertMsg(null)}
                className="text-slate-400 hover:text-slate-700 font-bold ml-4"
              >
                ✕
              </button>
            </div>
          )}

          {/* ======================================================== */}
          {/* VIEW 1: DASHBOARD HOME (OVERVIEW)                        */}
          {/* ======================================================== */}
          {activeSection === 'overview' && (
            <div className="space-y-6">
              {/* Header Title */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-black text-slate-900 tracking-tight">Executive Dashboard</h1>
                  <p className="text-xs text-slate-500 mt-1">Real-time overview of enrollments, student registrations, and financial totals.</p>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" leftIcon={<RefreshCw className="w-3.5 h-3.5" />} onClick={loadAllData}>
                    Refresh
                  </Button>
                  <Button variant="primary" size="sm" leftIcon={<Download className="w-3.5 h-3.5" />} onClick={handleExportCSV}>
                    Export CSV
                  </Button>
                </div>
              </div>

              {/* KPI Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard
                  title="Total Revenue"
                  value={`৳${(analytics?.totalRevenue || 0).toLocaleString()}`}
                  subtitle={`${analytics?.approvedOrdersCount || 0} Verified sales`}
                  icon={<DollarSign className="w-6 h-6" />}
                  iconBg="rgba(214, 40, 40, 0.08)"
                  iconColor="#D62828"
                />
                <StatCard
                  title="Pending Review"
                  value={`৳${(analytics?.pendingRevenue || 0).toLocaleString()}`}
                  subtitle={`${analytics?.pendingOrdersCount || 0} Pending orders`}
                  icon={<CreditCard className="w-6 h-6" />}
                  iconBg="rgba(245, 158, 11, 0.08)"
                  iconColor="#D97706"
                />
                <StatCard
                  title="Total Students"
                  value={students.length.toLocaleString()}
                  subtitle={`${enrollments.length} Course enrollments`}
                  icon={<Users className="w-6 h-6" />}
                  iconBg="rgba(59, 130, 246, 0.08)"
                  iconColor="#2563EB"
                />
                <StatCard
                  title="Published Courses"
                  value={courses.length}
                  subtitle={`${instructors.length} Assigned mentors`}
                  icon={<BookOpen className="w-6 h-6" />}
                  iconBg="rgba(16, 185, 129, 0.08)"
                  iconColor="#10B981"
                />
              </div>

              {/* Middle Section: Recent Orders & Recent Activity */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Recent Orders Feed (8 cols) */}
                <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                  <div className="p-5 border-b border-slate-100 flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-sm text-slate-900">Recent Purchase Orders</h3>
                      <p className="text-xs text-slate-500">Latest bKash/Nagad transactions requiring verification</p>
                    </div>
                    <button
                      onClick={() => setActiveSection('orders')}
                      className="text-xs font-bold text-[#D62828] hover:underline"
                    >
                      View All Orders →
                    </button>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-100 text-slate-500 font-bold uppercase tracking-wider">
                        <tr>
                          <th className="p-3.5">Order</th>
                          <th className="p-3.5">Student</th>
                          <th className="p-3.5">Course</th>
                          <th className="p-3.5">Amount</th>
                          <th className="p-3.5">TrxID</th>
                          <th className="p-3.5">Status</th>
                          <th className="p-3.5 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-800">
                        {orders.slice(0, 5).map((o) => (
                          <tr key={o.id} className="hover:bg-slate-50">
                            <td className="p-3.5 font-mono font-bold">{o.order_number}</td>
                            <td className="p-3.5">
                              <div className="font-bold">{o.student_name}</div>
                              <div className="text-[11px] text-slate-400">{o.student_email}</div>
                            </td>
                            <td className="p-3.5 max-w-[150px] truncate">{o.course_title}</td>
                            <td className="p-3.5 font-bold text-[#D62828]">৳{o.amount}</td>
                            <td className="p-3.5 font-mono font-semibold text-slate-600">{o.transaction_id || '—'}</td>
                            <td className="p-3.5">
                              <StatusBadge status={o.status} size="sm" />
                            </td>
                            <td className="p-3.5 text-right">
                              {o.status !== 'Approved' ? (
                                <button
                                  onClick={() => handleApproveOrder(o)}
                                  className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-bold text-[10px] transition"
                                >
                                  Approve
                                </button>
                              ) : (
                                <span className="text-emerald-600 text-[11px] font-bold">✓ Active</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Popular Courses & Quick Gateway Share (4 cols) */}
                <div className="lg:col-span-4 space-y-6">
                  {/* Gateway stats */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
                    <h3 className="font-bold text-sm text-slate-900">Payment Gateway Distribution</h3>
                    <div className="space-y-2.5 text-xs">
                      <div className="p-3 bg-pink-50 rounded-xl border border-pink-100 flex items-center justify-between">
                        <span className="font-bold text-pink-900">bKash Manual</span>
                        <span className="font-extrabold text-pink-950">৳{analytics?.methodSales.bKash || 0}</span>
                      </div>
                      <div className="p-3 bg-amber-50 rounded-xl border border-amber-100 flex items-center justify-between">
                        <span className="font-bold text-amber-900">Nagad Manual</span>
                        <span className="font-extrabold text-amber-950">৳{analytics?.methodSales.Nagad || 0}</span>
                      </div>
                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
                        <span className="font-bold text-slate-700">Other / Manual Grant</span>
                        <span className="font-extrabold text-slate-900">৳{analytics?.methodSales.Other || 0}</span>
                      </div>
                    </div>
                  </div>

                  {/* System Audit logs */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
                    <h3 className="font-bold text-sm text-slate-900">Latest Platform Activity</h3>
                    <div className="max-h-52 overflow-y-auto divide-y divide-slate-100 space-y-2 pr-1 text-xs">
                      {logs.slice(0, 6).map((lg) => (
                        <div key={lg.id} className="pt-2 flex flex-col gap-0.5">
                          <span className="font-medium text-slate-800">{lg.message}</span>
                          <span className="text-[10px] text-slate-400">
                            {lg.timestamp ? new Date(lg.timestamp).toLocaleTimeString() : '—'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* VIEW 2: ORDERS & PAYMENT VERIFICATION                    */}
          {/* ======================================================== */}
          {activeSection === 'orders' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-black text-slate-900 tracking-tight">Orders & Payments</h1>
                  <p className="text-xs text-slate-500 mt-1">Review student bKash/Nagad transactions and activate classroom permissions.</p>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" leftIcon={<Download className="w-3.5 h-3.5" />} onClick={handleExportCSV}>
                    Export CSV
                  </Button>
                </div>
              </div>

              {/* Filter and Search Bar */}
              <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                  {['all', 'under review', 'pending', 'approved', 'rejected'].map(st => (
                    <button
                      key={st}
                      onClick={() => setOrderFilter(st)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition whitespace-nowrap ${
                        orderFilter === st
                          ? 'bg-slate-900 text-white shadow-sm'
                          : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
                <SearchInput
                  value={orderSearch}
                  onChange={setOrderSearch}
                  placeholder="Search by TrxID, order #, student, course..."
                  className="w-full sm:w-72"
                />
              </div>

              {/* Orders Table */}
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider">
                      <tr>
                        <th className="p-3.5">Order Number</th>
                        <th className="p-3.5">Student</th>
                        <th className="p-3.5">Course</th>
                        <th className="p-3.5">Amount</th>
                        <th className="p-3.5">Method</th>
                        <th className="p-3.5">Sender Phone</th>
                        <th className="p-3.5">Transaction ID</th>
                        <th className="p-3.5">Status</th>
                        <th className="p-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-800">
                      {filteredOrders.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="p-8 text-center text-slate-400 font-semibold">
                            No orders found matching the filter criteria.
                          </td>
                        </tr>
                      ) : (
                        filteredOrders.map((ord) => (
                          <tr key={ord.id} className="hover:bg-slate-50">
                            <td className="p-3.5 font-mono font-bold text-slate-900">{ord.order_number}</td>
                            <td className="p-3.5">
                              <div className="font-bold text-slate-900">{ord.student_name}</div>
                              <div className="text-[11px] text-slate-500">{ord.student_email}</div>
                            </td>
                            <td className="p-3.5 max-w-[200px] truncate" title={ord.course_title}>{ord.course_title}</td>
                            <td className="p-3.5 font-bold text-[#D62828]">৳{ord.amount}</td>
                            <td className="p-3.5 font-medium">{ord.payment_method || '—'}</td>
                            <td className="p-3.5 font-mono">{ord.sender_phone || '—'}</td>
                            <td className="p-3.5 font-mono font-bold text-slate-700 bg-slate-50 px-2 py-1 rounded w-fit">
                              {ord.transaction_id || '—'}
                            </td>
                            <td className="p-3.5">
                              <StatusBadge status={ord.status} size="sm" />
                            </td>
                            <td className="p-3.5 text-right">
                              {ord.status !== 'Approved' ? (
                                <div className="flex items-center justify-end gap-1.5">
                                  <button
                                    onClick={() => handleApproveOrder(ord)}
                                    className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[11px] font-bold flex items-center gap-1 transition"
                                    title="Approve transaction and unlock classroom"
                                  >
                                    <CheckCircle className="w-3 h-3" /> Approve
                                  </button>
                                  {ord.status !== 'Rejected' && (
                                    <button
                                      onClick={() => {
                                        setRejectingOrder(ord);
                                        setRejectionReason('Invalid bKash/Nagad Transaction ID');
                                      }}
                                      className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-[11px] font-bold flex items-center gap-1 transition"
                                      title="Reject order with reason"
                                    >
                                      <XCircle className="w-3 h-3" /> Reject
                                    </button>
                                  )}
                                </div>
                              ) : (
                                <span className="text-[11px] text-emerald-600 font-bold flex items-center justify-end gap-1">
                                  <CheckCircle className="w-3.5 h-3.5" /> Activated
                                </span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* VIEW 3: COURSE CATALOG & CURRICULUM CMS                  */}
          {/* ======================================================== */}
          {activeSection === 'courses' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-black text-slate-900 tracking-tight">Course Management</h1>
                  <p className="text-xs text-slate-500 mt-1">Configure syllabus, video lessons, downloadable files, pricing, and SEO.</p>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<Plus className="w-3.5 h-3.5" />}
                  onClick={() => {
                    const newC: Course = {
                      id: 'course-' + Date.now(),
                      title: 'New Masterclass Course',
                      category: categories[0]?.name || 'Graphic Design',
                      regular_price: 5000,
                      discount_price: 2500,
                      duration: '2.5 Months',
                      lessons_count: 0,
                      thumbnail: 'assets/images/elearn-logo.png',
                      description: 'Comprehensive hands-on training.',
                      lessons: [],
                      resources: []
                    };
                    setEditingCourse(newC);
                    setIsEditingCourse(true);
                  }}
                >
                  Create New Course
                </Button>
              </div>

              {/* Course Search */}
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                <SearchInput
                  value={courseSearch}
                  onChange={setCourseSearch}
                  placeholder="Filter courses by title or category..."
                  className="w-full sm:w-80"
                />
              </div>

              {/* Course Grid / List */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredCourses.map((c) => (
                  <div key={c.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col justify-between hover:border-slate-300 transition">
                    <div>
                      <div className="aspect-video bg-slate-100 relative overflow-hidden">
                        <img
                          src={c.thumbnail || '/assets/images/elearn-logo.png'}
                          alt={c.title}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-3 left-3 bg-black/80 text-white text-[10px] font-bold px-2 py-0.5 rounded uppercase">
                          {c.category}
                        </span>
                        {c.approval_status && (
                          <span className={`absolute top-3 right-3 text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                            c.approval_status === 'approved' ? 'bg-emerald-600 text-white' :
                            c.approval_status === 'rejected' ? 'bg-rose-600 text-white' :
                            'bg-amber-500 text-white'
                          }`}>
                            {c.approval_status}
                          </span>
                        )}
                      </div>
                      <div className="p-5 space-y-2">
                        <h3 className="font-bold text-slate-900 text-sm leading-snug">{c.title}</h3>
                        <p className="text-xs text-slate-500 line-clamp-2">{c.description}</p>
                        <div className="pt-2 flex items-center justify-between text-xs font-semibold">
                          <span className="text-[#D62828] font-bold">৳{c.discount_price}</span>
                          <span className="text-slate-500">{(c.lessons || []).length} Lessons</span>
                        </div>
                      </div>
                    </div>

                    <div className="p-5 pt-3 border-t border-slate-100 mt-4 space-y-2">
                      {c.approval_status === 'pending' && (
                        <div className="flex items-center gap-2">
                          <Button
                            variant="primary"
                            size="sm"
                            leftIcon={<CheckCircle className="w-3.5 h-3.5" />}
                            className="flex-1 bg-emerald-600 hover:bg-emerald-700"
                            onClick={async () => {
                              try {
                                const res = await api.approveOrRejectCourse(c.id, 'approve');
                                if (res.success) {
                                  setAlertMsg({ type: 'success', text: `Course "${c.title}" approved & published!` });
                                  loadAllData();
                                }
                              } catch (err: any) {
                                setAlertMsg({ type: 'error', text: err.message });
                              }
                            }}
                          >
                            Approve
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            leftIcon={<XCircle className="w-3.5 h-3.5" />}
                            className="flex-1"
                            onClick={async () => {
                              const reason = window.prompt('Rejection reason (optional):') || '';
                              try {
                                const res = await api.approveOrRejectCourse(c.id, 'reject', reason);
                                if (res.success) {
                                  setAlertMsg({ type: 'success', text: `Course "${c.title}" rejected.` });
                                  loadAllData();
                                }
                              } catch (err: any) {
                                setAlertMsg({ type: 'error', text: err.message });
                              }
                            }}
                          >
                            Reject
                          </Button>
                        </div>
                      )}
                      <div className="flex items-center justify-between gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          leftIcon={<Edit2 className="w-3.5 h-3.5" />}
                          className="flex-1"
                          onClick={() => {
                            setEditingCourse({ ...c });
                            setIsEditingCourse(true);
                          }}
                        >
                          Edit Lessons
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => handleDeleteCourse(c.id)}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* VIEW 4: STUDENT DIRECTORY & STUDENT 360                  */}
          {/* ======================================================== */}
          {activeSection === 'students' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-black text-slate-900 tracking-tight">Student Directory & 360</h1>
                  <p className="text-xs text-slate-500 mt-1">Monitor individual student course progress, lesson completion timestamps, and status.</p>
                </div>
                <SearchInput
                  value={studentSearch}
                  onChange={setStudentSearch}
                  placeholder="Search students by name, email, phone..."
                  className="w-full sm:w-80"
                />
              </div>

              {/* Students Table */}
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider">
                      <tr>
                        <th className="p-3.5">Student</th>
                        <th className="p-3.5">Email</th>
                        <th className="p-3.5">Phone</th>
                        <th className="p-3.5">Role</th>
                        <th className="p-3.5">Status</th>
                        <th className="p-3.5">Enrolled Courses</th>
                        <th className="p-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-800">
                      {filteredStudents.map((st) => (
                        <tr key={st.id} className="hover:bg-slate-50">
                          <td className="p-3.5 font-bold text-slate-900">{st.name}</td>
                          <td className="p-3.5 font-mono text-slate-600">{st.email}</td>
                          <td className="p-3.5 font-mono">{st.phone || '—'}</td>
                          <td className="p-3.5">
                            <span className="px-2 py-0.5 rounded font-bold uppercase text-[10px] bg-slate-100 text-slate-700">
                              {st.role}
                            </span>
                          </td>
                          <td className="p-3.5">
                            <StatusBadge status={st.status === 'suspended' ? 'Suspended' : 'Active'} size="sm" />
                          </td>
                          <td className="p-3.5 font-bold">{(st.enrolled_courses || []).length} Courses</td>
                          <td className="p-3.5 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => handleOpenStudentDetail(st.id)}
                                className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded font-bold text-[11px] transition"
                              >
                                View 360
                              </button>
                              <button
                                onClick={() => handleToggleStudentStatus(st.id, st.status)}
                                className={`px-2 py-1 rounded font-bold text-[10px] ${
                                  st.status === 'suspended'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-red-100 text-red-800'
                                }`}
                              >
                                {st.status === 'suspended' ? 'Activate' : 'Suspend'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* VIEW 5: INSTRUCTORS MANAGEMENT                           */}
          {/* ======================================================== */}
          {activeSection === 'instructors' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-black text-slate-900 tracking-tight">Instructors & Mentors</h1>
                  <p className="text-xs text-slate-500 mt-1">Assign courses to teachers and track their performance.</p>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<Plus className="w-3.5 h-3.5" />}
                  onClick={() => {
                    setInstName('');
                    setInstEmail('');
                    setInstPass('');
                    setInstAssigned([]);
                    setIsInstructorModalOpen(true);
                  }}
                >
                  Add Instructor
                </Button>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider">
                    <tr>
                      <th className="p-3.5">Instructor</th>
                      <th className="p-3.5">Email</th>
                      <th className="p-3.5">Phone</th>
                      <th className="p-3.5">Assigned Courses</th>
                      <th className="p-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-800">
                    {instructors.map((inst) => (
                      <tr key={inst.id} className="hover:bg-slate-50">
                        <td className="p-3.5 font-bold flex items-center gap-2">
                          <img src={inst.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80'} className="w-6 h-6 rounded-full" alt="" />
                          <span>{inst.name}</span>
                        </td>
                        <td className="p-3.5 font-mono">{inst.email}</td>
                        <td className="p-3.5 font-mono">{inst.phone || '—'}</td>
                        <td className="p-3.5">
                          <div className="flex flex-wrap gap-1">
                            {(inst.assigned_courses || []).map(cId => (
                              <span key={cId} className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[10px] font-semibold">
                                {cId.replace('course-', '')}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="p-3.5 text-right">
                          <button
                            onClick={() => {
                              setInstName(inst.name);
                              setInstEmail(inst.email);
                              setInstPhone(inst.phone || '');
                              setInstPass('');
                              setInstAssigned(inst.assigned_courses || []);
                              setIsInstructorModalOpen(true);
                            }}
                            className="text-[#D62828] font-bold hover:underline"
                          >
                            Edit
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* VIEW 6: CATEGORIES CMS                                   */}
          {/* ======================================================== */}
          {activeSection === 'categories' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-black text-slate-900 tracking-tight">Categories CMS</h1>
                  <p className="text-xs text-slate-500 mt-1">Organize courses into high-converting subject catalogs.</p>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<Plus className="w-3.5 h-3.5" />}
                  onClick={() => {
                    setCatId(undefined);
                    setCatName('');
                    setCatDesc('');
                    setCatImage('');
                    setCatVisible(true);
                    setCatOrder(categories.length + 1);
                    setIsCategoryModalOpen(true);
                  }}
                >
                  Add Category
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {categories
                  .slice()
                  .sort((a, b) => (a.order || 0) - (b.order || 0))
                  .map((cat) => (
                  <div key={cat.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col justify-between">
                    {cat.image_url && (
                      <div className="aspect-[16/9] bg-slate-100 relative overflow-hidden">
                        <img src={cat.image_url} alt={cat.name} className="w-full h-full object-cover" />
                        <span className={`absolute top-2 right-2 text-[10px] font-bold px-2 py-0.5 rounded uppercase ${cat.is_visible !== false ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-white'}`}>
                          {cat.is_visible !== false ? 'Visible' : 'Hidden'}
                        </span>
                      </div>
                    )}
                    <div className="p-5 flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <h4 className="font-bold text-slate-900 text-sm">
                          {cat.order ? `#${cat.order} ` : ''}{cat.name}
                        </h4>
                        <p className="text-xs text-slate-500">{cat.description || 'No description provided'}</p>
                        <span className="text-[11px] font-bold text-[#D62828] block pt-1">
                          {cat.course_count || 0} Courses linked
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setCatId(cat.id);
                            setCatName(cat.name);
                            setCatDesc(cat.description || '');
                            setCatImage(cat.image_url || '');
                            setCatVisible(cat.is_visible !== false);
                            setCatOrder(cat.order ?? 1);
                            setIsCategoryModalOpen(true);
                          }}
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </Button>
                        <Button variant="danger" size="sm" onClick={() => handleDeleteCategory(cat.id)}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* VIEW 7: COUPONS & DISCOUNTS                              */}
          {/* ======================================================== */}
          {activeSection === 'coupons' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-black text-slate-900 tracking-tight">Coupons & Discounts</h1>
                  <p className="text-xs text-slate-500 mt-1">Create promotional discount codes for marketing campaigns.</p>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<Plus className="w-3.5 h-3.5" />}
                  onClick={() => {
                    setCpnCode('');
                    setCpnValue(10);
                    setCpnMaxUses(100);
                    setIsCouponModalOpen(true);
                  }}
                >
                  Create Coupon
                </Button>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider">
                    <tr>
                      <th className="p-3.5">Coupon Code</th>
                      <th className="p-3.5">Discount Type</th>
                      <th className="p-3.5">Value</th>
                      <th className="p-3.5">Usage Count</th>
                      <th className="p-3.5">Max Uses</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-800">
                    {coupons.map((cpn) => (
                      <tr key={cpn.id} className="hover:bg-slate-50">
                        <td className="p-3.5 font-mono font-bold text-slate-900">{cpn.code}</td>
                        <td className="p-3.5 capitalize font-semibold">{cpn.discount_type}</td>
                        <td className="p-3.5 font-bold text-[#D62828]">
                          {cpn.discount_type === 'percent' ? `${cpn.value}% OFF` : `৳${cpn.value} OFF`}
                        </td>
                        <td className="p-3.5 font-semibold">{cpn.usage_count || 0}</td>
                        <td className="p-3.5 font-semibold">{cpn.max_uses || 'Unlimited'}</td>
                        <td className="p-3.5">
                          <StatusBadge status={cpn.active ? 'Active' : 'Expired'} size="sm" />
                        </td>
                        <td className="p-3.5 text-right">
                          <Button variant="danger" size="sm" onClick={() => handleDeleteCoupon(cpn.id)}>
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* VIEW 7B: REVIEWS MODERATION                              */}
          {/* ======================================================== */}
          {activeSection === 'reviews' && (
            <div className="space-y-4">
              <div>
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">Reviews Moderation</h1>
                <p className="text-xs text-slate-500 mt-1">Approve, hide, or delete student reviews before they appear on the public website.</p>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider">
                    <tr>
                      <th className="p-3.5">Student</th>
                      <th className="p-3.5">Course</th>
                      <th className="p-3.5">Rating</th>
                      <th className="p-3.5">Comment</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-800">
                    {reviews.length === 0 ? (
                      <tr><td colSpan={6} className="p-6 text-center text-slate-400">No reviews found.</td></tr>
                    ) : reviews.map((rev) => (
                      <tr key={rev.id} className="hover:bg-slate-50">
                        <td className="p-3.5 font-bold text-slate-900">{rev.name}</td>
                        <td className="p-3.5 text-slate-600">{rev.course_title || rev.course_id || 'General'}</td>
                        <td className="p-3.5 font-bold text-amber-600">{rev.rating} ★</td>
                        <td className="p-3.5 max-w-xs truncate text-slate-600" title={rev.comment}>{rev.comment}</td>
                        <td className="p-3.5">
                          <StatusBadge status={rev.is_approved !== false ? 'Approved' : 'Pending'} size="sm" />
                        </td>
                        <td className="p-3.5 text-right space-x-1.5 whitespace-nowrap">
                          {rev.is_approved === false ? (
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={async () => {
                                try {
                                  const res = await api.moderateReview(rev.id, true);
                                  if (res.success) {
                                    setAlertMsg({ type: 'success', text: 'Review approved!' });
                                    loadAllData();
                                  }
                                } catch (err: any) {
                                  setAlertMsg({ type: 'error', text: err.message });
                                }
                              }}
                            >
                              Approve
                            </Button>
                          ) : (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={async () => {
                                try {
                                  const res = await api.moderateReview(rev.id, false);
                                  if (res.success) {
                                    setAlertMsg({ type: 'success', text: 'Review hidden from public site.' });
                                    loadAllData();
                                  }
                                } catch (err: any) {
                                  setAlertMsg({ type: 'error', text: err.message });
                                }
                              }}
                            >
                              Hide
                            </Button>
                          )}
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={async () => {
                              if (!window.confirm('Delete this review permanently?')) return;
                              try {
                                const res = await api.deleteAdminReview(rev.id);
                                if (res.success) {
                                  setAlertMsg({ type: 'success', text: 'Review deleted.' });
                                  loadAllData();
                                }
                              } catch (err: any) {
                                setAlertMsg({ type: 'error', text: err.message });
                              }
                            }}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* VIEW 7C: MEMBERSHIPS & SUBSCRIPTION ORDERS               */}
          {/* ======================================================== */}
          {activeSection === 'memberships' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-black text-slate-900 tracking-tight">Memberships & Subscriptions</h1>
                  <p className="text-xs text-slate-500 mt-1">Manage membership tiers and approve student subscription payments.</p>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<Plus className="w-3.5 h-3.5" />}
                  onClick={() => setEditingPlan({ name: '', description: '', monthly_price: 999, yearly_price: 9990, duration_days: 30, benefits: [], course_access: 'all_courses', is_popular: false, is_active: true, order: membershipPlans.length + 1 })}
                >
                  Add Membership Plan
                </Button>
              </div>

              {/* Membership Plans Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {membershipPlans.map((plan) => (
                  <div key={plan.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-bold text-slate-900 text-sm">{plan.name}</h3>
                        <p className="text-xs text-slate-500 mt-0.5">{plan.description}</p>
                      </div>
                      {plan.is_popular && <span className="text-[10px] font-bold bg-[#D62828] text-white px-2 py-0.5 rounded uppercase">Popular</span>}
                    </div>
                    <div className="text-xs space-y-1 text-slate-700">
                      <p>Monthly: <span className="font-bold">৳{plan.monthly_price}</span> · Yearly: <span className="font-bold">৳{plan.yearly_price}</span></p>
                      <p className="text-slate-500">Access: <span className="font-semibold">{plan.course_access}</span></p>
                    </div>
                    <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                      <Button variant="outline" size="sm" className="flex-1" onClick={() => setEditingPlan({ ...plan })}>
                        Edit Plan
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={async () => {
                          if (!window.confirm('Delete this membership plan?')) return;
                          try {
                            const res = await api.deleteAdminMembership(plan.id);
                            if (res.success) {
                              setAlertMsg({ type: 'success', text: 'Membership plan deleted.' });
                              loadAllData();
                            }
                          } catch (err: any) {
                            setAlertMsg({ type: 'error', text: err.message });
                          }
                        }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Plan Editor inline panel */}
              {editingPlan && (
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-slate-900">{editingPlan.id ? 'Edit Membership Plan' : 'New Membership Plan'}</h3>
                    <button onClick={() => setEditingPlan(null)} className="text-xs text-slate-500 hover:text-slate-900">Cancel</button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input label="Plan Name" value={editingPlan.name || ''} onChange={(e) => setEditingPlan({ ...editingPlan, name: e.target.value })} />
                    <Input label="Description" value={editingPlan.description || ''} onChange={(e) => setEditingPlan({ ...editingPlan, description: e.target.value })} />
                    <Input label="Monthly Price (৳)" type="number" value={String(editingPlan.monthly_price ?? 0)} onChange={(e) => setEditingPlan({ ...editingPlan, monthly_price: Number(e.target.value) })} />
                    <Input label="Yearly Price (৳)" type="number" value={String(editingPlan.yearly_price ?? 0)} onChange={(e) => setEditingPlan({ ...editingPlan, yearly_price: Number(e.target.value) })} />
                    <Input label="Duration (Days, e.g. 30, 180, 365)" type="number" value={String(editingPlan.duration_days ?? 30)} onChange={(e) => setEditingPlan({ ...editingPlan, duration_days: Number(e.target.value) })} />
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Course Access Scope</label>
                      <select
                        value={editingPlan.course_access || 'all_courses'}
                        onChange={(e) => setEditingPlan({ ...editingPlan, course_access: e.target.value as any })}
                        className="w-full text-xs p-2.5 rounded-lg border border-slate-300"
                      >
                        <option value="all_courses">All Published Courses</option>
                        <option value="selected_courses">Selected Courses Only</option>
                        <option value="preview_only">Free Preview Only</option>
                      </select>
                    </div>
                  </div>
                  {editingPlan.course_access === 'selected_courses' && (
                    <div className="space-y-2 pt-2 border-t border-slate-100">
                      <label className="block text-xs font-bold text-slate-800">Select Included Courses for This Plan</label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto">
                        {courses.map((course) => {
                          const checked = (editingPlan.allowed_course_ids || []).includes(course.id);
                          return (
                            <label key={course.id} className="flex items-center gap-2 p-2 rounded-lg border border-slate-200 bg-slate-50 text-xs cursor-pointer">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => {
                                  const curr = editingPlan.allowed_course_ids || [];
                                  const next = e.target.checked ? [...curr, course.id] : curr.filter(id => id !== course.id);
                                  setEditingPlan({ ...editingPlan, allowed_course_ids: next });
                                }}
                              />
                              <span className="font-semibold text-slate-800 truncate">{course.title}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Benefits (one per line)</label>
                    <textarea
                      value={(editingPlan.benefits || []).join('\n')}
                      onChange={(e) => setEditingPlan({ ...editingPlan, benefits: e.target.value.split('\n').filter(Boolean) })}
                      className="w-full text-xs p-3 rounded-xl border border-slate-300 h-24"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" size="sm" onClick={() => setEditingPlan(null)}>Cancel</Button>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={async () => {
                        try {
                          const res = await api.saveAdminMembership(editingPlan);
                          if (res.success) {
                            setAlertMsg({ type: 'success', text: 'Membership plan saved!' });
                            setEditingPlan(null);
                            loadAllData();
                          }
                        } catch (err: any) {
                          setAlertMsg({ type: 'error', text: err.message });
                        }
                      }}
                    >
                      Save Plan
                    </Button>
                  </div>
                </div>
              )}

              {/* Membership Orders Table */}
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                <div className="p-4 border-b border-slate-200 font-bold text-sm text-slate-900">Membership Subscription Orders</div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider">
                    <tr>
                      <th className="p-3.5">Student</th>
                      <th className="p-3.5">Plan</th>
                      <th className="p-3.5">Amount</th>
                      <th className="p-3.5">Method / TrxID</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-800">
                    {membershipOrders.length === 0 ? (
                      <tr><td colSpan={6} className="p-6 text-center text-slate-400">No membership orders yet.</td></tr>
                    ) : membershipOrders.map((mo) => (
                      <tr key={mo.id} className="hover:bg-slate-50">
                        <td className="p-3.5">
                          <div className="font-bold text-slate-900">{mo.student_name}</div>
                          <div className="text-slate-500 font-mono text-[11px]">{mo.student_email}</div>
                        </td>
                        <td className="p-3.5 font-semibold">{mo.plan_name} ({mo.billing_cycle})</td>
                        <td className="p-3.5 font-bold text-[#D62828]">৳{mo.amount}</td>
                        <td className="p-3.5 font-mono text-[11px]">{mo.payment_method} · {mo.transaction_id}</td>
                        <td className="p-3.5"><StatusBadge status={mo.status} size="sm" /></td>
                        <td className="p-3.5 text-right space-x-1.5 whitespace-nowrap">
                          {mo.status !== 'Approved' && (
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={async () => {
                                try {
                                  const res = await api.approveMembershipOrder(mo.id);
                                  if (res.success) {
                                    setAlertMsg({ type: 'success', text: 'Membership approved!' });
                                    loadAllData();
                                  }
                                } catch (err: any) {
                                  setAlertMsg({ type: 'error', text: err.message });
                                }
                              }}
                            >
                              Approve
                            </Button>
                          )}
                          {mo.status !== 'Rejected' && (
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={async () => {
                                const reason = window.prompt('Rejection reason:') || '';
                                try {
                                  const res = await api.rejectMembershipOrder(mo.id, reason);
                                  if (res.success) {
                                    setAlertMsg({ type: 'success', text: 'Membership order rejected.' });
                                    loadAllData();
                                  }
                                } catch (err: any) {
                                  setAlertMsg({ type: 'error', text: err.message });
                                }
                              }}
                            >
                              Reject
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* VIEW 8: WEBSITE CMS (HOME, ABOUT, FAQ, POLICIES)         */}
          {/* ======================================================== */}
          {(activeSection === 'cms_home' || activeSection === 'cms_pages' || activeSection === 'cms_faq' || activeSection === 'cms_seo') && (
            <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">Website Content Management (CMS)</h2>
                  <p className="text-xs text-slate-500">Edit public text, headlines, FAQs and policy pages without changing code.</p>
                </div>
                <Button variant="primary" size="sm" onClick={handleSaveCMS}>
                  Publish Changes
                </Button>
              </div>

              <form onSubmit={handleSaveCMS} className="space-y-6">
                {/* Hero section */}
                {activeSection === 'cms_home' && (
                  <div className="space-y-8">
                    <div className="space-y-4">
                      <h3 className="text-sm font-bold uppercase tracking-wider text-[#D62828]">Homepage Hero Text</h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Input
                          label="Hero Title Line 1"
                          value={cmsContent.hero?.title_line_1 || ''}
                          onChange={(e) => setCmsContent({ ...cmsContent, hero: { ...cmsContent.hero, title_line_1: e.target.value } })}
                        />
                        <Input
                          label="Hero Title Line 2 (Highlighted)"
                          value={cmsContent.hero?.title_line_2 || ''}
                          onChange={(e) => setCmsContent({ ...cmsContent, hero: { ...cmsContent.hero, title_line_2: e.target.value } })}
                        />
                        <Input
                          label="Hero Title Line 3"
                          value={cmsContent.hero?.title_line_3 || ''}
                          onChange={(e) => setCmsContent({ ...cmsContent, hero: { ...cmsContent.hero, title_line_3: e.target.value } })}
                        />
                        <Input
                          label="Badge Text"
                          value={cmsContent.hero?.badge_text || ''}
                          onChange={(e) => setCmsContent({ ...cmsContent, hero: { ...cmsContent.hero, badge_text: e.target.value } })}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Hero Sub-headline / Description</label>
                        <textarea
                          value={cmsContent.hero?.description || ''}
                          onChange={(e) => setCmsContent({ ...cmsContent, hero: { ...cmsContent.hero, description: e.target.value } })}
                          className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:outline-none focus:border-[#D62828] h-24"
                        />
                      </div>
                    </div>

                    {/* Hero Slider Banners CRUD */}
                    <div className="space-y-3 pt-4 border-t border-slate-100">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold uppercase tracking-wider text-[#D62828]">Hero Slider Banners</h3>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            const next: HeroBanner = {
                              id: 'ban-' + Date.now(),
                              title: 'New Banner Slide',
                              subtitle: 'Professional technical training',
                              primary_cta_text: 'Explore Courses',
                              primary_cta_url: '/courses',
                              image_url: '/assets/images/elearn-logo.png',
                              order: (cmsContent.banners || []).length + 1,
                              is_active: true,
                            };
                            setCmsContent({ ...cmsContent, banners: [...(cmsContent.banners || []), next] });
                          }}
                        >
                          + Add Banner
                        </Button>
                      </div>
                      <div className="space-y-3">
                        {(cmsContent.banners || []).map((ban, bIdx) => (
                          <div key={ban.id || bIdx} className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-slate-700">Banner #{bIdx + 1}</span>
                              <div className="flex items-center gap-3">
                                <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                                  <input
                                    type="checkbox"
                                    checked={ban.is_active !== false}
                                    onChange={(e) => {
                                      const updated = [...(cmsContent.banners || [])];
                                      updated[bIdx] = { ...ban, is_active: e.target.checked };
                                      setCmsContent({ ...cmsContent, banners: updated });
                                    }}
                                  />
                                  Active
                                </label>
                                <button
                                  type="button"
                                  className="text-xs text-rose-600 hover:underline"
                                  onClick={() => {
                                    const updated = (cmsContent.banners || []).filter((_, i) => i !== bIdx);
                                    setCmsContent({ ...cmsContent, banners: updated });
                                  }}
                                >
                                  Delete
                                </button>
                              </div>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <Input
                                label="Title"
                                value={ban.title}
                                onChange={(e) => {
                                  const updated = [...(cmsContent.banners || [])];
                                  updated[bIdx] = { ...ban, title: e.target.value };
                                  setCmsContent({ ...cmsContent, banners: updated });
                                }}
                              />
                              <Input
                                label="Image URL"
                                value={ban.image_url}
                                onChange={(e) => {
                                  const updated = [...(cmsContent.banners || [])];
                                  updated[bIdx] = { ...ban, image_url: e.target.value };
                                  setCmsContent({ ...cmsContent, banners: updated });
                                }}
                              />
                              <Input
                                label="CTA Text"
                                value={ban.primary_cta_text}
                                onChange={(e) => {
                                  const updated = [...(cmsContent.banners || [])];
                                  updated[bIdx] = { ...ban, primary_cta_text: e.target.value };
                                  setCmsContent({ ...cmsContent, banners: updated });
                                }}
                              />
                              <Input
                                label="CTA URL"
                                value={ban.primary_cta_url}
                                onChange={(e) => {
                                  const updated = [...(cmsContent.banners || [])];
                                  updated[bIdx] = { ...ban, primary_cta_url: e.target.value };
                                  setCmsContent({ ...cmsContent, banners: updated });
                                }}
                              />
                            </div>
                            <Input
                              label="Subtitle"
                              value={ban.subtitle}
                              onChange={(e) => {
                                const updated = [...(cmsContent.banners || [])];
                                updated[bIdx] = { ...ban, subtitle: e.target.value };
                                setCmsContent({ ...cmsContent, banners: updated });
                              }}
                            />
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Platform Highlights CRUD */}
                    <div className="space-y-3 pt-4 border-t border-slate-100">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold uppercase tracking-wider text-[#D62828]">Platform Highlights</h3>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            const next: PlatformHighlight = {
                              id: 'hl-' + Date.now(),
                              title: 'New Highlight',
                              description: 'Why students choose E_Learn',
                              icon: 'Award',
                              order: (cmsContent.highlights || []).length + 1,
                              is_active: true,
                            };
                            setCmsContent({ ...cmsContent, highlights: [...(cmsContent.highlights || []), next] });
                          }}
                        >
                          + Add Highlight
                        </Button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {(cmsContent.highlights || []).map((hl, hIdx) => (
                          <div key={hl.id || hIdx} className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-slate-700">Highlight #{hIdx + 1}</span>
                              <button
                                type="button"
                                className="text-xs text-rose-600 hover:underline"
                                onClick={() => setCmsContent({ ...cmsContent, highlights: (cmsContent.highlights || []).filter((_, i) => i !== hIdx) })}
                              >
                                Delete
                              </button>
                            </div>
                            <Input
                              label="Title"
                              value={hl.title}
                              onChange={(e) => {
                                const updated = [...(cmsContent.highlights || [])];
                                updated[hIdx] = { ...hl, title: e.target.value };
                                setCmsContent({ ...cmsContent, highlights: updated });
                              }}
                            />
                            <Input
                              label="Description"
                              value={hl.description}
                              onChange={(e) => {
                                const updated = [...(cmsContent.highlights || [])];
                                updated[hIdx] = { ...hl, description: e.target.value };
                                setCmsContent({ ...cmsContent, highlights: updated });
                              }}
                            />
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Featured Courses Picker */}
                    <div className="space-y-3 pt-4 border-t border-slate-100">
                      <h3 className="text-sm font-bold uppercase tracking-wider text-[#D62828]">Featured Courses on Homepage</h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {courses.map((course) => {
                          const checked = (cmsContent.featured_course_ids || []).includes(course.id);
                          return (
                            <label key={course.id} className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs cursor-pointer hover:border-slate-300">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => {
                                  const curr = cmsContent.featured_course_ids || [];
                                  const next = e.target.checked ? [...curr, course.id] : curr.filter(id => id !== course.id);
                                  setCmsContent({ ...cmsContent, featured_course_ids: next });
                                }}
                              />
                              <span className="font-semibold text-slate-800 truncate">{course.title}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* FAQ section */}
                {activeSection === 'cms_faq' && (
                  <div className="space-y-4">
                    <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider text-[#D62828]">Frequently Asked Questions</h3>
                    <div className="space-y-3">
                      {(cmsContent.faq || []).map((faqItem, fIdx) => (
                        <div key={fIdx} className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                          <Input
                            label={`Question #${fIdx + 1}`}
                            value={faqItem.q}
                            onChange={(e) => {
                              const updated = [...(cmsContent.faq || [])];
                              updated[fIdx].q = e.target.value;
                              setCmsContent({ ...cmsContent, faq: updated });
                            }}
                          />
                          <Input
                            label="Answer"
                            value={faqItem.a}
                            onChange={(e) => {
                              const updated = [...(cmsContent.faq || [])];
                              updated[fIdx].a = e.target.value;
                              setCmsContent({ ...cmsContent, faq: updated });
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* SEO and Branding */}
                {activeSection === 'cms_seo' && (
                  <div className="space-y-6">
                    <div className="space-y-4">
                      <h3 className="text-sm font-bold uppercase tracking-wider text-[#D62828]">Branding & Social Links</h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Input
                          label="Website Name"
                          value={cmsContent.branding?.site_name || ''}
                          onChange={(e) => setCmsContent({ ...cmsContent, branding: { ...cmsContent.branding, site_name: e.target.value } })}
                        />
                        <Input
                          label="Support Email"
                          value={cmsContent.branding?.support_email || ''}
                          onChange={(e) => setCmsContent({ ...cmsContent, branding: { ...cmsContent.branding, support_email: e.target.value } })}
                        />
                        <Input
                          label="Facebook URL"
                          value={cmsContent.branding?.facebook_url || ''}
                          onChange={(e) => setCmsContent({ ...cmsContent, branding: { ...cmsContent.branding, facebook_url: e.target.value } })}
                        />
                        <Input
                          label="YouTube URL"
                          value={cmsContent.branding?.youtube_url || ''}
                          onChange={(e) => setCmsContent({ ...cmsContent, branding: { ...cmsContent.branding, youtube_url: e.target.value } })}
                        />
                      </div>
                    </div>

                    <div className="space-y-4 pt-4 border-t border-slate-100">
                      <h3 className="text-sm font-bold uppercase tracking-wider text-[#D62828]">SEO Metadata</h3>
                      <Input
                        label="Meta Title"
                        value={cmsContent.seo?.meta_title || ''}
                        onChange={(e) => setCmsContent({ ...cmsContent, seo: { ...cmsContent.seo, meta_title: e.target.value } })}
                      />
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Meta Description</label>
                        <textarea
                          value={cmsContent.seo?.meta_description || ''}
                          onChange={(e) => setCmsContent({ ...cmsContent, seo: { ...cmsContent.seo, meta_description: e.target.value } })}
                          className="w-full text-xs p-3 rounded-xl border border-slate-300 h-20"
                        />
                      </div>
                    </div>

                    <div className="space-y-4 pt-4 border-t border-slate-100">
                      <h3 className="text-sm font-bold uppercase tracking-wider text-[#D62828]">Footer Information</h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Input
                          label="Copyright Text"
                          value={cmsContent.footer?.copyright_text || ''}
                          onChange={(e) => setCmsContent({ ...cmsContent, footer: { ...cmsContent.footer, copyright_text: e.target.value } })}
                        />
                        <Input
                          label="Office Address"
                          value={cmsContent.footer?.address || ''}
                          onChange={(e) => setCmsContent({ ...cmsContent, footer: { ...cmsContent.footer, address: e.target.value } })}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Footer Description</label>
                        <textarea
                          value={cmsContent.footer?.description || ''}
                          onChange={(e) => setCmsContent({ ...cmsContent, footer: { ...cmsContent.footer, description: e.target.value } })}
                          className="w-full text-xs p-3 rounded-xl border border-slate-300 h-20"
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div className="pt-4 border-t border-slate-100 flex justify-end">
                  <Button type="submit" variant="primary">
                    Save Website Content
                  </Button>
                </div>
              </form>
            </div>
          )}

          {/* ======================================================== */}
          {/* VIEW 9: STAFF ADMIN USERS & PERMISSIONS                  */}
          {/* ======================================================== */}
          {activeSection === 'staff' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-black text-slate-900 tracking-tight">Staff Admins & Roles</h1>
                  <p className="text-xs text-slate-500 mt-1">Multi-admin access with granular permission control.</p>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<Plus className="w-3.5 h-3.5" />}
                  onClick={() => {
                    setStaffName('');
                    setStaffEmail('');
                    setStaffPass('');
                    setIsStaffModalOpen(true);
                  }}
                >
                  Create Admin User
                </Button>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider">
                    <tr>
                      <th className="p-3.5">Admin Name</th>
                      <th className="p-3.5">Email</th>
                      <th className="p-3.5">Assigned Permissions</th>
                      <th className="p-3.5">Created Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-800">
                    {staffUsers.map((admin) => (
                      <tr key={admin.id} className="hover:bg-slate-50">
                        <td className="p-3.5 font-bold text-slate-900 flex items-center gap-2">
                          <img src={admin.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80'} className="w-6 h-6 rounded-full" alt="" />
                          <span>{admin.name}</span>
                          {(admin.is_owner || admin.role === 'owner') && (
                            <span className="px-2 py-0.5 bg-[#D62828] text-white rounded text-[10px] font-bold uppercase">Owner</span>
                          )}
                        </td>
                        <td className="p-3.5 font-mono">{admin.email}</td>
                        <td className="p-3.5">
                          <div className="flex flex-wrap gap-1">
                            {(admin.permissions || ['full_access']).map((p, idx) => (
                              <span key={idx} className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[10px] font-semibold">
                                {p}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="p-3.5 text-slate-500 font-mono">
                          {admin.created_at ? admin.created_at.split('T')[0] : '—'}
                          {isOwner && !admin.is_owner && (
                            <button
                              onClick={async () => {
                                const nextPerms = window.prompt(
                                  'Comma-separated permissions:',
                                  (admin.permissions || ['dashboard:view', 'courses:manage', 'orders:manage']).join(',')
                                );
                                if (!nextPerms) return;
                                try {
                                  const res = await api.saveAdminUser({
                                    name: admin.name,
                                    email: admin.email,
                                    phone: admin.phone,
                                    permissions: nextPerms.split(',').map(s => s.trim()).filter(Boolean)
                                  });
                                  if (res.success) {
                                    setAlertMsg({ type: 'success', text: 'Permissions updated!' });
                                    loadAllData();
                                  }
                                } catch (err: any) {
                                  setAlertMsg({ type: 'error', text: err.message });
                                }
                              }}
                              className="ml-3 text-[#D62828] hover:underline font-sans font-semibold"
                            >
                              Edit Perms
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* VIEW 10: SYSTEM HEALTH & DATABASE BACKUPS                */}
          {/* ======================================================== */}
          {activeSection === 'system' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-black text-slate-900 tracking-tight">System Health & Backups</h1>
                  <p className="text-xs text-slate-500 mt-1">1-click database snapshots, server uptime, and storage diagnostics.</p>
                </div>
                <Button variant="primary" size="sm" leftIcon={<Database className="w-3.5 h-3.5" />} onClick={handleCreateBackup}>
                  Take Live Backup Now
                </Button>
              </div>

              {/* Health stats */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-200">
                  <span className="text-xs font-semibold text-slate-500 uppercase">Server Status</span>
                  <div className="text-2xl font-bold text-emerald-600 mt-1">{systemHealth?.status || 'Healthy'}</div>
                  <span className="text-[11px] text-slate-400">Node {systemHealth?.node_version || '24.x'}</span>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-200">
                  <span className="text-xs font-semibold text-slate-500 uppercase">Memory Heap Usage</span>
                  <div className="text-2xl font-bold text-slate-900 mt-1">{systemHealth?.memory_heap_used_mb || 32} MB</div>
                  <span className="text-[11px] text-slate-400">Total Allocated: {systemHealth?.memory_heap_total_mb || 64} MB</span>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-200">
                  <span className="text-xs font-semibold text-slate-500 uppercase">Database Mode</span>
                  <div className="text-xl font-bold text-[#D62828] mt-1">Atomic JSON</div>
                  <span className="text-[11px] text-emerald-600 font-semibold">Zero Corruption Verified</span>
                </div>
              </div>

              {/* Backups List */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                <h3 className="font-bold text-sm text-slate-900">Available Database Snapshots</h3>
                <div className="divide-y divide-slate-100 text-xs">
                  {backups.length === 0 ? (
                    <p className="text-slate-400 py-4">No manual snapshots taken yet.</p>
                  ) : (
                    backups.map((bk, idx) => (
                      <div key={idx} className="py-3 flex items-center justify-between">
                        <span className="font-mono font-bold text-slate-800">{bk.name}</span>
                        <span className="text-slate-400">{new Date(bk.created_at).toLocaleString()}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* VIEW 11: GLOBAL SETTINGS                                 */}
          {/* ======================================================== */}
          {activeSection === 'settings' && (
            <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm max-w-2xl space-y-4">
              <h2 className="text-xl font-bold text-slate-900">Payment & Contact Settings</h2>
              <p className="text-xs text-slate-500">Configure merchant accounts used for manual student course enrollments.</p>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    const res = await api.saveSettings(settings);
                    if (res.success) setAlertMsg({ type: 'success', text: 'Settings updated successfully!' });
                  } catch (err: any) {
                    setAlertMsg({ type: 'error', text: err.message });
                  }
                }}
                className="space-y-4 pt-2"
              >
                <Input
                  label="bKash Merchant Account Number"
                  value={settings.bkash_number || ''}
                  onChange={(e) => setSettings({ ...settings, bkash_number: e.target.value })}
                />
                <Input
                  label="Nagad Merchant Account Number"
                  value={settings.nagad_number || ''}
                  onChange={(e) => setSettings({ ...settings, nagad_number: e.target.value })}
                />
                <Input
                  label="Primary Hotline Phone"
                  value={settings.primary_phone || ''}
                  onChange={(e) => setSettings({ ...settings, primary_phone: e.target.value })}
                />
                <Input
                  label="Official Support Email"
                  value={settings.support_email || ''}
                  onChange={(e) => setSettings({ ...settings, support_email: e.target.value })}
                />
                <Input
                  label="Website Notice Banner"
                  value={settings.hero_notice || ''}
                  onChange={(e) => setSettings({ ...settings, hero_notice: e.target.value })}
                />
                <Button type="submit" variant="primary">
                  Save All Settings
                </Button>
              </form>
            </div>
          )}

        </div>
      </main>

      {/* ======================================================== */}
      {/* DRAWER: STUDENT 360 PROFILE & COURSE PROGRESS            */}
      {/* ======================================================== */}
      <Drawer
        isOpen={!!selectedStudentDetail}
        onClose={() => setSelectedStudentDetail(null)}
        title="Student 360° Profile"
        subtitle={selectedStudentDetail?.student.email}
        width="max-w-2xl"
      >
        {selectedStudentDetail && (
          <div className="space-y-6 text-xs">
            {/* Student card */}
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-[#D62828] text-white flex items-center justify-center font-bold text-lg">
                  {selectedStudentDetail.student.name[0]}
                </div>
                <div>
                  <h4 className="font-bold text-sm text-slate-900">{selectedStudentDetail.student.name}</h4>
                  <p className="text-slate-500">{selectedStudentDetail.student.email}</p>
                  <p className="text-slate-400 font-mono mt-0.5">{selectedStudentDetail.student.phone || 'No phone registered'}</p>
                </div>
              </div>
              <StatusBadge status={selectedStudentDetail.student.status === 'suspended' ? 'Suspended' : 'Active'} />
            </div>

            {/* Course-by-course lesson checklist */}
            <div className="space-y-4">
              <h4 className="font-bold text-slate-900 text-sm">Course-by-Course Lesson Progress</h4>
              {selectedStudentDetail.courses_progress.length === 0 ? (
                <p className="text-slate-400 italic">No courses enrolled yet.</p>
              ) : (
                selectedStudentDetail.courses_progress.map((cp) => (
                  <div key={cp.course_id} className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-[10px] font-bold text-[#D62828] uppercase">{cp.category}</span>
                        <h5 className="font-bold text-slate-900">{cp.title}</h5>
                      </div>
                      <span className="font-black text-sm text-slate-900">{cp.progress}%</span>
                    </div>

                    {/* Progress bar */}
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full bg-[#10B981] rounded-full transition-all" style={{ width: `${cp.progress}%` }} />
                    </div>

                    <div className="text-[11px] text-slate-500">
                      {cp.completed_lessons} of {cp.total_lessons} lessons completed
                    </div>

                    {/* Lesson Checklist */}
                    <div className="max-h-36 overflow-y-auto space-y-1.5 pt-2 border-t border-slate-100 pr-1">
                      {cp.lessons_checklist.map((l) => (
                        <div key={l.id} className="flex items-center justify-between text-[11px]">
                          <span className={l.completed ? 'text-slate-800 font-semibold' : 'text-slate-400'}>
                            {l.completed ? '✓' : '○'} Lesson #{l.id}: {l.title}
                          </span>
                          <span className="text-slate-400 font-mono">{l.duration || '30:00'}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Orders history */}
            <div className="space-y-3">
              <h4 className="font-bold text-slate-900 text-sm">Payment & Orders Ledger</h4>
              <div className="space-y-2">
                {selectedStudentDetail.orders.map((ord) => (
                  <div key={ord.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-mono font-bold text-slate-900">{ord.order_number}</div>
                      <div className="text-[11px] text-slate-500">{ord.course_title}</div>
                      <div className="text-[10px] text-slate-400 font-mono">TrxID: {ord.transaction_id || '—'}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-[#D62828]">৳{ord.amount}</div>
                      <StatusBadge status={ord.status} size="sm" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Drawer>

      {/* Reject Order Modal */}
      {rejectingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="font-bold text-slate-900 text-base">Reject Order #{rejectingOrder.order_number}</h3>
            <p className="text-xs text-slate-500">Provide a clear explanation for the student.</p>
            <form onSubmit={handleConfirmRejectOrder} className="space-y-4">
              <Input
                label="Rejection Reason"
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Invalid TrxID or unpaid"
                required
              />
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setRejectingOrder(null)}>Cancel</Button>
                <Button type="submit" variant="danger" size="sm">Confirm Rejection</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Course Landing Page CMS & Curriculum Editor Modal */}
      {isEditingCourse && editingCourse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-6 shadow-2xl space-y-5 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-base">Course Landing Page &amp; Curriculum CMS</h3>
                <p className="text-xs text-slate-500">{editingCourse.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setIsEditingCourse(false)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-900"
              >
                Close
              </button>
            </div>

            {/* Editor Tabs */}
            <div className="flex flex-wrap gap-2 border-b border-slate-100 pb-3">
              {[
                { id: 'basic', label: 'Basic Info & Images' },
                { id: 'landing', label: 'Outcomes, Highlights & Req' },
                { id: 'faq', label: `Course FAQ (${(editingCourse.course_faq || []).length})` },
                { id: 'curriculum', label: `Lessons (${(editingCourse.lessons || []).length})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCourseEditTab(tab.id as any)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    courseEditTab === tab.id
                      ? 'bg-[#D62828] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleSaveCourse} className="space-y-4">
              {courseEditTab === 'basic' && (
                <div className="space-y-4">
                  {/* Thumbnail Upload */}
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
                        Course Thumbnail (JPG, PNG, WebP · Max 5MB)
                      </label>
                      {editingCourse.thumbnail && (
                        <button
                          type="button"
                          onClick={() => setEditingCourse({ ...editingCourse, thumbnail: '' })}
                          className="text-xs font-semibold text-rose-600 hover:underline"
                        >
                          Remove Image
                        </button>
                      )}
                    </div>
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                      <div className="w-44 aspect-video rounded-xl overflow-hidden bg-slate-200 border border-slate-300 flex-shrink-0">
                        <img
                          src={editingCourse.thumbnail || '/assets/images/elearn-logo.png'}
                          alt="Course thumbnail preview"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 space-y-2 w-full">
                        <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white border border-slate-300 hover:border-[#D62828] text-xs font-bold text-slate-800 cursor-pointer transition-colors">
                          <span>{uploadingThumb ? 'Uploading...' : editingCourse.thumbnail ? 'Replace Thumbnail Image' : 'Upload Thumbnail Image'}</span>
                          <input
                            type="file"
                            accept="image/jpeg,image/jpg,image/png,image/webp"
                            className="hidden"
                            disabled={uploadingThumb}
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              setUploadingThumb(true);
                              try {
                                const res = await api.uploadImage(file);
                                if (res.success && res.url) {
                                  setEditingCourse({ ...editingCourse, thumbnail: res.url });
                                  setAlertMsg({ type: 'success', text: 'Thumbnail uploaded persistently!' });
                                }
                              } catch (err: any) {
                                setAlertMsg({ type: 'error', text: err.message || 'Upload failed' });
                              } finally {
                                setUploadingThumb(false);
                                e.target.value = '';
                              }
                            }}
                          />
                        </label>
                        <Input
                          label="Or Direct Image URL"
                          value={editingCourse.thumbnail || ''}
                          onChange={(e) => setEditingCourse({ ...editingCourse, thumbnail: e.target.value })}
                          placeholder="/uploads/... or https://..."
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input
                      label="Course Title"
                      value={editingCourse.title}
                      onChange={(e) => setEditingCourse({ ...editingCourse, title: e.target.value })}
                      required
                    />
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                      <select
                        value={editingCourse.category}
                        onChange={(e) => setEditingCourse({ ...editingCourse, category: e.target.value })}
                        className="w-full text-xs p-2.5 rounded-lg border border-slate-300"
                      >
                        {categories.map(cat => (
                          <option key={cat.id} value={cat.name}>{cat.name}</option>
                        ))}
                      </select>
                    </div>
                    <Input
                      label="Instructor Name"
                      value={editingCourse.instructor || ''}
                      onChange={(e) => setEditingCourse({ ...editingCourse, instructor: e.target.value })}
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        label="Duration"
                        value={editingCourse.duration || ''}
                        onChange={(e) => setEditingCourse({ ...editingCourse, duration: e.target.value })}
                        placeholder="e.g. 2.5 Months"
                      />
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Level</label>
                        <select
                          value={editingCourse.level || 'Beginner to Pro'}
                          onChange={(e) => setEditingCourse({ ...editingCourse, level: e.target.value })}
                          className="w-full text-xs p-2.5 rounded-lg border border-slate-300"
                        >
                          <option value="Beginner">Beginner</option>
                          <option value="Intermediate">Intermediate</option>
                          <option value="Advanced">Advanced</option>
                          <option value="Beginner to Pro">Beginner to Pro</option>
                        </select>
                      </div>
                    </div>
                    <Input
                      label="Discount Price (BDT)"
                      type="number"
                      value={editingCourse.discount_price}
                      onChange={(e) => setEditingCourse({ ...editingCourse, discount_price: Number(e.target.value) })}
                      required
                    />
                    <Input
                      label="Regular Price (BDT)"
                      type="number"
                      value={editingCourse.regular_price}
                      onChange={(e) => setEditingCourse({ ...editingCourse, regular_price: Number(e.target.value) })}
                      required
                    />
                  </div>

                  <Input
                    label="Short Description (Hero Subtitle)"
                    value={editingCourse.short_description || ''}
                    onChange={(e) => setEditingCourse({ ...editingCourse, short_description: e.target.value })}
                    placeholder="Concise summary shown in the course hero header"
                  />
                  <Input
                    label="Promo / Intro Video URL (Optional)"
                    value={editingCourse.promo_video_url || ''}
                    onChange={(e) => setEditingCourse({ ...editingCourse, promo_video_url: e.target.value })}
                    placeholder="https://...mp4 (falls back to first Free Preview lesson)"
                  />

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Full Course Description</label>
                    <textarea
                      value={editingCourse.description || ''}
                      onChange={(e) => setEditingCourse({ ...editingCourse, description: e.target.value })}
                      className="w-full text-xs p-3 rounded-xl border border-slate-300 h-28"
                      required
                    />
                  </div>

                  {/* Additional Gallery Images */}
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-800">Additional Course Images</label>
                      <label className="text-xs font-bold text-[#D62828] hover:underline cursor-pointer">
                        + Upload Gallery Image
                        <input
                          type="file"
                          accept="image/jpeg,image/jpg,image/png,image/webp"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            try {
                              const res = await api.uploadImage(file);
                              if (res.success && res.url) {
                                setEditingCourse({
                                  ...editingCourse,
                                  gallery_images: [...(editingCourse.gallery_images || []), res.url],
                                });
                              }
                            } catch (err: any) {
                              setAlertMsg({ type: 'error', text: err.message });
                            } finally {
                              e.target.value = '';
                            }
                          }}
                        />
                      </label>
                    </div>
                    {(editingCourse.gallery_images || []).length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {(editingCourse.gallery_images || []).map((imgUrl, gIdx) => (
                          <div key={gIdx} className="relative w-24 aspect-video rounded-lg overflow-hidden border border-slate-200">
                            <img src={imgUrl} alt="" className="w-full h-full object-cover" />
                            <button
                              type="button"
                              onClick={() => setEditingCourse({
                                ...editingCourse,
                                gallery_images: (editingCourse.gallery_images || []).filter((_, i) => i !== gIdx),
                              })}
                              className="absolute top-0.5 right-0.5 bg-black/70 text-white text-[10px] px-1 rounded"
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {courseEditTab === 'landing' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      What Students Will Learn / Outcomes (one per line)
                    </label>
                    <textarea
                      value={(editingCourse.objectives || []).join('\n')}
                      onChange={(e) =>
                        setEditingCourse({
                          ...editingCourse,
                          objectives: e.target.value.split('\n').filter(Boolean),
                        })
                      }
                      className="w-full text-xs p-3 rounded-xl border border-slate-300 h-28"
                      placeholder="Master industry workflows&#10;Build 5 portfolio projects"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Course Highlights (one per line)
                    </label>
                    <textarea
                      value={(editingCourse.highlights || []).join('\n')}
                      onChange={(e) =>
                        setEditingCourse({
                          ...editingCourse,
                          highlights: e.target.value.split('\n').filter(Boolean),
                        })
                      }
                      className="w-full text-xs p-3 rounded-xl border border-slate-300 h-24"
                      placeholder="Lifetime access to HD recordings&#10;Downloadable project templates"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Requirements (one per line)
                    </label>
                    <textarea
                      value={(editingCourse.requirements || []).join('\n')}
                      onChange={(e) =>
                        setEditingCourse({
                          ...editingCourse,
                          requirements: e.target.value.split('\n').filter(Boolean),
                        })
                      }
                      className="w-full text-xs p-3 rounded-xl border border-slate-300 h-24"
                      placeholder="Basic computer knowledge&#10;Laptop or PC with internet"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Who This Course Is For / Target Audience (one per line)
                    </label>
                    <textarea
                      value={(editingCourse.target_audience || []).join('\n')}
                      onChange={(e) =>
                        setEditingCourse({
                          ...editingCourse,
                          target_audience: e.target.value.split('\n').filter(Boolean),
                        })
                      }
                      className="w-full text-xs p-3 rounded-xl border border-slate-300 h-20"
                      placeholder="Aspiring Graphic Designers&#10;Freelancers & Content Creators"
                    />
                  </div>
                  <Input
                    label="Tools & Software Covered (comma-separated)"
                    value={(editingCourse.tools || []).join(', ')}
                    onChange={(e) =>
                      setEditingCourse({
                        ...editingCourse,
                        tools: e.target.value.split(',').map(s => s.trim()).filter(Boolean),
                      })
                    }
                    placeholder="e.g. Adobe Photoshop, Illustrator, Camera Raw"
                  />
                </div>
              )}

              {courseEditTab === 'faq' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b pb-2">
                    <h4 className="font-bold text-xs uppercase tracking-wider text-slate-800">Course FAQ Accordion</h4>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingCourse({
                          ...editingCourse,
                          course_faq: [...(editingCourse.course_faq || []), { q: '', a: '' }],
                        })
                      }
                      className="text-xs font-bold text-[#D62828] hover:underline"
                    >
                      + Add FAQ Question
                    </button>
                  </div>
                  {(editingCourse.course_faq || []).length === 0 ? (
                    <p className="text-xs text-slate-400 py-4 text-center">No course FAQs yet. Click "+ Add FAQ Question".</p>
                  ) : (
                    <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                      {(editingCourse.course_faq || []).map((faqItem, fIdx) => (
                        <div key={fIdx} className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-700">FAQ #{fIdx + 1}</span>
                            <div className="flex items-center gap-2 text-xs">
                              {fIdx > 0 && (
                                <button
                                  type="button"
                                  className="text-slate-600 hover:text-slate-900 font-semibold"
                                  onClick={() => {
                                    const arr = [...(editingCourse.course_faq || [])];
                                    [arr[fIdx - 1], arr[fIdx]] = [arr[fIdx], arr[fIdx - 1]];
                                    setEditingCourse({ ...editingCourse, course_faq: arr });
                                  }}
                                >
                                  Move Up
                                </button>
                              )}
                              {fIdx < (editingCourse.course_faq || []).length - 1 && (
                                <button
                                  type="button"
                                  className="text-slate-600 hover:text-slate-900 font-semibold"
                                  onClick={() => {
                                    const arr = [...(editingCourse.course_faq || [])];
                                    [arr[fIdx], arr[fIdx + 1]] = [arr[fIdx + 1], arr[fIdx]];
                                    setEditingCourse({ ...editingCourse, course_faq: arr });
                                  }}
                                >
                                  Move Down
                                </button>
                              )}
                              <button
                                type="button"
                                className="text-rose-600 hover:underline font-bold"
                                onClick={() =>
                                  setEditingCourse({
                                    ...editingCourse,
                                    course_faq: (editingCourse.course_faq || []).filter((_, i) => i !== fIdx),
                                  })
                                }
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                          <Input
                            label="Question"
                            value={faqItem.q}
                            onChange={(e) => {
                              const arr = [...(editingCourse.course_faq || [])];
                              arr[fIdx] = { ...arr[fIdx], q: e.target.value };
                              setEditingCourse({ ...editingCourse, course_faq: arr });
                            }}
                          />
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Answer</label>
                            <textarea
                              value={faqItem.a}
                              onChange={(e) => {
                                const arr = [...(editingCourse.course_faq || [])];
                                arr[fIdx] = { ...arr[fIdx], a: e.target.value };
                                setEditingCourse({ ...editingCourse, course_faq: arr });
                              }}
                              className="w-full text-xs p-2.5 rounded-lg border border-slate-300 h-16"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {courseEditTab === 'curriculum' && (
                <div className="space-y-3 pt-1">
                  <div className="flex items-center justify-between border-b pb-2">
                    <h4 className="font-bold text-xs uppercase tracking-wider text-slate-800">Lessons &amp; Video URLs</h4>
                    <button
                      type="button"
                      onClick={() => {
                        const lessons = editingCourse.lessons || [];
                        const newId = lessons.length > 0 ? Math.max(...lessons.map(l => l.id)) + 1 : 1;
                        setEditingCourse({
                          ...editingCourse,
                          lessons: [
                            ...lessons,
                            {
                              id: newId,
                              title: `Class ${newId}: New Lecture`,
                              video_url: '',
                              duration: '40:00',
                              is_free_preview: newId === 1,
                            },
                          ],
                        });
                      }}
                      className="text-xs font-bold text-[#D62828] hover:underline"
                    >
                      + Add Lesson
                    </button>
                  </div>

                  <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
                    {(editingCourse.lessons || []).map((l, lIdx) => (
                      <div key={lIdx} className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-700">Lesson #{l.id}</span>
                          <div className="flex items-center gap-3">
                            <label className="flex items-center gap-1 text-[11px] font-semibold text-slate-700">
                              <input
                                type="checkbox"
                                checked={Boolean(l.is_free_preview)}
                                onChange={(e) => {
                                  const updated = [...(editingCourse.lessons || [])];
                                  updated[lIdx] = { ...updated[lIdx], is_free_preview: e.target.checked };
                                  setEditingCourse({ ...editingCourse, lessons: updated });
                                }}
                              />
                              Free Preview
                            </label>
                            <button
                              type="button"
                              onClick={() => {
                                const updated = (editingCourse.lessons || []).filter((_, idx) => idx !== lIdx);
                                setEditingCourse({ ...editingCourse, lessons: updated });
                              }}
                              className="text-red-500 hover:text-red-700 font-bold"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <input
                            type="text"
                            value={l.title}
                            onChange={(e) => {
                              const updated = [...(editingCourse.lessons || [])];
                              updated[lIdx] = { ...updated[lIdx], title: e.target.value };
                              setEditingCourse({ ...editingCourse, lessons: updated });
                            }}
                            className="sm:col-span-2 p-2 bg-white border border-slate-200 rounded text-xs"
                            placeholder="Lesson title"
                          />
                          <input
                            type="text"
                            value={l.duration || ''}
                            onChange={(e) => {
                              const updated = [...(editingCourse.lessons || [])];
                              updated[lIdx] = { ...updated[lIdx], duration: e.target.value };
                              setEditingCourse({ ...editingCourse, lessons: updated });
                            }}
                            className="p-2 bg-white border border-slate-200 rounded text-xs"
                            placeholder="Duration (e.g. 25:00)"
                          />
                        </div>
                        <input
                          type="text"
                          value={l.video_url || ''}
                          onChange={(e) => {
                            const updated = [...(editingCourse.lessons || [])];
                            updated[lIdx] = { ...updated[lIdx], video_url: e.target.value };
                            setEditingCourse({ ...editingCourse, lessons: updated });
                          }}
                          className="w-full p-2 bg-white border border-slate-200 rounded text-xs font-mono text-sky-700"
                          placeholder="Video stream URL"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-4 border-t">
                <Button type="button" variant="ghost" size="sm" onClick={() => setIsEditingCourse(false)}>Cancel</Button>
                <Button type="submit" variant="primary" size="sm">Save All Changes</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Instructor Modal */}
      {isInstructorModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="font-bold text-slate-900 text-base">Save Instructor Account</h3>
            <form onSubmit={handleSaveInstructor} className="space-y-3">
              <Input label="Name" value={instName} onChange={(e) => setInstName(e.target.value)} required />
              <Input label="Email" type="email" value={instEmail} onChange={(e) => setInstEmail(e.target.value)} required />
              <Input label="Phone" value={instPhone} onChange={(e) => setInstPhone(e.target.value)} />
              <Input label="Password" type="password" value={instPass} onChange={(e) => setInstPass(e.target.value)} placeholder="••••••••" />
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setIsInstructorModalOpen(false)}>Cancel</Button>
                <Button type="submit" variant="primary" size="sm">Save Instructor</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Category Modal */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="font-bold text-slate-900 text-base">{catId ? 'Edit Category' : 'Add New Category'}</h3>
            <form onSubmit={handleSaveCategory} className="space-y-3">
              <Input label="Category Name" value={catName} onChange={(e) => setCatName(e.target.value)} required />
              <Input label="Category Image URL" value={catImage} onChange={(e) => setCatImage(e.target.value)} placeholder="https://... or /assets/uploads/..." />
              <Input label="Description" value={catDesc} onChange={(e) => setCatDesc(e.target.value)} />
              <div className="grid grid-cols-2 gap-3 items-center">
                <Input label="Display Order" type="number" value={String(catOrder)} onChange={(e) => setCatOrder(Number(e.target.value))} />
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 pt-5">
                  <input type="checkbox" checked={catVisible} onChange={(e) => setCatVisible(e.target.checked)} />
                  Visible on Homepage
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setIsCategoryModalOpen(false)}>Cancel</Button>
                <Button type="submit" variant="primary" size="sm">Save Category</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Coupon Modal */}
      {isCouponModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="font-bold text-slate-900 text-base">Create Discount Coupon</h3>
            <form onSubmit={handleSaveCoupon} className="space-y-3">
              <Input label="Coupon Code" value={cpnCode} onChange={(e) => setCpnCode(e.target.value)} placeholder="e.g. FLASH50" required />
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Type</label>
                  <select
                    value={cpnType}
                    onChange={(e: any) => setCpnType(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300"
                  >
                    <option value="percent">Percentage (%)</option>
                    <option value="fixed">Fixed BDT (৳)</option>
                  </select>
                </div>
                <Input label="Value" type="number" value={cpnValue} onChange={(e) => setCpnValue(Number(e.target.value))} required />
              </div>
              <Input label="Max Uses" type="number" value={cpnMaxUses} onChange={(e) => setCpnMaxUses(Number(e.target.value))} />
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setIsCouponModalOpen(false)}>Cancel</Button>
                <Button type="submit" variant="primary" size="sm">Create Coupon</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Staff Admin Modal */}
      {isStaffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="font-bold text-slate-900 text-base">Create Staff Admin User</h3>
            <form onSubmit={handleSaveStaffAdmin} className="space-y-3">
              <Input label="Name" value={staffName} onChange={(e) => setStaffName(e.target.value)} required />
              <Input label="Email" type="email" value={staffEmail} onChange={(e) => setStaffEmail(e.target.value)} required />
              <Input label="Phone" value={staffPhone} onChange={(e) => setStaffPhone(e.target.value)} />
              <Input label="Password" type="password" value={staffPass} onChange={(e) => setStaffPass(e.target.value)} placeholder="••••••••" />
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setIsStaffModalOpen(false)}>Cancel</Button>
                <Button type="submit" variant="primary" size="sm">Create Admin</Button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
