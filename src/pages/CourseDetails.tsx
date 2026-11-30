import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle,
  ChevronDown,
  Clock,
  Download,
  FileText,
  Globe,
  Lock,
  Play,
  PlayCircle,
  ShieldCheck,
  Star,
  Tag,
  Users,
} from 'lucide-react';
import { Course, Order, PlatformSettings, Review } from '../types';
import { api, PublicInstructor } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/common/Button';
import { Modal } from '../components/common/Modal';
import { CourseCard } from '../components/courses/CourseCard';
import { useToast } from '../components/common/Toast';

export const CourseDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, isAuthenticated, isAdmin } = useAuth();
  const { showToast } = useToast();

  const [course, setCourse] = useState<Course | null>(null);
  const [instructorProfile, setInstructorProfile] = useState<PublicInstructor | null>(null);
  const [relatedCourses, setRelatedCourses] = useState<Course[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [settings, setSettings] = useState<PlatformSettings>({});
  const [loading, setLoading] = useState(true);
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);

  // Accordion states
  const [openModules, setOpenModules] = useState<Record<string | number, boolean>>({ 'mod-1': true });
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  // Free Preview Modal
  const [previewLesson, setPreviewLesson] = useState<{
    id: number;
    title: string;
    duration?: string;
    description?: string;
    video_url: string;
  } | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);

  // Coupon state
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discount_amount: number;
    final_price: number;
  } | null>(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  // Checkout Modal State
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'bKash' | 'Nagad'>('bKash');
  const [sslEnabled, setSslEnabled] = useState(false);
  const [initiatingSsl, setInitiatingSsl] = useState(false);
  const [transactionId, setTransactionId] = useState('');
  const [senderPhone, setSenderPhone] = useState('');
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [paymentSubmittedSuccess, setPaymentSubmittedSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Review form state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    let mounted = true;
    async function loadData() {
      if (!id) return;
      setLoading(true);
      try {
        const [cRes, allRes, revRes, setRes, pmRes, instRes] = await Promise.all([
          api.getCourseById(id),
          api.getCourses().catch(() => ({ success: false, courses: [] })),
          api.getReviews().catch(() => ({ success: false, reviews: [] })),
          api.getSettings().catch(() => ({ success: false, settings: {} })),
          api.getPaymentMethods().catch(() => ({ success: false, sslcommerz: { enabled: false } })),
          api.getPublicInstructors().catch(() => ({ success: false, instructors: [] })),
        ]);
        if (!mounted) return;
        if (pmRes?.success && pmRes.sslcommerz?.enabled) {
          setSslEnabled(true);
        }

        if (cRes.success && cRes.course) {
          setCourse(cRes.course);
          if (instRes?.success && Array.isArray(instRes.instructors)) {
            const matched = instRes.instructors.find(
              (inst) =>
                (cRes.course.instructor_id && inst.id === cRes.course.instructor_id) ||
                (cRes.course.instructor && inst.name.toLowerCase() === cRes.course.instructor.toLowerCase())
            );
            if (matched) setInstructorProfile(matched);
          }
          if (Array.isArray(cRes.course.modules) && cRes.course.modules.length > 0) {
            setOpenModules({ [cRes.course.modules[0].id]: true });
          }
          if (allRes.success && Array.isArray(allRes.courses)) {
            const rel = allRes.courses
              .filter((c) => c.id !== cRes.course.id)
              .sort((a, b) => {
                const aSameCat = a.category === cRes.course.category ? 1 : 0;
                const bSameCat = b.category === cRes.course.category ? 1 : 0;
                return bSameCat - aSameCat;
              })
              .slice(0, 3);
            setRelatedCourses(rel);
          }
        }
        if (revRes.success && Array.isArray(revRes.reviews)) {
          setReviews(revRes.reviews.filter((r) => r.course_id === id || r.course_id === 'general'));
        }
        if (setRes.success && setRes.settings) {
          setSettings(setRes.settings);
        }
      } catch (err) {
        console.warn('Failed to load course details:', err);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadData();
    return () => {
      mounted = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center py-24 min-h-[60vh]">
        <div className="w-8 h-8 border-4 border-[#D62828] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center py-24 text-center px-4 space-y-4 min-h-[60vh]">
        <AlertCircle className="w-12 h-12 text-neutral-400" />
        <h2 className="text-xl font-bold text-[#171717]">কোর্সটি খুঁজে পাওয়া যায়নি</h2>
        <p className="text-sm text-neutral-500">আপনার অনুরোধকৃত কোর্সটি সরিয়ে নেওয়া হয়েছে অথবা ইউআরএল ভুল হতে পারে।</p>
        <Link to="/courses">
          <Button variant="outline">সব কোর্স দেখুন</Button>
        </Link>
      </div>
    );
  }

  const isEnrolled = (user?.enrolled_courses || []).includes(course.id) || isAdmin;
  const basePrice = Number(course.discount_price ?? course.regular_price ?? 0);
  const regularPrice = Number(course.regular_price) || 0;
  const finalPrice = appliedCoupon ? appliedCoupon.final_price : basePrice;
  const hasDiscount = regularPrice > finalPrice && finalPrice > 0;
  const discountPercent = hasDiscount ? Math.round(((regularPrice - finalPrice) / regularPrice) * 100) : 0;

  const modules =
    Array.isArray(course.modules) && course.modules.length > 0
      ? course.modules
      : [
          {
            id: 'mod-1',
            title: 'Course Curriculum',
            description: 'Complete structured lessons',
            lessons: course.lessons || [],
          },
        ];

  const totalLessonsCount = modules.reduce((acc, m) => acc + (m.lessons?.length || 0), 0);

  const handleOpenPreview = async (lessonId: number) => {
    setLoadingPreview(true);
    try {
      const res = await api.getFreePreviewLesson(course.id, lessonId);
      if (res.success && res.lesson) {
        setPreviewLesson(res.lesson);
      } else {
        showToast(res.message || 'Unable to load preview.', 'error');
      }
    } catch (err: any) {
      showToast(err.message || 'This lesson requires enrollment.', 'error');
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    setApplyingCoupon(true);
    try {
      const res = await api.applyCoupon(couponCode.trim(), course.id);
      if (res.success && res.coupon) {
        setAppliedCoupon({
          code: res.coupon.code,
          discount_amount: res.coupon.discount_amount,
          final_price: res.coupon.final_price,
        });
        showToast(res.message || 'Coupon applied!', 'success');
      } else {
        showToast('Invalid or expired coupon code.', 'error');
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to apply coupon.', 'error');
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleEnrollClick = async () => {
    if (!isAuthenticated) {
      navigate(`/login?redirect=${encodeURIComponent(`/course/${course.id}`)}`);
      return;
    }
    if (isEnrolled) {
      navigate(`/classroom/${course.id}`);
      return;
    }

    setErrorMessage(null);
    setPaymentSubmittedSuccess(false);

    try {
      const res = await api.createOrder({ course_id: course.id });
      if (res.success && res.order) {
        setActiveOrder(res.order);
        setSenderPhone(user?.phone || '');
        setTransactionId('');
        setShowCheckoutModal(true);
      } else {
        setErrorMessage(res.message || 'অর্ডার শুরু করতে সমস্যা হয়েছে।');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'নেটওয়ার্ক সমস্যা। আবার চেষ্টা করুন।');
    }
  };

  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrder) return;
    if (!senderPhone.trim() || !transactionId.trim()) {
      setErrorMessage('প্রেরকের মোবাইল নম্বর এবং Transaction ID আবশ্যক!');
      return;
    }

    setSubmittingPayment(true);
    setErrorMessage(null);
    try {
      const res = await api.submitPayment({
        order_id: activeOrder.id,
        payment_method: paymentMethod,
        sender_phone: senderPhone.trim(),
        transaction_id: transactionId.trim(),
      });

      if (res.success) {
        setPaymentSubmittedSuccess(true);
        showToast('Payment details submitted for admin verification.', 'success');
      } else {
        setErrorMessage(res.message || 'পেমেন্ট সাবমিট করতে সমস্যা হয়েছে।');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'সার্ভারে কানেক্ট করা যাচ্ছে না।');
    } finally {
      setSubmittingPayment(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate(`/login?redirect=${encodeURIComponent(`/course/${course.id}`)}`);
      return;
    }
    if (reviewComment.trim().length < 5) {
      showToast('Please write at least 5 characters for your review.', 'error');
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await api.addReview({
        course_id: course.id,
        course_title: course.title,
        rating: reviewRating,
        comment: reviewComment.trim(),
      });
      if (res.success) {
        setReviewComment('');
        showToast(res.message || 'Review submitted for approval.', 'success');
      }
    } catch (err: any) {
      showToast(err.message || 'Could not submit review.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const paymentNumber =
    paymentMethod === 'bKash'
      ? settings.bkash_number || '01700-000000'
      : settings.nagad_number || '01800-000000';

  return (
    <div className="flex-1 bg-[#F8F8F8] min-h-screen">
      {/* ============ 1. COURSE HERO HEADER ============ */}
      <section className="bg-[#171717] text-white py-12 border-b border-neutral-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <div className="flex items-center gap-2 text-xs text-neutral-400 font-medium">
            <Link to="/" className="hover:text-white transition-colors">Home</Link>
            <span>/</span>
            <Link to="/courses" className="hover:text-white transition-colors">Courses</Link>
            <span>/</span>
            <span className="text-[#D62828] font-semibold">{course.category}</span>
          </div>

          <div className="max-w-3xl space-y-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#D62828] text-white">
                {course.category}
              </span>
              {course.badge && (
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-white/10 text-neutral-200 border border-white/15">
                  {course.badge}
                </span>
              )}
              {course.level && (
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-white/5 text-neutral-300 border border-white/10">
                  {course.level}
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight">
              {course.title}
            </h1>

            <p className="text-sm sm:text-base text-neutral-300 leading-relaxed">
              {course.short_description || course.description}
            </p>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm text-neutral-300 pt-2">
              <span className="font-semibold text-white">
                Instructor: <span className="text-red-300">{course.instructor || 'E_Learn Mentor'}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-amber-400 font-semibold">
                <Star className="w-4 h-4 fill-amber-400" />
                {course.rating || 4.9} ({reviews.length} reviews)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[#D62828]" />
                {course.students || 0} Students Enrolled
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-[#D62828]" />
                {course.duration}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Globe className="w-4 h-4 text-neutral-400" />
                {course.language || 'Bangla'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ============ 2. MAIN TWO-COLUMN CONTENT + STICKY CARD ============ */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column (8 cols) */}
          <div className="lg:col-span-8 space-y-8">
            {/* Full Description & Highlights (when short_description or highlights exist) */}
            {(course.short_description || (Array.isArray(course.highlights) && course.highlights.length > 0)) && (
              <div className="bg-white rounded-2xl border border-neutral-200 p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-extrabold text-[#171717]">Course Overview</h2>
                <p className="text-sm text-neutral-700 leading-relaxed whitespace-pre-line">
                  {course.description}
                </p>
                {Array.isArray(course.highlights) && course.highlights.length > 0 && (
                  <div className="pt-3 border-t border-neutral-100 space-y-2">
                    <h3 className="text-sm font-bold text-[#171717]">Course Highlights</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {course.highlights.map((hl, idx) => (
                        <div key={idx} className="flex items-start gap-2 text-sm text-neutral-700">
                          <Check className="w-4 h-4 text-[#D62828] shrink-0 mt-0.5" />
                          <span>{hl}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Additional Course Images */}
            {Array.isArray(course.gallery_images) && course.gallery_images.length > 0 && (
              <div className="bg-white rounded-2xl border border-neutral-200 p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-extrabold text-[#171717]">Course Preview Gallery</h2>
                <div className={`grid gap-4 ${course.gallery_images.length === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`}>
                  {course.gallery_images.map((imgUrl, idx) => (
                    <div key={idx} className="aspect-video rounded-xl overflow-hidden border border-neutral-200 bg-neutral-100">
                      <img src={imgUrl} alt={`${course.title} preview ${idx + 1}`} className="w-full h-full object-cover" />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Tools & Software Covered */}
            {Array.isArray(course.tools) && course.tools.length > 0 && (
              <div className="bg-white rounded-2xl border border-neutral-200 p-6 sm:p-8 space-y-3">
                <h2 className="text-xl font-extrabold text-[#171717]">Tools &amp; Software Covered</h2>
                <div className="flex flex-wrap gap-2">
                  {course.tools.map((tool, idx) => (
                    <span
                      key={idx}
                      className="px-3.5 py-1.5 rounded-full bg-neutral-100 border border-neutral-200 text-xs font-bold text-[#171717]"
                    >
                      {tool}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Who This Course Is For */}
            {Array.isArray(course.target_audience) && course.target_audience.length > 0 && (
              <div className="bg-white rounded-2xl border border-neutral-200 p-6 sm:p-8 space-y-3">
                <h2 className="text-xl font-extrabold text-[#171717]">Who This Course Is For</h2>
                <ul className="space-y-2 text-sm text-neutral-700 list-disc pl-5">
                  {course.target_audience.map((aud, idx) => (
                    <li key={idx}>{aud}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Meet Your Instructor */}
            {(instructorProfile || course.instructor) && (
              <div className="bg-white rounded-2xl border border-neutral-200 p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-extrabold text-[#171717]">Meet Your Instructor</h2>
                <div className="flex flex-col sm:flex-row items-start gap-4">
                  <img
                    src={instructorProfile?.avatar || '/assets/images/elearn-logo.png'}
                    alt={instructorProfile?.name || course.instructor || 'Instructor'}
                    className="w-16 h-16 rounded-2xl object-cover border border-neutral-200 bg-neutral-100 shrink-0"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = '/assets/images/elearn-logo.png';
                    }}
                  />
                  <div className="space-y-1.5">
                    <h3 className="text-base font-bold text-[#171717]">
                      {instructorProfile?.name || course.instructor}
                    </h3>
                    {instructorProfile?.designation && (
                      <p className="text-xs font-semibold text-[#D62828]">{instructorProfile.designation}</p>
                    )}
                    {instructorProfile?.bio && (
                      <p className="text-sm text-neutral-600 leading-relaxed">{instructorProfile.bio}</p>
                    )}
                    {Array.isArray(instructorProfile?.expertise) && instructorProfile.expertise.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {instructorProfile.expertise.map((skill, sIdx) => (
                          <span key={sIdx} className="px-2.5 py-0.5 rounded-md bg-neutral-100 text-[11px] font-semibold text-neutral-700">
                            {skill}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Learning Objectives */}
            {Array.isArray(course.objectives) && course.objectives.length > 0 && (
              <div className="bg-white rounded-2xl border border-neutral-200 p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-extrabold text-[#171717]">What You Will Learn</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {course.objectives.map((obj, idx) => (
                    <div key={idx} className="flex items-start gap-2.5 text-sm text-neutral-700">
                      <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{obj}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Requirements */}
            {Array.isArray(course.requirements) && course.requirements.length > 0 && (
              <div className="bg-white rounded-2xl border border-neutral-200 p-6 sm:p-8 space-y-3">
                <h2 className="text-xl font-extrabold text-[#171717]">Requirements</h2>
                <ul className="space-y-2 text-sm text-neutral-700 list-disc pl-5">
                  {course.requirements.map((req, idx) => (
                    <li key={idx}>{req}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Structured Module & Lesson Curriculum Accordion */}
            <div className="bg-white rounded-2xl border border-neutral-200 p-6 sm:p-8 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-xl font-extrabold text-[#171717]">Course Curriculum</h2>
                  <p className="text-xs text-neutral-500 mt-1">
                    {modules.length} {modules.length === 1 ? 'Module' : 'Modules'} • {totalLessonsCount} Lessons
                  </p>
                </div>
                <span className="text-xs font-semibold text-[#D62828] bg-red-50 px-3 py-1 rounded-full border border-red-200">
                  Free Preview Available
                </span>
              </div>

              <div className="space-y-3">
                {modules.map((mod) => {
                  const isOpen = !!openModules[mod.id];
                  return (
                    <div key={mod.id} className="rounded-xl border border-neutral-200 overflow-hidden">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenModules((prev) => ({ ...prev, [mod.id]: !prev[mod.id] }))
                        }
                        className="w-full px-5 py-4 bg-[#F8F8F8] hover:bg-neutral-100 flex items-center justify-between gap-4 text-left transition-colors"
                      >
                        <div>
                          <h3 className="text-sm font-bold text-[#171717]">{mod.title}</h3>
                          {mod.description && (
                            <p className="text-xs text-neutral-500 mt-0.5">{mod.description}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-xs font-semibold text-neutral-500">
                            {mod.lessons?.length || 0} Lessons
                          </span>
                          <ChevronDown
                            className={`w-4 h-4 text-neutral-500 transition-transform ${
                              isOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </div>
                      </button>

                      {isOpen && (
                        <div className="divide-y divide-neutral-100 bg-white">
                          {(mod.lessons || []).map((lesson, idx) => {
                            const isPreview = Boolean(lesson.is_free_preview);
                            return (
                              <div
                                key={lesson.id}
                                className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-neutral-50/70 transition-colors"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <div
                                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                                      isEnrolled || isPreview
                                        ? 'bg-red-50 text-[#D62828]'
                                        : 'bg-neutral-100 text-neutral-400'
                                    }`}
                                  >
                                    {isEnrolled || isPreview ? (
                                      <PlayCircle className="w-4 h-4" />
                                    ) : (
                                      <Lock className="w-4 h-4" />
                                    )}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="text-sm font-semibold text-[#171717] truncate">
                                      {idx + 1}. {lesson.title}
                                    </p>
                                    <p className="text-xs text-neutral-500">{lesson.duration || 'Video Lesson'}</p>
                                  </div>
                                </div>

                                <div className="shrink-0">
                                  {isEnrolled ? (
                                    <Link
                                      to={`/classroom/${course.id}`}
                                      className="text-xs font-bold text-[#D62828] hover:underline"
                                    >
                                      Watch
                                    </Link>
                                  ) : isPreview ? (
                                    <button
                                      type="button"
                                      disabled={loadingPreview}
                                      onClick={() => handleOpenPreview(lesson.id)}
                                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#D62828] hover:bg-[#b81f1f] text-white text-xs font-bold transition-colors"
                                    >
                                      <Play className="w-3 h-3" />
                                      <span>Preview</span>
                                    </button>
                                  ) : (
                                    <span className="text-xs font-medium text-neutral-400 inline-flex items-center gap-1">
                                      <Lock className="w-3 h-3" />
                                      Locked
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Downloadable Resources Preview */}
            {Array.isArray(course.resources) && course.resources.length > 0 && (
              <div className="bg-white rounded-2xl border border-neutral-200 p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-extrabold text-[#171717]">Included Resources &amp; Assets</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {course.resources.map((res, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#F8F8F8] border border-neutral-200"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <FileText className="w-5 h-5 text-[#D62828] shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#171717] truncate">{res.title}</p>
                          <p className="text-[11px] text-neutral-500">
                            {res.type} • {res.size}
                          </p>
                        </div>
                      </div>
                      {isEnrolled ? (
                        <Link to={`/classroom/${course.id}`} className="text-xs font-bold text-[#D62828]">
                          <Download className="w-4 h-4" />
                        </Link>
                      ) : (
                        <Lock className="w-4 h-4 text-neutral-400 shrink-0" />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Course FAQ */}
            {Array.isArray(course.course_faq) && course.course_faq.length > 0 && (
              <div className="bg-white rounded-2xl border border-neutral-200 p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-extrabold text-[#171717]">Course FAQs</h2>
                <div className="space-y-2.5">
                  {course.course_faq.map((item, idx) => {
                    const isOpen = openFaqIdx === idx;
                    return (
                      <div key={idx} className="rounded-xl border border-neutral-200 overflow-hidden">
                        <button
                          type="button"
                          onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                          className="w-full px-4 py-3.5 text-left flex items-center justify-between gap-3 text-sm font-bold text-[#171717] hover:bg-neutral-50"
                        >
                          <span>{item.q}</span>
                          <ChevronDown
                            className={`w-4 h-4 text-neutral-500 shrink-0 transition-transform ${
                              isOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                        {isOpen && (
                          <div className="px-4 pb-4 pt-2 text-sm text-neutral-600 border-t border-neutral-100">
                            {item.a}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Student Reviews + Submit Review */}
            <div className="bg-white rounded-2xl border border-neutral-200 p-6 sm:p-8 space-y-6">
              <h2 className="text-xl font-extrabold text-[#171717]">
                Student Reviews ({reviews.length})
              </h2>

              {reviews.length > 0 ? (
                <div className="space-y-4">
                  {reviews.map((rev) => (
                    <div key={rev.id} className="p-4 rounded-xl bg-[#F8F8F8] border border-neutral-200/80 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-[#171717]">{rev.name}</span>
                        <div className="flex items-center gap-0.5 text-amber-500">
                          {Array.from({ length: Math.max(1, Math.min(5, Math.round(rev.rating || 5))) }).map(
                            (_, i) => (
                              <Star key={i} className="w-3.5 h-3.5 fill-amber-500" />
                            )
                          )}
                        </div>
                      </div>
                      <p className="text-sm text-neutral-700">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-neutral-500">No approved reviews for this course yet.</p>
              )}

              {/* Submit Review Form */}
              <form onSubmit={handleSubmitReview} className="pt-5 border-t border-neutral-200 space-y-3">
                <h3 className="text-sm font-bold text-[#171717]">Leave a Course Review</h3>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-neutral-600">Rating:</span>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      className="p-1"
                      aria-label={`Rate ${star} stars`}
                    >
                      <Star
                        className={`w-5 h-5 ${
                          star <= reviewRating ? 'fill-amber-500 text-amber-500' : 'text-neutral-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <textarea
                  rows={3}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder={
                    isAuthenticated
                      ? 'Share your learning experience with this course...'
                      : 'Sign in to submit a verified review...'
                  }
                  className="w-full px-4 py-2.5 text-sm rounded-xl border border-neutral-200 bg-[#F8F8F8] focus:bg-white focus:outline-none focus:border-[#D62828]"
                />
                <Button type="submit" variant="primary" size="sm" isLoading={submittingReview}>
                  Submit Review
                </Button>
              </form>
            </div>
          </div>

          {/* Right Column (4 cols): Sticky Purchase Card */}
          <aside className="lg:col-span-4 lg:sticky lg:top-[96px] self-start z-10">
            <div className="bg-white rounded-2xl border border-neutral-200 shadow-md overflow-hidden p-6 space-y-5">
              <div className="aspect-video rounded-xl overflow-hidden bg-neutral-100 border border-neutral-100 relative group">
                <img
                  src={course.thumbnail || '/assets/images/elearn-logo.png'}
                  alt={course.title}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = '/assets/images/elearn-logo.png';
                  }}
                />
                {(course.promo_video_url || (modules[0]?.lessons?.[0]?.is_free_preview !== false && modules[0]?.lessons?.[0])) && (
                  <button
                    type="button"
                    onClick={() => {
                      if (course.promo_video_url) {
                        setPreviewLesson({
                          id: 0,
                          title: `${course.title} — Course Intro`,
                          duration: 'Intro',
                          description: course.short_description || course.description,
                          video_url: course.promo_video_url,
                        });
                      } else if (modules[0]?.lessons?.[0]) {
                        handleOpenPreview(modules[0].lessons[0].id);
                      }
                    }}
                    className="absolute inset-0 bg-black/35 group-hover:bg-black/50 transition-colors flex flex-col items-center justify-center gap-2 text-white"
                  >
                    <span className="w-12 h-12 rounded-full bg-[#D62828] flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform">
                      <Play className="w-5 h-5 fill-white ml-0.5" />
                    </span>
                    <span className="text-xs font-bold tracking-wide bg-black/60 px-3 py-1 rounded-full">
                      Watch Free Preview
                    </span>
                  </button>
                )}
              </div>

              {/* Price Display */}
              <div className="space-y-1">
                <div className="flex items-baseline gap-2.5 flex-wrap">
                  <span className="text-3xl font-extrabold text-[#171717]">
                    {finalPrice === 0 ? 'Free' : `৳${finalPrice.toLocaleString('en-US')}`}
                  </span>
                  {hasDiscount && (
                    <>
                      <span className="text-sm text-neutral-400 line-through">
                        ৳{regularPrice.toLocaleString('en-US')}
                      </span>
                      <span className="px-2 py-0.5 rounded text-xs font-bold bg-red-50 text-[#D62828]">
                        {discountPercent}% OFF
                      </span>
                    </>
                  )}
                </div>
                {appliedCoupon && (
                  <p className="text-xs font-semibold text-emerald-700">
                    Coupon <strong>{appliedCoupon.code}</strong> applied (-৳{appliedCoupon.discount_amount})
                  </p>
                )}
              </div>

              {/* Coupon Input */}
              {!isEnrolled && basePrice > 0 && (
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value)}
                      placeholder="Coupon code"
                      className="w-full pl-8 pr-3 py-2 text-xs font-semibold uppercase rounded-lg border border-neutral-200 bg-[#F8F8F8] focus:bg-white focus:outline-none focus:border-[#D62828]"
                    />
                  </div>
                  <Button type="submit" variant="outline" size="sm" isLoading={applyingCoupon}>
                    Apply
                  </Button>
                </form>
              )}

              {errorMessage && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                  {errorMessage}
                </div>
              )}

              {/* Primary Action CTA */}
              <Button
                variant="primary"
                size="lg"
                className="w-full justify-center bg-[#D62828] hover:bg-[#b81f1f]"
                onClick={handleEnrollClick}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                {isEnrolled ? 'Go to Classroom' : 'Buy Now / Enroll'}
              </Button>

              {/* Course Features */}
              <ul className="space-y-2.5 pt-4 border-t border-neutral-100 text-xs text-neutral-600 font-medium">
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-[#D62828] shrink-0" />
                  <span>{totalLessonsCount} Structured HD Video Lessons</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-[#D62828] shrink-0" />
                  <span>{course.access_duration || 'Lifetime Access'}</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-[#D62828] shrink-0" />
                  <span>Downloadable Project Files &amp; Resources</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-[#D62828] shrink-0" />
                  <span>Verifiable Digital Completion Certificate</span>
                </li>
              </ul>
            </div>
          </aside>
        </div>

        {/* ============ 3. RELATED COURSES ============ */}
        {relatedCourses.length > 0 && (
          <section className="mt-16 pt-12 border-t border-neutral-200 space-y-6">
            <h2 className="text-2xl font-extrabold text-[#171717]">Related Courses</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {relatedCourses.map((rel) => (
                <CourseCard key={rel.id} course={rel} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* ============ FREE PREVIEW VIDEO MODAL ============ */}
      <Modal
        isOpen={!!previewLesson}
        onClose={() => setPreviewLesson(null)}
        title={previewLesson ? `Free Preview: ${previewLesson.title}` : ''}
        subtitle={previewLesson?.duration ? `Duration: ${previewLesson.duration}` : undefined}
        maxWidthClass="max-w-3xl"
      >
        {previewLesson && (
          <div className="space-y-4">
            <div className="aspect-video bg-[#171717] rounded-xl overflow-hidden">
              <video
                src={previewLesson.video_url}
                controls
                autoPlay
                className="w-full h-full object-contain"
              />
            </div>
            {previewLesson.description && (
              <p className="text-sm text-neutral-600">{previewLesson.description}</p>
            )}
            <div className="flex items-center justify-between pt-2 border-t border-neutral-100">
              <span className="text-xs text-neutral-500">
                Want full access to all {totalLessonsCount} lessons?
              </span>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setPreviewLesson(null);
                  handleEnrollClick();
                }}
              >
                Enroll in Full Course
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* ============ MANUAL BKASH / NAGAD CHECKOUT MODAL ============ */}
      <Modal
        isOpen={showCheckoutModal}
        onClose={() => setShowCheckoutModal(false)}
        title="Course Enrollment & Payment"
        subtitle={course.title}
        maxWidthClass="max-w-lg"
      >
        {paymentSubmittedSuccess ? (
          <div className="text-center space-y-4 py-4">
            <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle className="w-8 h-8" />
            </div>
            <h4 className="text-lg font-extrabold text-[#171717]">
              Payment Submitted for Verification!
            </h4>
            <p className="text-sm text-neutral-600">
              Your order (<strong>{activeOrder?.order_number}</strong>) is now{' '}
              <strong>Under Review</strong>. Once verified by Admin, your course access will activate automatically.
            </p>
            <div className="pt-2 flex justify-center gap-3">
              <Button variant="primary" onClick={() => navigate('/dashboard')}>
                Go to Dashboard
              </Button>
              <Button variant="outline" onClick={() => setShowCheckoutModal(false)}>
                Close
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleConfirmPayment} className="space-y-4">
            <div className="p-4 rounded-xl bg-[#F8F8F8] border border-neutral-200 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-neutral-500">Order Reference:</span>
                <strong className="font-mono text-[#171717]">{activeOrder?.order_number}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Amount Payable:</span>
                <strong className="text-base text-[#D62828]">৳{finalPrice.toLocaleString('en-US')}</strong>
              </div>
            </div>

            {sslEnabled && (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-900">Instant Online Payment (Recommended)</span>
                  <span className="text-[10px] font-bold uppercase bg-emerald-600 text-white px-2 py-0.5 rounded">Auto-Unlock</span>
                </div>
                <p className="text-xs text-emerald-800">
                  Pay securely via bKash, Nagad, Rocket, or Visa/Mastercard. Enrollment activates immediately after verified payment.
                </p>
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  className="w-full justify-center bg-emerald-600 hover:bg-emerald-700"
                  isLoading={initiatingSsl}
                  onClick={async () => {
                    if (!course) return;
                    setInitiatingSsl(true);
                    setErrorMessage(null);
                    try {
                      const res = await api.initSslCommerzPayment(course.id, appliedCoupon?.code);
                      if (res.success && res.gatewayUrl) {
                        window.location.href = res.gatewayUrl;
                      } else {
                        setErrorMessage(res.message || 'Failed to launch payment gateway.');
                      }
                    } catch (err: any) {
                      setErrorMessage(err.message || 'Payment initialization failed.');
                    } finally {
                      setInitiatingSsl(false);
                    }
                  }}
                >
                  Pay Now &amp; Unlock Instantly (৳{finalPrice.toLocaleString('en-US')})
                </Button>
              </div>
            )}

            <div className="space-y-2">
              <label className="block text-xs font-bold text-[#171717]">Select Payment Method</label>
              <div className="grid grid-cols-2 gap-3">
                {(['bKash', 'Nagad'] as const).map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={`py-2.5 rounded-xl border text-sm font-bold transition-colors ${
                      paymentMethod === method
                        ? 'border-[#D62828] bg-red-50 text-[#D62828]'
                        : 'border-neutral-200 bg-white text-neutral-700'
                    }`}
                  >
                    {method}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
              <p className="font-bold">Send Money Instructions ({paymentMethod}):</p>
              <p>
                Send <strong>৳{finalPrice.toLocaleString('en-US')}</strong> to{' '}
                <strong className="font-mono text-sm">{paymentNumber}</strong> (Personal Send Money) and enter your Transaction ID below.
              </p>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#171717]">Sender Mobile Number</label>
              <input
                type="text"
                required
                value={senderPhone}
                onChange={(e) => setSenderPhone(e.target.value)}
                placeholder="01XXXXXXXXX"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-neutral-200 focus:outline-none focus:border-[#D62828]"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#171717]">Transaction ID (TrxID)</label>
              <input
                type="text"
                required
                value={transactionId}
                onChange={(e) => setTransactionId(e.target.value)}
                placeholder="e.g. 9K7A2B1C4D"
                className="w-full px-3.5 py-2.5 text-sm font-mono uppercase rounded-xl border border-neutral-200 focus:outline-none focus:border-[#D62828]"
              />
            </div>

            {errorMessage && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                {errorMessage}
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={submittingPayment}
              className="w-full justify-center bg-[#D62828] hover:bg-[#b81f1f]"
            >
              Submit Payment Details
            </Button>
          </form>
        )}
      </Modal>
    </div>
  );
};

export default CourseDetails;
