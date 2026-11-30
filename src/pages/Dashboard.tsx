import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Award,
  BookOpen,
  CheckCircle,
  Clock,
  CreditCard,
  FileText,
  Key,
  Lock,
  Play,
  PlayCircle,
  RefreshCw,
  Search,
  Shield,
  User as UserIcon,
  Bell,
  AlertCircle,
  Check,
  ExternalLink,
  Phone
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../services/api';
import {
  Enrollment,
  Notification,
  Order,
  StudentCourseProgressDetail,
  StudentSummary
} from '../types';
import { StatCard } from '../components/dashboard/common/StatCard';
import { StatusBadge } from '../components/dashboard/common/StatusBadge';
import { TabGroup } from '../components/dashboard/common/TabGroup';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';

export const Dashboard: React.FC = () => {
  const { user, isAuthenticated, isLoading: authLoading, updateUserContext, logout } = useAuth();
  const navigate = useNavigate();

  // Active navigation tab
  const [activeTab, setActiveTab] = useState<
    'overview' | 'courses' | 'progress' | 'orders' | 'certificates' | 'notifications' | 'profile' | 'password'
  >('overview');

  // Data states
  const [summary, setSummary] = useState<StudentSummary | null>(null);
  const [courses, setCourses] = useState<Enrollment[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Course Progress View state
  const [selectedCourseForProgress, setSelectedCourseForProgress] = useState<string>('');
  const [courseProgressDetail, setCourseProgressDetail] = useState<StudentCourseProgressDetail | null>(null);
  const [loadingProgressDetail, setLoadingProgressDetail] = useState<boolean>(false);

  // Filter for My Courses
  const [courseFilter, setCourseFilter] = useState<'all' | 'active' | 'in_progress' | 'completed' | 'pending'>('all');

  // Profile Form state
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [profileMsg, setProfileMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  // Password Form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passMsg, setPassMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [savingPass, setSavingPass] = useState(false);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/login?redirect=/dashboard');
    }
    if (user) {
      setName(user.name || '');
      setPhone(user.phone || '');
    }
  }, [authLoading, isAuthenticated, user, navigate]);

  const loadStudentData = async () => {
    setLoading(true);
    try {
      const [sumRes, cRes, oRes, nRes] = await Promise.all([
        api.getDashboardSummary().catch(() => ({ success: false, summary: null })),
        api.getMyCourses().catch(() => ({ success: false, courses: [] })),
        api.getUserOrders().catch(() => ({ success: false, orders: [] })),
        api.getNotifications().catch(() => ({ success: false, notifications: [] })),
      ]);

      if (sumRes.success && sumRes.summary) setSummary(sumRes.summary);
      if (cRes.success && Array.isArray(cRes.courses)) {
        setCourses(cRes.courses);
        if (cRes.courses.length > 0 && !selectedCourseForProgress) {
          const firstCourse = cRes.courses[0];
          setSelectedCourseForProgress(firstCourse.id || firstCourse.course_id);
        }
      }
      if (oRes.success) setOrders(oRes.orders);
      if (nRes.success) setNotifications(nRes.notifications);
    } catch (err) {
      console.warn('Error loading student dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      loadStudentData();
    }
  }, [isAuthenticated]);

  // Load detailed progress when course changes in progress tab
  useEffect(() => {
    if (selectedCourseForProgress && (activeTab === 'progress' || activeTab === 'overview')) {
      fetchProgressDetail(selectedCourseForProgress);
    }
  }, [selectedCourseForProgress, activeTab]);

  const fetchProgressDetail = async (cId: string) => {
    setLoadingProgressDetail(true);
    try {
      const res = await api.getCourseProgressDetail(cId);
      if (res.success && res.progress) {
        setCourseProgressDetail(res.progress);
      }
    } catch (err) {
      console.warn('Error loading course progress detail:', err);
    } finally {
      setLoadingProgressDetail(false);
    }
  };

  // Mark notification read
  const handleMarkNotificationRead = async (id: string) => {
    try {
      await api.markNotificationRead(id);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
    } catch (err) { }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.markAllNotificationsRead();
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    } catch (err) { }
  };

  // Save Profile
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(null);
    try {
      const res = await api.updateProfile({ name: name.trim(), phone: phone.trim() });
      if (res.success) {
        updateUserContext({ name: res.user.name, phone: res.user.phone });
        setProfileMsg({ type: 'success', text: 'প্রোফাইল তথ্য সফলভাবে আপডেট হয়েছে!' });
      } else {
        setProfileMsg({ type: 'error', text: res.message || 'প্রোফাইল আপডেট করা যায়নি।' });
      }
    } catch (err: any) {
      setProfileMsg({ type: 'error', text: err.message || 'নেটওয়ার্ক সমস্যা।' });
    } finally {
      setSavingProfile(false);
    }
  };

  // Save Password
  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassMsg(null);
    if (newPassword !== confirmPassword) {
      setPassMsg({ type: 'error', text: 'নতুন পাসওয়ার্ড দুটি মেলেনি।' });
      return;
    }
    if (newPassword.length < 6) {
      setPassMsg({ type: 'error', text: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' });
      return;
    }

    setSavingPass(true);
    try {
      const res = await api.changePassword({ current_password: currentPassword, new_password: newPassword });
      if (res.success) {
        setPassMsg({ type: 'success', text: 'পাসওয়ার্ড সফলভাবে পরিবর্তন করা হয়েছে!' });
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        setPassMsg({ type: 'error', text: res.message || 'পাসওয়ার্ড পরিবর্তন করা যায়নি।' });
      }
    } catch (err: any) {
      setPassMsg({ type: 'error', text: err.message || 'সার্ভার সমস্যা।' });
    } finally {
      setSavingPass(false);
    }
  };

  // Filtered Courses
  const filteredCourses = courses.filter((c) => {
    const p = c.progress || 0;
    const isUnderReview = c.payment_status === 'Pending' || c.payment_status === 'Under Review';
    if (courseFilter === 'in_progress') return p > 0 && p < 100 && !isUnderReview;
    if (courseFilter === 'completed') return p === 100 && !isUnderReview;
    if (courseFilter === 'pending') return isUnderReview;
    if (courseFilter === 'active') return !isUnderReview;
    return true;
  });

  const unreadNotifsCount = notifications.filter(n => !n.is_read).length;

  return (
    <div className="flex-1 bg-slate-50 py-8 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">

        {/* ======================================================== */}
        {/* STUDENT WELCOME BANNER                                   */}
        {/* ======================================================== */}
        <div className="bg-[#171717] rounded-3xl p-6 sm:p-8 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-md border border-white/10">
          <div className="flex items-center gap-4">
            <div className="relative">
              <img
                src={user?.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(user?.name || 'S')}`}
                alt={user?.name || 'Student'}
                className="w-16 h-16 rounded-2xl border-2 border-[#D62828] object-cover bg-white shadow-sm"
              />
              <span className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 rounded-full border-2 border-[#171717]" title="Active" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                  স্বাগতম, {user?.name?.split(' ')[0]}!
                </h1>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#D62828] text-white uppercase tracking-wider">
                  {user?.role === 'admin' ? 'Admin' : 'Learner'}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">{user?.email}</p>
              <div className="flex items-center gap-3 text-xs text-slate-300 mt-2 font-medium">
                <span><strong className="text-white">{courses.length}</strong> কোর্স</span>
                <span>•</span>
                <span><strong className="text-white">{summary?.overall_progress || 0}%</strong> গড় প্রগ্রেস</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link to="/courses">
              <Button variant="outline" size="sm" className="bg-white/10 hover:bg-white/20 text-white border-white/20 text-xs font-bold">
                নতুন কোর্স খুঁজুন
              </Button>
            </Link>
            {user?.role === 'admin' && (
              <Link to="/admin">
                <Button variant="primary" size="sm" className="text-xs font-bold">
                  Admin Console
                </Button>
              </Link>
            )}
          </div>
        </div>

        {/* ======================================================== */}
        {/* HORIZONTAL DASHBOARD NAVIGATION                          */}
        {/* ======================================================== */}
        <TabGroup
          tabs={[
            { id: 'overview', label: 'লার্নিং ওভারভিউ', icon: <PlayCircle className="w-4 h-4" /> },
            { id: 'courses', label: 'আমার কোর্সসমূহ', count: courses.length, icon: <BookOpen className="w-4 h-4" /> },
            { id: 'progress', label: 'সিলেবাস ও প্রগ্রেস', icon: <CheckCircle className="w-4 h-4" /> },
            { id: 'orders', label: 'পেমেন্ট ও অর্ডার', count: orders.length, icon: <CreditCard className="w-4 h-4" /> },
            { id: 'certificates', label: 'সার্টিফিকেট', icon: <Award className="w-4 h-4" /> },
            {
              id: 'notifications',
              label: 'নোটিফিকেশন',
              count: unreadNotifsCount > 0 ? unreadNotifsCount : undefined,
              icon: <Bell className="w-4 h-4" />
            },
            { id: 'profile', label: 'প্রোফাইল সেটিংস', icon: <UserIcon className="w-4 h-4" /> },
            { id: 'password', label: 'পাসওয়ার্ড', icon: <Key className="w-4 h-4" /> },
          ]}
          activeTab={activeTab}
          onChange={(id: any) => setActiveTab(id)}
        />

        {/* ======================================================== */}
        {/* TAB 1: OVERVIEW (HOME & RESUME LEARNING)                 */}
        {/* ======================================================== */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* KPI Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard
                title="মোট কোর্স"
                value={courses.length}
                subtitle="এনরোল করা কোর্সসমূহ"
                icon={<BookOpen className="w-6 h-6" />}
                iconBg="rgba(214, 40, 40, 0.08)"
                iconColor="#D62828"
              />
              <StatCard
                title="চলমান কোর্স"
                value={summary?.active_courses || 0}
                subtitle="লাইভ ক্লাসরুম অ্যাক্সেস"
                icon={<Play className="w-6 h-6" />}
                iconBg="rgba(59, 130, 246, 0.08)"
                iconColor="#2563EB"
              />
              <StatCard
                title="সম্পন্ন কোর্স"
                value={summary?.completed_courses || 0}
                subtitle="সার্টিফিকেট অর্জিত"
                icon={<Award className="w-6 h-6" />}
                iconBg="rgba(16, 185, 129, 0.08)"
                iconColor="#10B981"
              />
              <StatCard
                title="গড় প্রগ্রেস"
                value={`${summary?.overall_progress || 0}%`}
                subtitle="সামগ্রিক সমাপ্তির হার"
                icon={<CheckCircle className="w-6 h-6" />}
                iconBg="rgba(245, 158, 11, 0.08)"
                iconColor="#D97706"
              />
            </div>

            {/* Prominent "Continue Learning" Hero Card */}
            {summary?.continue_course && (
              <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
                  <div className="w-24 h-24 rounded-2xl overflow-hidden bg-slate-100 flex-shrink-0 border border-slate-200">
                    <img
                      src={summary.continue_course.thumbnail || '/assets/images/elearn-logo.png'}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#D62828] bg-red-50 px-2.5 py-0.5 rounded-full">
                      শেখা চালিয়ে যান (Resume Learning)
                    </span>
                    <h3 className="text-lg font-bold text-slate-900 leading-snug">
                      {summary.continue_course.title}
                    </h3>
                    <p className="text-xs text-slate-500 font-medium">
                      পরবর্তী ক্লাস: <strong className="text-slate-800">{summary.continue_course.next_lesson?.title || 'Class 1'}</strong>
                    </p>

                    {/* Progress Bar */}
                    <div className="w-full sm:w-64 space-y-1 pt-1">
                      <div className="flex justify-between text-[11px] text-slate-500 font-medium">
                        <span>প্রগ্রেস</span>
                        <span className="font-bold text-slate-900">{summary.continue_course.progress}%</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-[#10B981] rounded-full transition-all duration-500"
                          style={{ width: `${summary.continue_course.progress}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <Link to={`/classroom/${summary.continue_course.id}`}>
                  <Button variant="primary" size="md" rightIcon={<Play className="w-4 h-4" />} className="font-bold shadow-md hover:shadow-lg">
                    ক্লাসরুম চালু করুন
                  </Button>
                </Link>
              </div>
            )}

            {/* Quick Enrolled Courses Preview */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-4 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h3 className="font-bold text-base text-slate-900">আমার এনরোল করা কোর্সসমূহ</h3>
                  <p className="text-xs text-slate-500">আপনার ভর্তিকৃত কোর্স এবং প্রগ্রেস</p>
                </div>
                <button
                  onClick={() => setActiveTab('courses')}
                  className="text-xs font-bold text-[#D62828] hover:underline"
                >
                  সব কোর্স দেখুন ({courses.length}) →
                </button>
              </div>

              {courses.length === 0 ? (
                <div className="py-12 text-center text-slate-400 space-y-2">
                  <BookOpen className="w-8 h-8 mx-auto opacity-50" />
                  <p className="text-xs font-semibold">আপনি এখনো কোনো কোর্সে ভর্তি হননি।</p>
                  <Link to="/courses">
                    <Button variant="primary" size="sm" className="mt-2">কোর্স ব্রাউজ করুন</Button>
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {courses.slice(0, 3).map((c) => (
                    <div key={c.id || c.course_id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex flex-col justify-between space-y-3">
                      <div>
                        <span className="text-[10px] font-bold text-[#D62828] uppercase">{c.category || 'Course'}</span>
                        <h4 className="font-bold text-slate-900 text-sm leading-snug line-clamp-1">{c.title || c.course_title}</h4>
                        <div className="mt-2 space-y-1">
                          <div className="flex justify-between text-[11px] text-slate-500">
                            <span>সমাপ্তি</span>
                            <span className="font-bold text-slate-900">{c.progress || 0}%</span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
                            <div className="h-full bg-[#10B981] rounded-full" style={{ width: `${c.progress || 0}%` }} />
                          </div>
                        </div>
                      </div>
                      <Link to={`/classroom/${c.id || c.course_id}`}>
                        <Button variant="outline" size="sm" className="w-full text-xs font-bold">
                          ক্লাসরুম ওপেন করুন
                        </Button>
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 2: MY COURSES CATALOG                                */}
        {/* ======================================================== */}
        {activeTab === 'courses' && (
          <div className="space-y-4">
            {/* Filter pills */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                {[
                  { id: 'all', label: 'সকল কোর্স' },
                  { id: 'active', label: 'চলমান' },
                  { id: 'completed', label: 'সম্পন্ন' },
                  { id: 'pending', label: 'ভেরিফিকেশন চলছে' }
                ].map((f: any) => (
                  <button
                    key={f.id}
                    onClick={() => setCourseFilter(f.id)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap ${courseFilter === f.id
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <span className="text-xs text-slate-500 font-semibold">{filteredCourses.length} টি কোর্স</span>
            </div>

            {/* Courses Grid */}
            {filteredCourses.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center text-slate-400 space-y-2 shadow-sm">
                <BookOpen className="w-8 h-8 mx-auto opacity-50" />
                <p className="text-sm font-semibold">কোনো কোর্স পাওয়া যায়নি।</p>
                <Link to="/courses">
                  <Button variant="primary" size="sm">কোর্স ক্যাটালগ দেখুন</Button>
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredCourses.map((course) => {
                  const progress = course.progress || 0;
                  const isPending = course.payment_status === 'Pending' || course.payment_status === 'Under Review';
                  const isRejected = course.payment_status === 'Rejected';

                  return (
                    <div
                      key={course.id || course.course_id}
                      className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm flex flex-col justify-between hover:border-slate-300 transition"
                    >
                      <div>
                        <div className="aspect-video bg-slate-100 relative overflow-hidden">
                          <img
                            src={course.thumbnail || '/assets/images/elearn-logo.png'}
                            alt={course.title || course.course_title}
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute top-3 left-3 bg-black/80 text-white text-[10px] font-bold px-2 py-0.5 rounded uppercase">
                            {course.category || 'Creative'}
                          </span>
                        </div>

                        <div className="p-5 space-y-3">
                          <h3 className="font-bold text-slate-900 text-sm leading-snug line-clamp-2">
                            {course.title || course.course_title}
                          </h3>

                          {/* Progress bar */}
                          {!isPending && !isRejected && (
                            <div className="space-y-1 pt-1">
                              <div className="flex justify-between text-xs text-slate-500 font-medium">
                                <span>প্রগ্রেস</span>
                                <span className="font-bold text-slate-900">{progress}%</span>
                              </div>
                              <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                                <div
                                  className="h-full bg-[#10B981] rounded-full transition-all duration-500"
                                  style={{ width: `${progress}%` }}
                                />
                              </div>
                              <span className="text-[10px] text-slate-400 block pt-0.5">
                                {course.completed_lessons || 0} টি ক্লাস সম্পন্ন হয়েছে
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="p-5 pt-0">
                        {isPending ? (
                          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-center space-y-0.5">
                            <span className="text-xs font-bold text-amber-900 block">
                              পেমেন্ট ভেরিফিকেশন চলছে
                            </span>
                            <span className="text-[10px] text-amber-700 block">
                              এডমিন TrxID যাচাই করার পর ক্লাস আনলক হবে
                            </span>
                          </div>
                        ) : isRejected ? (
                          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-center space-y-0.5">
                            <span className="text-xs font-bold text-red-900 block">
                              পেমেন্ট গৃহীত হয়নি
                            </span>
                            <span className="text-[10px] text-red-700 block">
                              সঠিক তথ্য দিয়ে পুনরায় ভর্তি হোন
                            </span>
                          </div>
                        ) : (
                          <Link to={`/classroom/${course.id || course.course_id}`}>
                            <Button variant="primary" className="w-full font-bold text-xs" size="sm" rightIcon={<Play className="w-3.5 h-3.5" />}>
                              {progress > 0 ? 'ক্লাসরুম চালু করুন' : 'প্রথম ক্লাস শুরু করুন'}
                            </Button>
                          </Link>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 3: COURSE PROGRESS CHECKLIST                         */}
        {/* ======================================================== */}
        {activeTab === 'progress' && (
          <div className="space-y-6">
            {/* Course selector */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
              <span className="text-xs font-bold text-slate-700">কোর্স সিলেবাস ও প্রগ্রেস দেখুন:</span>
              <select
                value={selectedCourseForProgress}
                onChange={(e) => setSelectedCourseForProgress(e.target.value)}
                className="text-xs p-2.5 rounded-xl border border-slate-300 font-semibold text-slate-900 w-full sm:w-80"
              >
                {courses.map((c) => (
                  <option key={c.id || c.course_id} value={c.id || c.course_id}>
                    {c.title || c.course_title}
                  </option>
                ))}
              </select>
            </div>

            {loadingProgressDetail ? (
              <div className="py-12 text-center text-slate-400">
                <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-[#D62828]" />
                <span className="text-xs">প্রগ্রেস ডাটা লোড হচ্ছে...</span>
              </div>
            ) : courseProgressDetail ? (
              <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
                  <div>
                    <span className="text-[10px] font-bold text-[#D62828] uppercase">{courseProgressDetail.category}</span>
                    <h2 className="text-lg font-bold text-slate-900">{courseProgressDetail.course_title}</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      মোট {courseProgressDetail.total_lessons} টি ক্লাসের মধ্যে {courseProgressDetail.completed_lessons_count} টি সম্পন্ন হয়েছে
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-2xl font-black text-slate-900">{courseProgressDetail.percentage}%</span>
                    <span className="text-xs text-slate-500 block">সম্পূর্ণ</span>
                  </div>
                </div>

                {/* Checklist */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">ক্লাস তালিকা ও সমাপ্তি স্ট্যাটাস:</h4>
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
                    {courseProgressDetail.lessons.map((l) => (
                      <div key={l.id} className="p-3.5 flex items-center justify-between text-xs hover:bg-slate-50 transition">
                        <div className="flex items-center gap-3">
                          {l.completed ? (
                            <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xs flex-shrink-0">
                              ✓
                            </span>
                          ) : l.unlocked ? (
                            <span className="w-5 h-5 rounded-full bg-red-100 text-[#D62828] flex items-center justify-center text-xs flex-shrink-0">
                              ▶
                            </span>
                          ) : (
                            <Lock className="w-4 h-4 text-slate-300 flex-shrink-0" />
                          )}
                          <span className={l.completed ? 'font-semibold text-slate-900 line-through opacity-75' : 'font-semibold text-slate-800'}>
                            Class #{l.id}: {l.title}
                          </span>
                        </div>
                        <span className="text-slate-400 font-mono text-[11px]">{l.duration || '35:00'}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Certificate status */}
                {courseProgressDetail.certificate_eligible && (
                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-bold text-emerald-950 block">অভিনন্দন! আপনি কোর্সটি সফলভাবে সম্পন্ন করেছেন।</span>
                      <span className="text-emerald-800 text-[11px]">আপনার সার্টিফিকেট প্রস্তুত রয়েছে। সার্টিফিকেট আইডি: {courseProgressDetail.certificate_id}</span>
                    </div>
                    <Link to="/certificate">
                      <Button variant="primary" size="sm" className="font-bold">সার্টিফিকেট দেখুন</Button>
                    </Link>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 4: ORDERS & PAYMENT LEDGER                           */}
        {/* ======================================================== */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
              <div className="p-5 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-sm text-slate-900">অর্ডার ও পেমেন্ট হিস্ট্রি</h3>
                  <p className="text-xs text-slate-500">আপনার সাবমিট করা bKash/Nagad ট্রানজেকশন ও এনরোলমেন্ট স্ট্যাটাস</p>
                </div>
                <span className="text-xs text-slate-500 font-semibold">মোট {orders.length} টি অর্ডার</span>
              </div>

              {orders.length === 0 ? (
                <div className="p-12 text-center text-slate-400 space-y-2">
                  <CreditCard className="w-8 h-8 mx-auto opacity-50" />
                  <p className="text-xs font-semibold">এখনো কোনো পেমেন্ট রেকর্ড নেই।</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-100 text-slate-500 font-bold uppercase tracking-wider">
                      <tr>
                        <th className="p-3.5">অর্ডার নম্বর</th>
                        <th className="p-3.5">কোর্সের নাম</th>
                        <th className="p-3.5">টাকার পরিমাণ</th>
                        <th className="p-3.5">পেমেন্ট মেথড</th>
                        <th className="p-3.5">প্রেরকের নম্বর</th>
                        <th className="p-3.5">Transaction ID</th>
                        <th className="p-3.5">স্ট্যাটাস</th>
                        <th className="p-3.5">তারিখ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-800">
                      {orders.map((ord) => (
                        <tr key={ord.id} className="hover:bg-slate-50">
                          <td className="p-3.5 font-mono font-bold text-slate-900">{ord.order_number}</td>
                          <td className="p-3.5 font-semibold max-w-[200px] truncate">{ord.course_title}</td>
                          <td className="p-3.5 font-bold text-[#D62828]">৳{ord.amount}</td>
                          <td className="p-3.5 font-medium">{ord.payment_method || 'bKash/Nagad'}</td>
                          <td className="p-3.5 font-mono">{ord.sender_phone || '—'}</td>
                          <td className="p-3.5 font-mono font-bold text-slate-700 bg-slate-50 px-2 py-1 rounded w-fit">
                            {ord.transaction_id || '—'}
                          </td>
                          <td className="p-3.5">
                            <StatusBadge status={ord.status} size="sm" />
                          </td>
                          <td className="p-3.5 text-slate-400 font-mono text-[11px]">
                            {ord.created_at ? ord.created_at.split('T')[0] : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 5: CERTIFICATES                                      */}
        {/* ======================================================== */}
        {activeTab === 'certificates' && (
          <div className="space-y-4">
            <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6 shadow-sm">
              <div>
                <h3 className="font-bold text-base text-slate-900">ডিজিটাল ভেরিফায়েড সার্টিফিকেট</h3>
                <p className="text-xs text-slate-500 mt-0.5">কোর্সের সকল লেকচার সম্পন্ন করার পর অটোমেটিক সার্টিফিকেট জেনারেট হয়।</p>
              </div>

              {courses.filter(c => (c.progress || 0) === 100).length === 0 ? (
                <div className="py-12 text-center text-slate-400 space-y-2">
                  <Award className="w-10 h-10 mx-auto opacity-50 text-amber-500" />
                  <p className="text-xs font-semibold">আপনার এখনো কোনো কোর্স ১০০% সম্পন্ন হয়নি।</p>
                  <p className="text-[11px] text-slate-400">কোর্সের সবকটি ক্লাস শেষ করার সাথে সাথে সার্টিফিকেট আনলক হবে।</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {courses.filter(c => (c.progress || 0) === 100).map((c) => (
                    <div key={c.id || c.course_id} className="p-5 rounded-2xl border border-emerald-200 bg-emerald-50/50 space-y-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider">ভেরিফায়েড সার্টিফিকেট</span>
                          <h4 className="font-bold text-slate-900 text-sm mt-0.5">{c.title || c.course_title}</h4>
                        </div>
                        <Award className="w-6 h-6 text-emerald-600 flex-shrink-0" />
                      </div>
                      <div className="pt-2 flex items-center justify-between gap-2 text-xs">
                        <Button
                          variant="primary"
                          size="sm"
                          className="font-bold"
                          onClick={async () => {
                            try {
                              const res = await api.issueCertificate(c.course_id);
                              if (res.success && res.certificate) {
                                alert(`সার্টিফিকেট আইডি: ${res.certificate.certificate_id}\nভেরিফিকেশন পেজে এই আইডি দিয়ে যাচাই করতে পারবেন।`);
                                navigate('/certificate');
                              }
                            } catch (err: any) {
                              alert(err.message || 'সার্টিফিকেট ইস্যু করতে সমস্যা হয়েছে।');
                            }
                          }}
                        >
                          সার্টিফিকেট ইস্যু ও ভিউ
                        </Button>
                        <Link to="/certificate" className="text-emerald-800 font-semibold hover:underline">
                          ভেরিফাই →
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 6: NOTIFICATIONS                                     */}
        {/* ======================================================== */}
        {activeTab === 'notifications' && (
          <div className="space-y-4">
            <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-4 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h3 className="font-bold text-base text-slate-900">নোটিফিকেশন সেন্টার</h3>
                  <p className="text-xs text-slate-500">কোর্স অনুমোদন, পেমেন্ট স্ট্যাটাস এবং ঘোষণা সংক্রান্ত বার্তা</p>
                </div>
                {unreadNotifsCount > 0 && (
                  <button
                    onClick={handleMarkAllRead}
                    className="text-xs font-bold text-[#D62828] hover:underline"
                  >
                    সবগুলো পঠিত মার্ক করুন
                  </button>
                )}
              </div>

              {notifications.length === 0 ? (
                <div className="py-12 text-center text-slate-400 space-y-2">
                  <Bell className="w-8 h-8 mx-auto opacity-50" />
                  <p className="text-xs font-semibold">কোনো নতুন নোটিফিকেশন নেই।</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      onClick={() => handleMarkNotificationRead(n.id)}
                      className={`py-3.5 px-3 rounded-xl flex items-start justify-between gap-4 transition cursor-pointer ${!n.is_read ? 'bg-red-50/50' : 'hover:bg-slate-50'
                        }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          {!n.is_read && <span className="w-2 h-2 rounded-full bg-[#D62828]" />}
                          <h4 className="font-bold text-xs text-slate-900">{n.title}</h4>
                        </div>
                        <p className="text-xs text-slate-600">{n.message}</p>
                        <span className="text-[10px] text-slate-400 block pt-0.5">
                          {n.created_at ? new Date(n.created_at).toLocaleDateString() : '—'}
                        </span>
                      </div>
                      {n.link && (
                        <Link to={n.link} className="text-xs font-bold text-[#D62828] flex items-center gap-1">
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 7: PROFILE SETTINGS                                  */}
        {/* ======================================================== */}
        {activeTab === 'profile' && (
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-4 max-w-xl shadow-sm">
            <h3 className="font-bold text-base text-slate-900">ব্যক্তিগত প্রোফাইল তথ্য</h3>
            <p className="text-xs text-slate-500">আপনার নাম ও যোগাযোগের নম্বর আপডেট করুন।</p>

            {profileMsg && (
              <div className={`p-3 rounded-xl text-xs font-bold ${profileMsg.type === 'success' ? 'bg-emerald-50 text-emerald-900 border border-emerald-200' : 'bg-red-50 text-red-900 border border-red-200'
                }`}>
                {profileMsg.text}
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="space-y-4 pt-2">
              <Input
                label="পূর্ণ নাম"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <Input
                label="ইমেইল এড্রেস"
                value={user?.email || ''}
                disabled
              />
              <Input
                label="মোবাইল নম্বর"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="017XXXXXXXX"
              />
              <Button type="submit" variant="primary" isLoading={savingProfile}>
                প্রোফাইল সংরক্ষণ করুন
              </Button>
            </form>
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 8: CHANGE PASSWORD                                   */}
        {/* ======================================================== */}
        {activeTab === 'password' && (
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-4 max-w-xl shadow-sm">
            <h3 className="font-bold text-base text-slate-900">পাসওয়ার্ড পরিবর্তন</h3>
            <p className="text-xs text-slate-500">আপনার একাউন্টের নিরাপত্তার জন্য একটি শক্তিশালী পাসওয়ার্ড নির্ধারণ করুন।</p>

            {passMsg && (
              <div className={`p-3 rounded-xl text-xs font-bold ${passMsg.type === 'success' ? 'bg-emerald-50 text-emerald-900 border border-emerald-200' : 'bg-red-50 text-red-900 border border-red-200'
                }`}>
                {passMsg.text}
              </div>
            )}

            <form onSubmit={handleSavePassword} className="space-y-4 pt-2">
              <Input
                label="বর্তমান পাসওয়ার্ড"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
              <Input
                label="নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
              <Input
                label="নতুন পাসওয়ার্ড নিশ্চিত করুন"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
              <Button type="submit" variant="primary" isLoading={savingPass}>
                পাসওয়ার্ড পরিবর্তন করুন
              </Button>
            </form>
          </div>
        )}

      </div>
    </div>
  );
};
