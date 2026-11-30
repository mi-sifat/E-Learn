import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  Award,
  BookOpen,
  CheckCircle2,
  Eye,
  FileText,
  FolderPlus,
  GraduationCap,
  LayoutDashboard,
  Layers,
  LogOut,
  Menu,
  MessageSquare,
  Plus,
  Save,
  Star,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../services/api';
import { Course, CourseModule, Lesson, Resource, Review } from '../types';
import { StatCard } from '../components/dashboard/common/StatCard';
import { StatusBadge } from '../components/dashboard/common/StatusBadge';
import { SearchInput } from '../components/dashboard/common/SearchInput';
import { Button } from '../components/common/Button';
import { useToast } from '../components/common/Toast';

type InstructorSection = 'overview' | 'courses' | 'create' | 'curriculum' | 'students' | 'reviews';

export const InstructorDashboard: React.FC = () => {
  const { user, isAuthenticated, isInstructor, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [activeSection, setActiveSection] = useState<InstructorSection>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [courses, setCourses] = useState<(Course & { total_enrolled?: number })[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [studentSearch, setStudentSearch] = useState('');

  // Create Course State
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('Graphic Design');
  const [newLevel, setNewLevel] = useState('Beginner to Advanced');
  const [newDuration, setNewDuration] = useState('1.5 Months');
  const [newRegPrice, setNewRegPrice] = useState(3000);
  const [newDiscPrice, setNewDiscPrice] = useState(1999);
  const [newThumbnail, setNewThumbnail] = useState('assets/images/elearn-logo.png');
  const [newDescription, setNewDescription] = useState('');
  const [creatingCourse, setCreatingCourse] = useState(false);

  // Curriculum Builder State
  const [selectedCourseId, setSelectedCourseId] = useState<string>('');
  const [modules, setModules] = useState<CourseModule[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [savingCurriculum, setSavingCurriculum] = useState(false);

  // Add Module / Lesson inputs
  const [newModuleTitle, setNewModuleTitle] = useState('');
  const [targetModuleId, setTargetModuleId] = useState<string | number>('');
  const [newLessonTitle, setNewLessonTitle] = useState('');
  const [newLessonDuration, setNewLessonDuration] = useState('');
  const [newLessonVideo, setNewLessonVideo] = useState('');
  const [newLessonFreePreview, setNewLessonFreePreview] = useState(false);

  // Add Resource inputs
  const [newResTitle, setNewResTitle] = useState('');
  const [newResType, setNewResType] = useState('ZIP');
  const [newResSize, setNewResSize] = useState('');
  const [newResUrl, setNewResUrl] = useState('');

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/instructor/login');
      return;
    }
    if (!isInstructor && !isAdmin) {
      navigate('/dashboard');
      return;
    }
    loadAll();
  }, [isAuthenticated, isInstructor, isAdmin]);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [cRes, sRes, rRes] = await Promise.all([
        api.getInstructorCourses(),
        api.getInstructorStudents(),
        api.getInstructorReviews().catch(() => ({ success: false, reviews: [] })),
      ]);
      if (cRes.success) {
        setCourses(cRes.courses);
        if (cRes.courses.length > 0 && !selectedCourseId) {
          selectCourseForBuilder(cRes.courses[0]);
        }
      }
      if (sRes.success) setStudents(sRes.students);
      if (rRes.success) setReviews(rRes.reviews);
    } catch (err: any) {
      showToast(err.message || 'Failed to load instructor data.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const selectCourseForBuilder = (course: Course) => {
    setSelectedCourseId(course.id);
    const mods: CourseModule[] =
      Array.isArray(course.modules) && course.modules.length > 0
        ? JSON.parse(JSON.stringify(course.modules))
        : [
            {
              id: 'mod-1',
              title: 'Module 01: Core Curriculum',
              description: '',
              order: 1,
              is_published: true,
              lessons: Array.isArray(course.lessons) ? JSON.parse(JSON.stringify(course.lessons)) : [],
            },
          ];
    setModules(mods);
    setTargetModuleId(mods[0]?.id || 'mod-1');
    setResources(Array.isArray(course.resources) ? JSON.parse(JSON.stringify(course.resources)) : []);
  };

  const handleCreateCourse = async (submitForApproval: boolean) => {
    if (!newTitle.trim() || !newDescription.trim()) {
      showToast('Course title and description are required.', 'error');
      return;
    }
    setCreatingCourse(true);
    try {
      const res = await api.saveInstructorCourse({
        is_new: true,
        title: newTitle.trim(),
        category: newCategory,
        level: newLevel,
        duration: newDuration,
        regular_price: Number(newRegPrice),
        discount_price: Number(newDiscPrice),
        thumbnail: newThumbnail.trim() || 'assets/images/elearn-logo.png',
        description: newDescription.trim(),
        approval_status: submitForApproval ? 'pending' : 'draft',
      });
      if (res.success) {
        showToast(res.message, 'success');
        setNewTitle('');
        setNewDescription('');
        await loadAll();
        setActiveSection('courses');
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to create course.', 'error');
    } finally {
      setCreatingCourse(false);
    }
  };

  const handleAddModule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newModuleTitle.trim()) return;
    const newMod: CourseModule = {
      id: 'mod-' + Date.now(),
      title: newModuleTitle.trim(),
      description: '',
      order: modules.length + 1,
      is_published: true,
      lessons: [],
    };
    setModules([...modules, newMod]);
    setTargetModuleId(newMod.id);
    setNewModuleTitle('');
  };

  const handleDeleteModule = (modId: string | number) => {
    if (modules.length <= 1) {
      showToast('A course must have at least one module.', 'error');
      return;
    }
    setModules(modules.filter((m) => m.id !== modId));
  };

  const handleAddLesson = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLessonTitle.trim()) return;
    const allIds = modules.flatMap((m) => m.lessons.map((l) => l.id));
    const nextId = allIds.length > 0 ? Math.max(...allIds) + 1 : 1;

    const lesson: Lesson = {
      id: nextId,
      title: newLessonTitle.trim(),
      duration: newLessonDuration.trim() || '25:00',
      video_url:
        newLessonVideo.trim() ||
        'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
      is_free_preview: newLessonFreePreview,
      is_published: true,
    };

    setModules(
      modules.map((m) =>
        String(m.id) === String(targetModuleId)
          ? { ...m, lessons: [...m.lessons, lesson] }
          : m
      )
    );
    setNewLessonTitle('');
    setNewLessonDuration('');
    setNewLessonVideo('');
    setNewLessonFreePreview(false);
  };

  const handleToggleFreePreview = (modId: string | number, lessonId: number) => {
    setModules(
      modules.map((m) =>
        m.id === modId
          ? {
              ...m,
              lessons: m.lessons.map((l) =>
                l.id === lessonId ? { ...l, is_free_preview: !l.is_free_preview } : l
              ),
            }
          : m
      )
    );
  };

  const handleRemoveLesson = (modId: string | number, lessonId: number) => {
    setModules(
      modules.map((m) =>
        m.id === modId ? { ...m, lessons: m.lessons.filter((l) => l.id !== lessonId) } : m
      )
    );
  };

  const handleAddResource = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newResTitle.trim()) return;
    setResources([
      ...resources,
      {
        title: newResTitle.trim(),
        type: newResType,
        size: newResSize.trim() || '50 MB',
        url: newResUrl.trim() || 'https://drive.google.com/sample',
      },
    ]);
    setNewResTitle('');
    setNewResSize('');
    setNewResUrl('');
  };

  const handleSaveCurriculum = async () => {
    if (!selectedCourseId) return;
    setSavingCurriculum(true);
    try {
      const res = await api.saveInstructorCourse({
        id: selectedCourseId,
        modules,
        resources,
      });
      if (res.success) {
        showToast(res.message || 'Curriculum saved!', 'success');
        await loadAll();
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to save curriculum.', 'error');
    } finally {
      setSavingCurriculum(false);
    }
  };

  const filteredStudents = students.filter((s) => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      (s.name || '').toLowerCase().includes(q) ||
      (s.email || '').toLowerCase().includes(q) ||
      (s.course_title || '').toLowerCase().includes(q)
    );
  });

  const avgCompletion =
    students.length > 0
      ? Math.round(students.reduce((sum, s) => sum + (Number(s.progress) || 0), 0) / students.length)
      : 0;

  const navItems: Array<{ id: InstructorSection; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'courses', label: 'My Courses', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'create', label: 'Create Course', icon: <FolderPlus className="w-4 h-4" /> },
    { id: 'curriculum', label: 'Curriculum Builder', icon: <Layers className="w-4 h-4" /> },
    { id: 'students', label: 'My Students', icon: <Users className="w-4 h-4" /> },
    { id: 'reviews', label: 'Course Reviews', icon: <MessageSquare className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen flex bg-[#F8F8F8] text-[#171717]">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#171717] text-neutral-300 flex flex-col justify-between transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="h-16 px-5 flex items-center justify-between border-b border-neutral-800">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="bg-white px-2 py-1 rounded-lg">
                <img src="/assets/images/elearn-logo.png" alt="E_Learn" className="h-7 w-auto" />
              </div>
              <span className="text-xs font-extrabold text-white uppercase tracking-wider">
                Instructor
              </span>
            </Link>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden text-neutral-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="p-4 space-y-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveSection(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                  activeSection === item.id
                    ? 'bg-[#D62828] text-white'
                    : 'text-neutral-300 hover:bg-neutral-800 hover:text-white'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="p-4 border-t border-neutral-800 space-y-2">
          <div className="px-3 py-2 rounded-xl bg-neutral-800/70">
            <p className="text-xs font-bold text-white truncate">{user?.name}</p>
            <p className="text-[11px] text-neutral-400 truncate">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/');
            }}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold text-neutral-300 hover:bg-neutral-800 hover:text-white transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-neutral-200 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#171717] hover:bg-neutral-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base sm:text-lg font-extrabold text-[#171717]">
              {navItems.find((n) => n.id === activeSection)?.label}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-200 text-xs font-semibold text-neutral-700 hover:bg-neutral-100"
            >
              <span>Public Site</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </header>

        <main className="p-4 sm:p-8 space-y-6 max-w-6xl w-full mx-auto">
          {loading ? (
            <div className="py-20 flex justify-center">
              <div className="w-8 h-8 border-4 border-[#D62828] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <>
              {/* 1. OVERVIEW */}
              {activeSection === 'overview' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard
                      title="Assigned Courses"
                      value={courses.length}
                      icon={<BookOpen className="w-5 h-5 text-[#D62828]" />}
                    />
                    <StatCard
                      title="Active Students"
                      value={students.length}
                      icon={<Users className="w-5 h-5 text-emerald-600" />}
                    />
                    <StatCard
                      title="Avg. Completion"
                      value={`${avgCompletion}%`}
                      icon={<Award className="w-5 h-5 text-amber-600" />}
                    />
                    <StatCard
                      title="Course Reviews"
                      value={reviews.length}
                      icon={<Star className="w-5 h-5 text-blue-600" />}
                    />
                  </div>

                  <div className="bg-white rounded-2xl border border-neutral-200 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div>
                      <h2 className="text-base font-extrabold text-[#171717]">
                        Manage Curriculum &amp; New Courses
                      </h2>
                      <p className="text-xs text-neutral-500 mt-1">
                        Build structured modules, toggle free preview lessons, or submit a new course for admin review.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button variant="outline" size="sm" onClick={() => setActiveSection('curriculum')}>
                        Open Curriculum Builder
                      </Button>
                      <Button variant="primary" size="sm" onClick={() => setActiveSection('create')}>
                        + New Course
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* 2. MY COURSES */}
              {activeSection === 'courses' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {courses.map((course) => (
                    <div
                      key={course.id}
                      className="bg-white rounded-2xl border border-neutral-200 p-6 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold uppercase text-[#D62828]">
                            {course.category}
                          </span>
                          <StatusBadge
                            status={
                              course.is_published
                                ? 'Active'
                                : course.approval_status === 'pending'
                                ? 'Pending'
                                : 'Draft'
                            }
                          />
                        </div>
                        <h3 className="text-base font-extrabold text-[#171717]">{course.title}</h3>
                        <p className="text-xs text-neutral-500 line-clamp-2">{course.description}</p>
                        <div className="flex items-center gap-4 text-xs text-neutral-600 pt-2">
                          <span>{course.lessons_count || 0} Lessons</span>
                          <span>{course.total_enrolled || 0} Students</span>
                        </div>
                      </div>

                      <div className="pt-4 border-t border-neutral-100 flex items-center gap-2">
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => {
                            selectCourseForBuilder(course);
                            setActiveSection('curriculum');
                          }}
                        >
                          Edit Curriculum
                        </Button>
                        <Link to={`/classroom/${course.id}`}>
                          <Button variant="outline" size="sm" leftIcon={<Eye className="w-3.5 h-3.5" />}>
                            Classroom
                          </Button>
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* 3. CREATE COURSE */}
              {activeSection === 'create' && (
                <div className="bg-white rounded-2xl border border-neutral-200 p-6 sm:p-8 space-y-5 max-w-3xl">
                  <div>
                    <h2 className="text-lg font-extrabold text-[#171717]">Create a New Course</h2>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      Save as draft to build your syllabus first, or submit directly for Admin approval.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2 space-y-1">
                      <label className="block text-xs font-bold text-[#171717]">Course Title *</label>
                      <input
                        type="text"
                        value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                        placeholder="e.g. Complete Blender 3D Product Visualization"
                        className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-neutral-200 focus:outline-none focus:border-[#D62828]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-[#171717]">Category</label>
                      <input
                        type="text"
                        value={newCategory}
                        onChange={(e) => setNewCategory(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-neutral-200 focus:outline-none focus:border-[#D62828]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-[#171717]">Level</label>
                      <select
                        value={newLevel}
                        onChange={(e) => setNewLevel(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-neutral-200 focus:outline-none focus:border-[#D62828]"
                      >
                        <option>Beginner</option>
                        <option>Intermediate</option>
                        <option>Beginner to Advanced</option>
                        <option>Advanced</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-[#171717]">Suggested Regular Price (৳)</label>
                      <input
                        type="number"
                        value={newRegPrice}
                        onChange={(e) => setNewRegPrice(Number(e.target.value))}
                        className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-neutral-200 focus:outline-none focus:border-[#D62828]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-[#171717]">Suggested Discount Price (৳)</label>
                      <input
                        type="number"
                        value={newDiscPrice}
                        onChange={(e) => setNewDiscPrice(Number(e.target.value))}
                        className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-neutral-200 focus:outline-none focus:border-[#D62828]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-[#171717]">Duration</label>
                      <input
                        type="text"
                        value={newDuration}
                        onChange={(e) => setNewDuration(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-neutral-200 focus:outline-none focus:border-[#D62828]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-[#171717]">Thumbnail URL</label>
                      <input
                        type="text"
                        value={newThumbnail}
                        onChange={(e) => setNewThumbnail(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-neutral-200 focus:outline-none focus:border-[#D62828]"
                      />
                    </div>
                    <div className="sm:col-span-2 space-y-1">
                      <label className="block text-xs font-bold text-[#171717]">Description *</label>
                      <textarea
                        rows={4}
                        value={newDescription}
                        onChange={(e) => setNewDescription(e.target.value)}
                        placeholder="Describe what students will build and learn..."
                        className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-neutral-200 focus:outline-none focus:border-[#D62828]"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3 pt-2">
                    <Button
                      variant="outline"
                      isLoading={creatingCourse}
                      onClick={() => handleCreateCourse(false)}
                    >
                      Save as Draft
                    </Button>
                    <Button
                      variant="primary"
                      isLoading={creatingCourse}
                      onClick={() => handleCreateCourse(true)}
                    >
                      Submit for Admin Approval
                    </Button>
                  </div>
                </div>
              )}

              {/* 4. CURRICULUM BUILDER */}
              {activeSection === 'curriculum' && (
                <div className="space-y-6">
                  <div className="bg-white rounded-2xl border border-neutral-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex-1 max-w-md">
                      <label className="block text-xs font-bold text-neutral-500 mb-1">
                        Select Course to Edit
                      </label>
                      <select
                        value={selectedCourseId}
                        onChange={(e) => {
                          const c = courses.find((x) => x.id === e.target.value);
                          if (c) selectCourseForBuilder(c);
                        }}
                        className="w-full px-3.5 py-2 text-sm font-bold rounded-xl border border-neutral-200 bg-[#F8F8F8]"
                      >
                        {courses.map((c) => (
                          <option key={c.id} value={c.id}>{c.title}</option>
                        ))}
                      </select>
                    </div>

                    <Button
                      variant="primary"
                      isLoading={savingCurriculum}
                      onClick={handleSaveCurriculum}
                      leftIcon={<Save className="w-4 h-4" />}
                    >
                      Save Curriculum Changes
                    </Button>
                  </div>

                  {/* Add Module */}
                  <form onSubmit={handleAddModule} className="bg-white rounded-2xl border border-neutral-200 p-5 flex gap-3">
                    <input
                      type="text"
                      value={newModuleTitle}
                      onChange={(e) => setNewModuleTitle(e.target.value)}
                      placeholder="New Module Title (e.g. Module 02: Advanced Color Grading)"
                      className="flex-1 px-3.5 py-2 text-sm rounded-xl border border-neutral-200 bg-[#F8F8F8] focus:bg-white focus:outline-none focus:border-[#D62828]"
                    />
                    <Button type="submit" variant="outline" size="sm" leftIcon={<Plus className="w-4 h-4" />}>
                      Add Module
                    </Button>
                  </form>

                  {/* Add Lesson */}
                  <form onSubmit={handleAddLesson} className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-3">
                    <h3 className="text-sm font-extrabold text-[#171717]">Add Lesson to Module</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <select
                        value={targetModuleId}
                        onChange={(e) => setTargetModuleId(e.target.value)}
                        className="px-3 py-2 text-xs font-bold rounded-xl border border-neutral-200 bg-[#F8F8F8]"
                      >
                        {modules.map((m) => (
                          <option key={m.id} value={m.id}>{m.title}</option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={newLessonTitle}
                        onChange={(e) => setNewLessonTitle(e.target.value)}
                        placeholder="Lesson Title *"
                        className="px-3 py-2 text-xs rounded-xl border border-neutral-200 bg-[#F8F8F8]"
                      />
                      <input
                        type="text"
                        value={newLessonDuration}
                        onChange={(e) => setNewLessonDuration(e.target.value)}
                        placeholder="Duration (e.g. 25:00)"
                        className="px-3 py-2 text-xs rounded-xl border border-neutral-200 bg-[#F8F8F8]"
                      />
                      <input
                        type="text"
                        value={newLessonVideo}
                        onChange={(e) => setNewLessonVideo(e.target.value)}
                        placeholder="Video URL (MP4 / YouTube)"
                        className="px-3 py-2 text-xs rounded-xl border border-neutral-200 bg-[#F8F8F8]"
                      />
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-neutral-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={newLessonFreePreview}
                          onChange={(e) => setNewLessonFreePreview(e.target.checked)}
                          className="rounded border-neutral-300 text-[#D62828]"
                        />
                        <span>Enable as Free Preview Lesson</span>
                      </label>
                      <Button type="submit" variant="primary" size="sm" leftIcon={<Plus className="w-4 h-4" />}>
                        Add Lesson
                      </Button>
                    </div>
                  </form>

                  {/* Modules & Lessons List */}
                  <div className="space-y-4">
                    {modules.map((mod) => (
                      <div key={mod.id} className="bg-white rounded-2xl border border-neutral-200 overflow-hidden">
                        <div className="px-5 py-3.5 bg-[#F8F8F8] border-b border-neutral-200 flex items-center justify-between">
                          <h4 className="text-sm font-extrabold text-[#171717]">{mod.title}</h4>
                          <button
                            type="button"
                            onClick={() => handleDeleteModule(mod.id)}
                            className="text-xs font-bold text-red-600 hover:underline inline-flex items-center gap-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Remove Module
                          </button>
                        </div>

                        <div className="divide-y divide-neutral-100">
                          {mod.lessons.length === 0 ? (
                            <p className="p-4 text-xs text-neutral-400">No lessons in this module yet.</p>
                          ) : (
                            mod.lessons.map((l, idx) => (
                              <div key={l.id} className="px-5 py-3 flex items-center justify-between gap-4">
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-[#171717] truncate">
                                    {idx + 1}. {l.title}
                                  </p>
                                  <p className="text-[11px] text-neutral-500">{l.duration}</p>
                                </div>
                                <div className="flex items-center gap-3 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => handleToggleFreePreview(mod.id, l.id)}
                                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                                      l.is_free_preview
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                        : 'bg-neutral-100 text-neutral-500 border-neutral-200'
                                    }`}
                                  >
                                    {l.is_free_preview ? 'Free Preview' : 'Locked'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveLesson(mod.id, l.id)}
                                    className="text-neutral-400 hover:text-[#D62828]"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Resources */}
                  <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-4">
                    <h3 className="text-sm font-extrabold text-[#171717]">Downloadable Resources</h3>
                    <form onSubmit={handleAddResource} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <input
                        type="text"
                        value={newResTitle}
                        onChange={(e) => setNewResTitle(e.target.value)}
                        placeholder="Resource Title"
                        className="px-3 py-2 text-xs rounded-xl border border-neutral-200 bg-[#F8F8F8]"
                      />
                      <select
                        value={newResType}
                        onChange={(e) => setNewResType(e.target.value)}
                        className="px-3 py-2 text-xs rounded-xl border border-neutral-200 bg-[#F8F8F8]"
                      >
                        <option>ZIP</option>
                        <option>PDF</option>
                        <option>PSD</option>
                        <option>LINK</option>
                      </select>
                      <input
                        type="text"
                        value={newResSize}
                        onChange={(e) => setNewResSize(e.target.value)}
                        placeholder="Size (e.g. 120 MB)"
                        className="px-3 py-2 text-xs rounded-xl border border-neutral-200 bg-[#F8F8F8]"
                      />
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={newResUrl}
                          onChange={(e) => setNewResUrl(e.target.value)}
                          placeholder="File / Drive URL"
                          className="flex-1 px-3 py-2 text-xs rounded-xl border border-neutral-200 bg-[#F8F8F8]"
                        />
                        <Button type="submit" variant="outline" size="sm">Add</Button>
                      </div>
                    </form>
                    <div className="space-y-2">
                      {resources.map((r, i) => (
                        <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-[#F8F8F8] text-xs">
                          <span className="font-semibold text-[#171717] inline-flex items-center gap-2">
                            <FileText className="w-4 h-4 text-[#D62828]" />
                            {r.title} ({r.type} • {r.size})
                          </span>
                          <button
                            type="button"
                            onClick={() => setResources(resources.filter((_, idx) => idx !== i))}
                            className="text-neutral-400 hover:text-[#D62828]"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* 5. MY STUDENTS */}
              {activeSection === 'students' && (
                <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <h2 className="text-base font-extrabold text-[#171717]">
                      Enrolled Students ({filteredStudents.length})
                    </h2>
                    <SearchInput
                      value={studentSearch}
                      onChange={setStudentSearch}
                      placeholder="Search students or courses..."
                    />
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-neutral-200 text-neutral-500 uppercase">
                          <th className="py-3 px-3">Student</th>
                          <th className="py-3 px-3">Course</th>
                          <th className="py-3 px-3">Completed</th>
                          <th className="py-3 px-3">Progress</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-100">
                        {filteredStudents.map((s) => (
                          <tr key={s.id} className="hover:bg-neutral-50">
                            <td className="py-3 px-3">
                              <p className="font-bold text-[#171717]">{s.name}</p>
                              <p className="text-neutral-500">{s.email}</p>
                            </td>
                            <td className="py-3 px-3 font-medium text-neutral-700">{s.course_title}</td>
                            <td className="py-3 px-3 text-neutral-600">
                              {s.completed_lessons} / {s.total_lessons}
                            </td>
                            <td className="py-3 px-3">
                              <div className="flex items-center gap-2">
                                <div className="w-24 h-2 bg-neutral-200 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-[#D62828]"
                                    style={{ width: `${s.progress}%` }}
                                  />
                                </div>
                                <span className="font-bold text-[#171717]">{s.progress}%</span>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 6. REVIEWS */}
              {activeSection === 'reviews' && (
                <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-4">
                  <h2 className="text-base font-extrabold text-[#171717]">
                    Course Reviews ({reviews.length})
                  </h2>
                  {reviews.length === 0 ? (
                    <p className="text-sm text-neutral-500">No student reviews on your courses yet.</p>
                  ) : (
                    <div className="space-y-3">
                      {reviews.map((r) => (
                        <div key={r.id} className="p-4 rounded-xl bg-[#F8F8F8] border border-neutral-200 space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-bold text-[#171717]">{r.name}</span>
                            <span className="text-xs font-bold text-amber-600 inline-flex items-center gap-1">
                              <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                              {r.rating}/5
                            </span>
                          </div>
                          <p className="text-xs text-[#D62828] font-semibold">{r.course_title}</p>
                          <p className="text-sm text-neutral-700">{r.comment}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
};

export default InstructorDashboard;
