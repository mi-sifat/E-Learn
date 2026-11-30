import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  ListVideo,
  Lock,
  Play,
  PlayCircle,
  Save,
  Shield,
  X,
} from 'lucide-react';
import { Course, CourseModule, Lesson, Resource } from '../types';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/common/Button';
import { useToast } from '../components/common/Toast';

function getYoutubeEmbedUrl(url?: string | null): string | null {
  if (!url) return null;
  const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
  return match ? `https://www.youtube.com/embed/${match[1]}` : null;
}

export const Classroom: React.FC = () => {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();
  const { isAuthenticated, isAdmin, isLoading: authLoading } = useAuth();
  const { showToast } = useToast();

  const [course, setCourse] = useState<Course | null>(null);
  const [currentLesson, setCurrentLesson] = useState<Lesson | null>(null);
  const [unlockedLessons, setUnlockedLessons] = useState<number[]>([1]);
  const [completedLessons, setCompletedLessons] = useState<number[]>([]);
  const [openModules, setOpenModules] = useState<Record<string | number, boolean>>({});
  const [activeTab, setActiveTab] = useState<'resources' | 'notes'>('resources');
  const [notes, setNotes] = useState<string>('');
  const [savingNote, setSavingNote] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [completing, setCompleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate(`/login?redirect=/classroom/${courseId}`);
    }
  }, [authLoading, isAuthenticated, courseId, navigate]);

  const loadNoteForLesson = async (cId: string, lessonId: number) => {
    setLastSavedAt(null);
    try {
      const res = await api.getLessonNote(cId, lessonId);
      if (res.success && res.note) {
        setNotes(res.note.content || '');
        if (res.note.updated_at) setLastSavedAt(res.note.updated_at);
      } else {
        setNotes('');
      }
    } catch {
      setNotes('');
    }
  };

  useEffect(() => {
    async function fetchClassroomContent() {
      if (!courseId) return;
      setLoading(true);
      setErrorMsg(null);

      try {
        const res = await api.accessClassroom(courseId);
        if (res.success && res.course) {
          setCourse(res.course);
          const unlocked = res.enrollment?.unlocked_lessons || [1];
          const completed = res.enrollment?.completed_lessons || [];
          setUnlockedLessons(unlocked);
          setCompletedLessons(completed);

          const mods = res.course.modules || [];
          if (mods.length > 0) {
            const initialOpen: Record<string | number, boolean> = {};
            mods.forEach((m) => (initialOpen[m.id] = true));
            setOpenModules(initialOpen);
          }

          const lessons = res.course.lessons || [];
          if (lessons.length > 0) {
            const firstIncomplete = lessons.find((l) => !completed.includes(l.id) && !l.is_locked);
            const initialLesson = firstIncomplete || lessons.find((l) => unlocked.includes(l.id)) || lessons[0];
            setCurrentLesson(initialLesson);
            loadNoteForLesson(courseId, initialLesson.id);
          }
        } else {
          setErrorMsg(res.message || 'Access to this course was denied.');
        }
      } catch (err: any) {
        setErrorMsg(err.message || 'Unable to load course content.');
      } finally {
        setLoading(false);
      }
    }

    if (isAuthenticated) {
      fetchClassroomContent();
    }
  }, [courseId, isAuthenticated]);

  const allLessons: Lesson[] = useMemo(() => course?.lessons || [], [course]);
  const modules: CourseModule[] = useMemo(() => {
    if (course?.modules && course.modules.length > 0) return course.modules;
    return [{ id: 'mod-all', title: 'Course Lessons', lessons: allLessons }];
  }, [course, allLessons]);

  const handleSelectLesson = (lesson: Lesson) => {
    const isUnlocked =
      isAdmin || !lesson.is_locked || unlockedLessons.includes(lesson.id) || lesson.id === 1;
    if (!isUnlocked) {
      showToast('Complete the previous lesson to unlock this one.', 'info');
      return;
    }
    setCurrentLesson(lesson);
    setMobileSidebarOpen(false);
    if (courseId) loadNoteForLesson(courseId, lesson.id);
  };

  const handleSaveNote = async () => {
    if (!courseId || !currentLesson) return;
    setSavingNote(true);
    try {
      const res = await api.saveLessonNote(courseId, currentLesson.id, notes);
      if (res.success) {
        setLastSavedAt(res.note?.updated_at || new Date().toISOString());
        showToast('Lesson note saved to your account.', 'success');
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to save note.', 'error');
    } finally {
      setSavingNote(false);
    }
  };

  const handleCompleteLesson = async () => {
    if (!courseId || !currentLesson) return;
    setCompleting(true);
    try {
      const res = await api.completeLesson(courseId, currentLesson.id);
      if (res.success) {
        setUnlockedLessons(res.unlocked_lessons);
        setCompletedLessons(res.completed_lessons);
        showToast('Lesson marked as completed!', 'success');

        const currentIdx = allLessons.findIndex((l) => l.id === currentLesson.id);
        if (currentIdx !== -1 && currentIdx + 1 < allLessons.length) {
          const next = allLessons[currentIdx + 1];
          setTimeout(() => handleSelectLesson({ ...next, is_locked: false }), 500);
        }
      }
    } catch (err: any) {
      showToast(err.message || 'Could not update progress.', 'error');
    } finally {
      setCompleting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#171717] text-white">
        <div className="w-9 h-9 border-4 border-[#D62828] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (errorMsg || !course) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8F8F8] px-4 text-center space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-red-50 text-[#D62828] flex items-center justify-center border border-red-200">
          <Shield className="w-8 h-8" />
        </div>
        <div className="max-w-md space-y-2">
          <h2 className="text-xl font-extrabold text-[#171717]">Classroom Access Restricted</h2>
          <p className="text-sm text-neutral-600">{errorMsg}</p>
        </div>
        <div className="flex flex-wrap gap-3 justify-center">
          <Link to="/dashboard">
            <Button variant="primary">Go to Dashboard</Button>
          </Link>
          <Link to={`/course/${courseId}`}>
            <Button variant="outline">Course Details</Button>
          </Link>
        </div>
      </div>
    );
  }

  const currentIdx = currentLesson ? allLessons.findIndex((l) => l.id === currentLesson.id) : -1;
  const prevLesson = currentIdx > 0 ? allLessons[currentIdx - 1] : null;
  const nextLesson = currentIdx >= 0 && currentIdx + 1 < allLessons.length ? allLessons[currentIdx + 1] : null;

  const progressPct =
    allLessons.length > 0 ? Math.round((completedLessons.length / allLessons.length) * 100) : 0;
  const isCurrentCompleted = currentLesson ? completedLessons.includes(currentLesson.id) : false;
  const youtubeEmbed = getYoutubeEmbedUrl(currentLesson?.video_url || currentLesson?.videoUrl);

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-white border-l border-neutral-200">
      <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between bg-[#F8F8F8]">
        <div>
          <h2 className="text-sm font-extrabold text-[#171717]">Course Curriculum</h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            {completedLessons.length} of {allLessons.length} lessons completed ({progressPct}%)
          </p>
        </div>
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-200"
          aria-label="Close syllabus"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto divide-y divide-neutral-200">
        {modules.map((mod) => {
          const isOpen = openModules[mod.id] !== false;
          return (
            <div key={mod.id}>
              <button
                type="button"
                onClick={() => setOpenModules((p) => ({ ...p, [mod.id]: !isOpen }))}
                className="w-full px-4 py-3.5 bg-neutral-50 hover:bg-neutral-100 flex items-center justify-between text-left transition-colors"
              >
                <span className="text-xs font-extrabold text-[#171717] uppercase tracking-wide">
                  {mod.title}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-neutral-500 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {isOpen && (
                <div className="divide-y divide-neutral-100">
                  {(mod.lessons || []).map((lesson, idx) => {
                    const isCompleted = completedLessons.includes(lesson.id);
                    const isActive = currentLesson?.id === lesson.id;
                    const isUnlocked =
                      isAdmin || !lesson.is_locked || unlockedLessons.includes(lesson.id) || lesson.id === 1;

                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={() => handleSelectLesson(lesson)}
                        disabled={!isUnlocked}
                        className={`w-full px-4 py-3 text-left flex items-start gap-3 transition-colors ${
                          isActive
                            ? 'bg-red-50/90 border-l-4 border-[#D62828]'
                            : isUnlocked
                            ? 'hover:bg-neutral-50'
                            : 'opacity-50 cursor-not-allowed bg-neutral-50/50'
                        }`}
                      >
                        <div className="mt-0.5 shrink-0">
                          {isCompleted ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          ) : !isUnlocked ? (
                            <Lock className="w-4 h-4 text-neutral-400" />
                          ) : isActive ? (
                            <Play className="w-4 h-4 text-[#D62828] fill-[#D62828]" />
                          ) : (
                            <PlayCircle className="w-4 h-4 text-neutral-500" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p
                            className={`text-xs font-semibold leading-snug ${
                              isActive ? 'text-[#D62828]' : 'text-[#171717]'
                            }`}
                          >
                            {idx + 1}. {lesson.title}
                          </p>
                          <p className="text-[11px] text-neutral-500 mt-0.5">
                            {lesson.duration || 'Video'}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F8F8]">
      {/* Top Classroom Header */}
      <header className="h-16 bg-[#171717] text-white border-b border-neutral-800 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold transition-colors shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Dashboard</span>
          </Link>
          <h1 className="text-sm sm:text-base font-bold truncate">{course.title}</h1>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden md:flex items-center gap-2.5">
            <div className="w-28 h-2 bg-neutral-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#D62828] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <span className="text-xs font-bold text-neutral-300">{progressPct}%</span>
          </div>

          <button
            type="button"
            onClick={() => setMobileSidebarOpen(true)}
            className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#D62828] text-xs font-bold"
          >
            <ListVideo className="w-4 h-4" />
            <span>Syllabus</span>
          </button>
        </div>
      </header>

      {/* Main Split Area */}
      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Left Video & Tabs Area */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 space-y-6 max-w-5xl mx-auto w-full">
          {/* Video Player */}
          <div className="aspect-video bg-[#171717] rounded-2xl overflow-hidden shadow-lg border border-neutral-800">
            {youtubeEmbed ? (
              <iframe
                src={youtubeEmbed}
                title={currentLesson?.title || 'Lesson Video'}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <video
                key={currentLesson?.id}
                src={currentLesson?.video_url || currentLesson?.videoUrl || ''}
                controls
                className="w-full h-full object-contain"
              />
            )}
          </div>

          {/* Lesson Controls Bar */}
          <div className="bg-white rounded-2xl border border-neutral-200 p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#D62828]">
                Lesson {currentIdx + 1} of {allLessons.length}
              </span>
              <h2 className="text-lg sm:text-xl font-extrabold text-[#171717]">
                {currentLesson?.title || 'Select a lesson'}
              </h2>
              {(currentLesson?.description || currentLesson?.summary) && (
                <p className="text-xs sm:text-sm text-neutral-600">
                  {currentLesson.description || currentLesson.summary}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Button
                variant="outline"
                size="sm"
                disabled={!prevLesson}
                onClick={() => prevLesson && handleSelectLesson(prevLesson)}
                leftIcon={<ChevronLeft className="w-4 h-4" />}
              >
                Previous
              </Button>

              <Button
                variant={isCurrentCompleted ? 'outline' : 'primary'}
                size="sm"
                isLoading={completing}
                onClick={handleCompleteLesson}
                leftIcon={<CheckCircle2 className="w-4 h-4" />}
                className={
                  isCurrentCompleted
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                    : 'bg-[#D62828] hover:bg-[#b81f1f]'
                }
              >
                {isCurrentCompleted ? 'Completed' : 'Mark as Complete'}
              </Button>

              <Button
                variant="outline"
                size="sm"
                disabled={!nextLesson || (!isAdmin && nextLesson.is_locked && !unlockedLessons.includes(nextLesson.id))}
                onClick={() => nextLesson && handleSelectLesson(nextLesson)}
                rightIcon={<ChevronRight className="w-4 h-4" />}
              >
                Next
              </Button>
            </div>
          </div>

          {/* Resources & Persistent Notes Tabs */}
          <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden">
            <div className="flex border-b border-neutral-200 bg-[#F8F8F8]">
              <button
                type="button"
                onClick={() => setActiveTab('resources')}
                className={`px-6 py-3.5 text-xs sm:text-sm font-bold border-b-2 transition-colors ${
                  activeTab === 'resources'
                    ? 'border-[#D62828] text-[#D62828] bg-white'
                    : 'border-transparent text-neutral-600 hover:text-[#171717]'
                }`}
              >
                Downloadable Resources ({course.resources?.length || 0})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('notes')}
                className={`px-6 py-3.5 text-xs sm:text-sm font-bold border-b-2 transition-colors ${
                  activeTab === 'notes'
                    ? 'border-[#D62828] text-[#D62828] bg-white'
                    : 'border-transparent text-neutral-600 hover:text-[#171717]'
                }`}
              >
                Personal Lesson Notes
              </button>
            </div>

            <div className="p-5 sm:p-6">
              {activeTab === 'resources' ? (
                Array.isArray(course.resources) && course.resources.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {course.resources.map((res: Resource, i: number) => (
                      <a
                        key={i}
                        href={res.url || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between gap-3 p-4 rounded-xl bg-[#F8F8F8] hover:bg-neutral-100 border border-neutral-200 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <FileText className="w-5 h-5 text-[#D62828] shrink-0" />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#171717] truncate">
                              {res.title || res.name}
                            </p>
                            <p className="text-[11px] text-neutral-500">
                              {res.type} • {res.size}
                            </p>
                          </div>
                        </div>
                        {res.url ? (
                          <ExternalLink className="w-4 h-4 text-neutral-500 shrink-0" />
                        ) : (
                          <Download className="w-4 h-4 text-neutral-400 shrink-0" />
                        )}
                      </a>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-neutral-500">No downloadable resources attached to this course.</p>
                )
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-neutral-500">
                    <span>Notes are saved securely to your account for this lesson.</span>
                    {lastSavedAt && (
                      <span>Last saved: {new Date(lastSavedAt).toLocaleTimeString()}</span>
                    )}
                  </div>
                  <textarea
                    rows={5}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Write key timestamps, commands, or reminders for this lesson..."
                    className="w-full p-4 text-sm rounded-xl border border-neutral-200 bg-[#F8F8F8] focus:bg-white focus:outline-none focus:border-[#D62828]"
                  />
                  <div className="flex justify-end">
                    <Button
                      variant="primary"
                      size="sm"
                      isLoading={savingNote}
                      onClick={handleSaveNote}
                      leftIcon={<Save className="w-4 h-4" />}
                    >
                      Save Note
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </main>

        {/* Desktop Syllabus Sidebar */}
        <aside className="hidden lg:block w-80 xl:w-96 shrink-0 h-[calc(100vh-64px)] sticky top-16">
          {renderSidebarContent()}
        </aside>
      </div>

      {/* Mobile Syllabus Drawer */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex justify-end bg-black/60">
          <div className="w-80 max-w-full h-full">{renderSidebarContent()}</div>
        </div>
      )}
    </div>
  );
};

export default Classroom;
