import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Crown,
  GraduationCap,
  Layers,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
} from 'lucide-react';
import {
  Category,
  CMSContent,
  Course,
  MembershipPlan,
  Review,
} from '../types';
import { api, PublicInstructor, PublicStats } from '../services/api';
import { CourseCard } from '../components/courses/CourseCard';
import { CourseCardSkeleton } from '../components/common/Skeleton';

const HIGHLIGHT_ICONS: Record<string, React.ReactNode> = {
  Layers: <Layers className="w-6 h-6 text-[#D62828]" />,
  Users: <Users className="w-6 h-6 text-[#D62828]" />,
  Award: <Award className="w-6 h-6 text-[#D62828]" />,
  ShieldCheck: <ShieldCheck className="w-6 h-6 text-[#D62828]" />,
  BookOpen: <BookOpen className="w-6 h-6 text-[#D62828]" />,
  Sparkles: <Sparkles className="w-6 h-6 text-[#D62828]" />,
};

export const Home: React.FC = () => {
  const [cms, setCms] = useState<CMSContent | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [instructors, setInstructors] = useState<PublicInstructor[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [memberships, setMemberships] = useState<MembershipPlan[]>([]);
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [loading, setLoading] = useState(true);

  // Hero Slider State (infinite forward loop with cloned first slide)
  const [activeSlide, setActiveSlide] = useState(0);
  const [sliderTransition, setSliderTransition] = useState(true);
  const [sliderPaused, setSliderPaused] = useState(false);

  // Course Filter Tab
  const [selectedCategory, setSelectedCategory] = useState('all');

  // Review Carousel State
  const [reviewIndex, setReviewIndex] = useState(0);
  const [reviewsPaused, setReviewsPaused] = useState(false);

  // Membership Billing Toggle
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');

  // FAQ Accordion State
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    let mounted = true;
    async function loadHomeData() {
      try {
        const [cmsRes, cRes, catRes, instRes, rRes, mRes, sRes] = await Promise.all([
          api.getCmsContent().catch(() => ({ success: false, content: null })),
          api.getCourses().catch(() => ({ success: false, courses: [] })),
          api.getCategories().catch(() => ({ success: false, categories: [] })),
          api.getPublicInstructors().catch(() => ({ success: false, instructors: [] })),
          api.getReviews().catch(() => ({ success: false, reviews: [] })),
          api.getMemberships().catch(() => ({ success: false, plans: [] })),
          api.getStats().catch(() => ({ success: false, stats: null })),
        ]);
        if (!mounted) return;

        if (cmsRes.success && cmsRes.content) setCms(cmsRes.content);
        if (cRes.success && Array.isArray(cRes.courses)) setCourses(cRes.courses);
        if (catRes.success && Array.isArray(catRes.categories)) setCategories(catRes.categories);
        if (instRes.success && Array.isArray(instRes.instructors)) setInstructors(instRes.instructors);
        if (rRes.success && Array.isArray(rRes.reviews)) setReviews(rRes.reviews);
        if (mRes.success && Array.isArray(mRes.plans)) setMemberships(mRes.plans);
        if (sRes.success && sRes.stats) setStats(sRes.stats);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadHomeData();
    return () => {
      mounted = false;
    };
  }, []);

  const activeBanners = (cms?.banners || [])
    .filter((b) => b.is_active !== false)
    .sort((a, b) => (a.order || 0) - (b.order || 0));

  // Respect prefers-reduced-motion for auto-sliding
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    if (prefersReducedMotion || sliderPaused || activeBanners.length <= 1) return;
    const timer = setInterval(() => {
      setSliderTransition(true);
      setActiveSlide((prev) => (prev >= activeBanners.length ? 1 : prev + 1));
    }, 6000);
    return () => clearInterval(timer);
  }, [activeBanners.length, sliderPaused, prefersReducedMotion]);

  const sliderSlides = activeBanners.length > 1 ? [...activeBanners, activeBanners[0]] : activeBanners;
  const activeDotIndex = activeBanners.length > 0 ? activeSlide % activeBanners.length : 0;

  const handleNextSlide = () => {
    if (activeBanners.length <= 1) return;
    setSliderTransition(true);
    setActiveSlide((prev) => (prev >= activeBanners.length ? 1 : prev + 1));
  };

  const handlePrevSlide = () => {
    if (activeBanners.length <= 1) return;
    if (activeSlide <= 0) {
      setSliderTransition(false);
      setActiveSlide(activeBanners.length);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setSliderTransition(true);
          setActiveSlide(activeBanners.length - 1);
        });
      });
    } else {
      setSliderTransition(true);
      setActiveSlide((prev) => prev - 1);
    }
  };

  useEffect(() => {
    if (prefersReducedMotion || reviewsPaused || reviews.length <= 1) return;
    const timer = setInterval(() => {
      setReviewIndex((prev) => (prev + 1) % reviews.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [reviews.length, reviewsPaused, prefersReducedMotion]);

  // Featured Courses
  const featuredIds = cms?.featured_course_ids || [];
  const baseFeaturedCourses =
    featuredIds.length > 0
      ? featuredIds
        .map((id) => courses.find((c) => c.id === id))
        .filter((c): c is Course => Boolean(c))
      : courses;

  const displayedCourses = (baseFeaturedCourses.length > 0 ? baseFeaturedCourses : courses)
    .filter((c) => selectedCategory === 'all' || c.category === selectedCategory)
    .slice(0, 6);

  const uniqueCourseCategories = Array.from(new Set(courses.map((c) => c.category).filter(Boolean)));

  // Platform Stats Mapping (100% Real DB Values)
  const statDefinitions: Record<string, { label: string; value: number | string; icon: React.ReactNode }> = {
    totalStudents: {
      label: 'Registered Students',
      value: stats ? stats.totalStudents.toLocaleString('en-US') : '—',
      icon: <Users className="w-5 h-5 text-[#D62828]" />,
    },
    publishedCourses: {
      label: 'Published Courses',
      value: stats ? stats.publishedCourses.toLocaleString('en-US') : '—',
      icon: <BookOpen className="w-5 h-5 text-[#D62828]" />,
    },
    activeInstructors: {
      label: 'Active Instructors',
      value: stats ? stats.activeInstructors.toLocaleString('en-US') : '—',
      icon: <GraduationCap className="w-5 h-5 text-[#D62828]" />,
    },
    activeEnrollments: {
      label: 'Active Enrollments',
      value: stats ? stats.activeEnrollments.toLocaleString('en-US') : '—',
      icon: <Layers className="w-5 h-5 text-[#D62828]" />,
    },
    completedCourses: {
      label: 'Completed Courses',
      value: stats ? stats.completedCourses.toLocaleString('en-US') : '—',
      icon: <Check className="w-5 h-5 text-[#D62828]" />,
    },
    certificatesIssued: {
      label: 'Certificates Issued',
      value: stats ? stats.certificatesIssued.toLocaleString('en-US') : '—',
      icon: <Award className="w-5 h-5 text-[#D62828]" />,
    },
  };

  const visibleStatKeys =
    cms?.visible_stats && cms.visible_stats.length > 0
      ? cms.visible_stats
      : ['totalStudents', 'publishedCourses', 'activeInstructors', 'activeEnrollments'];

  const activeHighlights = (cms?.highlights || [])
    .filter((h) => h.is_active !== false)
    .sort((a, b) => (a.order || 0) - (b.order || 0));

  const featuredInstructorIds = cms?.featured_instructor_ids || [];
  const displayedInstructors =
    featuredInstructorIds.length > 0
      ? instructors.filter((inst) => featuredInstructorIds.includes(inst.id))
      : instructors;

  const activeFaqs = (cms?.faq || []).filter((f) => f.is_active !== false);

  const visibleCategories = categories
    .filter((c) => c.is_visible !== false)
    .sort((a, b) => (a.order || 0) - (b.order || 0));

  const getCategoryFallbackImage = (cat: Category) => {
    if (cat.image_url) return cat.image_url;
    const key = (cat.slug || cat.name || '').toLowerCase();
    if (key.includes('arch') || key.includes('bim') || key.includes('cad')) {
      return 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?w=800&auto=format&fit=crop&q=80';
    }
    if (key.includes('video')) {
      return 'https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?w=800&auto=format&fit=crop&q=80';
    }
    if (key.includes('motion') || key.includes('3d')) {
      return 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=800&auto=format&fit=crop&q=80';
    }
    if (key.includes('software')) {
      return 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800&auto=format&fit=crop&q=80';
    }
    if (key.includes('ai')) {
      return 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800&auto=format&fit=crop&q=80';
    }
    return 'https://images.unsplash.com/photo-1626785774573-4b799315345d?w=800&auto=format&fit=crop&q=80';
  };

  return (
    <div className="bg-[#F8F8F8] text-[#171717]">
      {/* ============ 1. DYNAMIC HERO IMAGE SLIDER ============ */}
      <section
        className="relative bg-[#171717] text-white overflow-hidden"
        onMouseEnter={() => setSliderPaused(true)}
        onMouseLeave={() => setSliderPaused(false)}
        aria-label="Featured platform banners"
      >
        {activeBanners.length > 0 ? (
          <div className="relative overflow-hidden">
            <div
              onTransitionEnd={() => {
                if (activeBanners.length > 1 && activeSlide === activeBanners.length) {
                  setSliderTransition(false);
                  setActiveSlide(0);
                }
              }}
              className={`flex ${
                sliderTransition ? 'transition-transform duration-700 ease-out motion-reduce:transition-none' : ''
              }`}
              style={{ transform: `translateX(-${activeSlide * 100}%)` }}
            >
              {sliderSlides.map((banner, idx) => {
                const isActiveSlide = idx === activeSlide;
                return (
                  <div
                    key={`${banner.id || idx}-${idx}`}
                    className="w-full flex-shrink-0 relative min-h-[460px] md:min-h-[540px] flex items-center"
                    aria-hidden={!isActiveSlide}
                  >
                    <img
                      src={banner.image_url}
                      alt={banner.title}
                      className="absolute inset-0 w-full h-full object-cover opacity-35"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-[#171717] via-[#171717]/85 to-[#171717]/40" />

                    <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24 w-full">
                      <div
                        className={`max-w-2xl space-y-6 transition-all duration-700 ease-out motion-reduce:transition-none ${isActiveSlide ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
                          }`}
                      >
                        {cms?.hero?.tagline && (
                          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-[#D62828]/20 text-red-200 border border-[#D62828]/40">
                            <span className="w-2 h-2 rounded-full bg-[#D62828]" />
                            {cms.hero.tagline}
                          </span>
                        )}

                        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight text-white">
                          {banner.title}
                        </h1>

                        <p className="text-base sm:text-lg text-neutral-300 leading-relaxed">
                          {banner.subtitle}
                        </p>

                        <div className="flex flex-wrap items-center gap-3.5 pt-2">
                          <Link
                            to={banner.primary_cta_url || '/courses'}
                            tabIndex={isActiveSlide ? 0 : -1}
                            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#D62828] hover:bg-[#b81f1f] text-white text-sm font-bold transition-colors shadow-sm"
                          >
                            <span>{banner.primary_cta_text || 'Explore Courses'}</span>
                            <ArrowRight className="w-4 h-4" />
                          </Link>

                          {banner.secondary_cta_text && (
                            <Link
                              to={banner.secondary_cta_url || '/memberships'}
                              tabIndex={isActiveSlide ? 0 : -1}
                              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 text-sm font-bold transition-colors"
                            >
                              <span>{banner.secondary_cta_text}</span>
                            </Link>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Slider Controls */}
            {activeBanners.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={handlePrevSlide}
                  aria-label="Previous slide"
                  className="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/50 hover:bg-[#D62828] text-white items-center justify-center transition-colors"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={handleNextSlide}
                  aria-label="Next slide"
                  className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/50 hover:bg-[#D62828] text-white items-center justify-center transition-colors"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>

                <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
                  {activeBanners.map((b, idx) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        setSliderTransition(true);
                        setActiveSlide(idx);
                      }}
                      aria-label={`Go to slide ${idx + 1}`}
                      className={`h-2 rounded-full transition-all duration-300 ${
                        idx === activeDotIndex ? 'w-8 bg-[#D62828]' : 'w-2 bg-white/40 hover:bg-white/70'
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
            <h1 className="text-4xl font-extrabold text-white">
              {cms?.branding?.site_name || 'E_Learn'} — Professional Online Learning
            </h1>
          </div>
        )}
      </section>

      {/* ============ 2. REAL PLATFORM STATISTICS ============ */}
      <section className="bg-white border-b border-neutral-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {visibleStatKeys.slice(0, 4).map((key) => {
              const item = statDefinitions[key];
              if (!item) return null;
              return (
                <div
                  key={key}
                  className="flex items-center gap-4 p-4 rounded-xl bg-[#F8F8F8] border border-neutral-200/70"
                >
                  <div className="w-11 h-11 rounded-xl bg-red-50 border border-red-100 flex items-center justify-center shrink-0">
                    {item.icon}
                  </div>
                  <div>
                    <div className="text-2xl font-extrabold text-[#171717] leading-none">
                      {item.value}
                    </div>
                    <div className="text-xs font-medium text-neutral-500 mt-1">{item.label}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ============ 3. FEATURED COURSES ============ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#D62828]">
              Featured Curriculum
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#171717]">
              Explore Top Professional Courses
            </h2>
            <p className="text-sm text-neutral-600 max-w-xl">
              Structured, project-based courses taught by practicing industry mentors.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors ${selectedCategory === 'all'
                ? 'bg-[#171717] text-white'
                : 'bg-white border border-neutral-200 text-neutral-700 hover:bg-neutral-100'
                }`}
            >
              All
            </button>
            {uniqueCourseCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors ${selectedCategory === cat
                  ? 'bg-[#D62828] text-white'
                  : 'bg-white border border-neutral-200 text-neutral-700 hover:bg-neutral-100'
                  }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <CourseCardSkeleton key={idx} />
            ))}
          </div>
        ) : displayedCourses.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayedCourses.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-neutral-200 p-10 text-center text-sm text-neutral-500">
            No courses found in this category.
          </div>
        )}

        <div className="text-center pt-2">
          <Link
            to="/courses"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-neutral-300 bg-white hover:bg-[#171717] hover:text-white hover:border-[#171717] text-sm font-bold text-[#171717] transition-colors"
          >
            <span>Browse Complete Catalog</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* ============ 4. COURSE CATEGORIES (IMAGE-BASED CARDS) ============ */}
      {visibleCategories.length > 0 && (
        <section className="bg-white border-y border-neutral-200 py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#D62828]">
                Specialized Tracks
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#171717]">
                Browse by Skill Category
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {visibleCategories.map((cat) => {
                const count = courses.filter(
                  (c) => (c.category || '').toLowerCase() === (cat.name || '').toLowerCase()
                ).length;
                return (
                  <Link
                    key={cat.id}
                    to={`/courses?category=${encodeURIComponent(cat.name)}`}
                    className="group rounded-2xl bg-white border border-neutral-200 hover:border-[#D62828]/40 hover:shadow-md transition-all overflow-hidden flex flex-col"
                  >
                    <div className="aspect-[16/10] bg-neutral-100 relative overflow-hidden">
                      <img
                        src={getCategoryFallbackImage(cat)}
                        alt={cat.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 motion-reduce:transition-none"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/15 to-transparent" />
                      <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-full bg-white/95 text-[#171717] text-[11px] font-bold shadow-sm">
                        {count} {count === 1 ? 'Course' : 'Courses'}
                      </span>
                    </div>
                    <div className="p-5 flex-1 flex items-center justify-between gap-4">
                      <div className="space-y-1 min-w-0">
                        <h3 className="text-base font-bold text-[#171717] group-hover:text-[#D62828] transition-colors truncate">
                          {cat.name}
                        </h3>
                        {cat.description && (
                          <p className="text-xs text-neutral-500 line-clamp-2">
                            {cat.description}
                          </p>
                        )}
                      </div>
                      <div className="w-9 h-9 rounded-xl bg-neutral-100 group-hover:bg-[#D62828] group-hover:text-white text-neutral-700 flex items-center justify-center flex-shrink-0 transition-colors">
                        <ArrowRight className="w-4 h-4" />
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ============ 5. WHY CHOOSE E_LEARN (HIGHLIGHTS) ============ */}
      {activeHighlights.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#D62828]">
              Platform Highlights
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#171717]">
              Why Learners Choose {cms?.branding?.site_name || 'E_Learn'}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {activeHighlights.map((hl) => (
              <div
                key={hl.id}
                className="bg-white p-7 rounded-2xl border border-neutral-200 space-y-4"
              >
                <div className="w-12 h-12 rounded-xl bg-red-50 border border-red-100 flex items-center justify-center">
                  {HIGHLIGHT_ICONS[hl.icon] || <Sparkles className="w-6 h-6 text-[#D62828]" />}
                </div>
                <h3 className="text-lg font-bold text-[#171717]">{hl.title}</h3>
                <p className="text-sm text-neutral-600 leading-relaxed">{hl.description}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ============ 6. INSTRUCTOR SHOWCASE ============ */}
      {displayedInstructors.length > 0 && (
        <section className="bg-white border-y border-neutral-200 py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#D62828]">
                Meet Our Mentors
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#171717]">
                Learn from Practicing Industry Experts
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {displayedInstructors.map((inst) => (
                <div
                  key={inst.id}
                  className="bg-[#F8F8F8] rounded-2xl border border-neutral-200 p-6 space-y-4"
                >
                  <div className="flex items-center gap-4">
                    <img
                      src={
                        inst.avatar ||
                        `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(inst.name)}`
                      }
                      alt={inst.name}
                      className="w-14 h-14 rounded-full object-cover border border-neutral-200 bg-white"
                    />
                    <div>
                      <h3 className="text-base font-bold text-[#171717]">{inst.name}</h3>
                      <p className="text-xs font-semibold text-[#D62828]">{inst.designation}</p>
                    </div>
                  </div>
                  <p className="text-sm text-neutral-600 leading-relaxed line-clamp-3">{inst.bio}</p>
                  <div className="pt-3 border-t border-neutral-200 flex items-center justify-between text-xs font-semibold text-neutral-600">
                    <span>{inst.published_courses_count} Published Courses</span>
                    <span>{inst.students_count} Students</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ============ 7. STUDENT REVIEWS CAROUSEL ============ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#D62828]">
              Verified Feedback ({reviews.length})
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#171717]">
              What Our Students Say
            </h2>
          </div>

          {reviews.length > 1 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setReviewIndex((prev) => (prev - 1 + reviews.length) % reviews.length)
                }
                aria-label="Previous review"
                className="w-9 h-9 rounded-lg border border-neutral-300 bg-white hover:bg-[#171717] hover:text-white flex items-center justify-center transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setReviewIndex((prev) => (prev + 1) % reviews.length)}
                aria-label="Next review"
                className="w-9 h-9 rounded-lg border border-neutral-300 bg-white hover:bg-[#171717] hover:text-white flex items-center justify-center transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {reviews.length > 0 ? (
          <div
            className="grid grid-cols-1 md:grid-cols-3 gap-6"
            onMouseEnter={() => setReviewsPaused(true)}
            onMouseLeave={() => setReviewsPaused(false)}
          >
            {Array.from({ length: Math.min(3, reviews.length) }).map((_, offset) => {
              const r = reviews[(reviewIndex + offset) % reviews.length];
              return (
                <div
                  key={`${r.id}-${offset}`}
                  className="bg-white rounded-2xl border border-neutral-200 p-6 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-3">
                    <div className="flex items-center gap-1 text-amber-500">
                      {Array.from({ length: Math.max(1, Math.min(5, Math.round(r.rating || 5))) }).map(
                        (_, i) => (
                          <Star key={i} className="w-4 h-4 fill-amber-500" />
                        )
                      )}
                    </div>
                    <p className="text-sm text-neutral-700 leading-relaxed">"{r.comment}"</p>
                  </div>

                  <div className="flex items-center gap-3 pt-4 border-t border-neutral-100">
                    <div className="w-10 h-10 rounded-full bg-red-50 text-[#D62828] font-bold flex items-center justify-center text-sm shrink-0">
                      {r.name?.charAt(0) || 'S'}
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-[#171717] truncate">{r.name}</h4>
                      <p className="text-xs text-neutral-500 truncate">
                        {r.course_title || r.role || 'Student'}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-neutral-200 p-10 text-center text-sm text-neutral-500">
            No approved student reviews yet.
          </div>
        )}
      </section>

      {/* ============ 8. MEMBERSHIP PLANS PREVIEW ============ */}
      {memberships.length > 0 && (
        <section className="bg-white border-y border-neutral-200 py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="text-center max-w-2xl mx-auto space-y-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#D62828]">
                <Crown className="w-4 h-4" />
                Membership Plans
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#171717]">
                Flexible Access to All Courses
              </h2>

              <div className="inline-flex items-center p-1 bg-neutral-100 rounded-xl border border-neutral-200 mt-2">
                <button
                  type="button"
                  onClick={() => setBillingCycle('monthly')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-colors ${billingCycle === 'monthly'
                    ? 'bg-white text-[#171717] shadow-sm'
                    : 'text-neutral-600'
                    }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setBillingCycle('yearly')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-colors ${billingCycle === 'yearly'
                    ? 'bg-white text-[#171717] shadow-sm'
                    : 'text-neutral-600'
                    }`}
                >
                  Annual (Save)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {memberships.map((plan) => {
                const price =
                  billingCycle === 'monthly' ? plan.monthly_price : plan.yearly_price;
                return (
                  <div
                    key={plan.id}
                    className={`rounded-2xl p-7 flex flex-col justify-between border ${plan.is_popular
                      ? 'bg-[#171717] text-white border-[#171717] shadow-lg'
                      : 'bg-[#F8F8F8] text-[#171717] border-neutral-200'
                      }`}
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-bold">{plan.name}</h3>
                        {plan.is_popular && (
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#D62828] text-white">
                            Popular
                          </span>
                        )}
                      </div>

                      <div className="flex items-baseline gap-1.5">
                        <span className="text-3xl font-extrabold">
                          {price === 0 ? 'Free' : `৳${price.toLocaleString('en-US')}`}
                        </span>
                        {price > 0 && (
                          <span
                            className={`text-xs ${plan.is_popular ? 'text-neutral-400' : 'text-neutral-500'
                              }`}
                          >
                            /{billingCycle === 'monthly' ? 'month' : 'year'}
                          </span>
                        )}
                      </div>

                      <p
                        className={`text-sm ${plan.is_popular ? 'text-neutral-300' : 'text-neutral-600'
                          }`}
                      >
                        {plan.description}
                      </p>

                      <ul className="space-y-2.5 pt-2">
                        {plan.benefits.map((b, i) => (
                          <li key={i} className="flex items-start gap-2.5 text-sm">
                            <Check className="w-4 h-4 text-[#D62828] shrink-0 mt-0.5" />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <Link
                      to="/memberships"
                      className={`mt-8 block text-center py-3 rounded-xl text-sm font-bold transition-colors ${plan.is_popular
                        ? 'bg-[#D62828] hover:bg-[#b81f1f] text-white'
                        : 'bg-[#171717] hover:bg-[#D62828] text-white'
                        }`}
                    >
                      View Plan Details
                    </Link>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ============ 9. FAQ ACCORDION ============ */}
      {activeFaqs.length > 0 && (
        <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-8">
          <div className="text-center space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#D62828]">
              Have Questions?
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#171717]">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="space-y-3">
            {activeFaqs.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={idx}
                  className="bg-white rounded-xl border border-neutral-200 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 font-bold text-sm sm:text-base text-[#171717] hover:bg-neutral-50 transition-colors"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`w-5 h-5 text-neutral-500 shrink-0 transition-transform ${isOpen ? 'rotate-180 text-[#D62828]' : ''
                        }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 text-sm text-neutral-600 leading-relaxed border-t border-neutral-100 pt-3">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ============ 10. BOTTOM CTA ============ */}
      <section className="bg-[#171717] text-white py-16 border-t border-neutral-800">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <h2 className="text-2xl sm:text-3xl font-extrabold">
            Ready to Upgrade Your Skills?
          </h2>
          <p className="text-sm sm:text-base text-neutral-300 max-w-xl mx-auto">
            Browse our published courses, preview introductory lessons for free, and start building real-world projects today.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3.5">
            <Link
              to="/courses"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#D62828] hover:bg-[#b81f1f] text-white text-sm font-bold transition-colors"
            >
              <span>Browse Courses</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl border border-neutral-600 hover:border-white text-white text-sm font-bold transition-colors"
            >
              <span>Contact Support</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
