import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Filter,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { Category, Course } from '../types';
import { api } from '../services/api';
import { CourseCard } from '../components/courses/CourseCard';
import { CourseCardSkeleton } from '../components/common/Skeleton';
import { EmptyState } from '../components/common/EmptyState';

const ITEMS_PER_PAGE = 9;

export const Courses: React.FC = () => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();

  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || 'all');
  const [selectedLevel, setSelectedLevel] = useState('all');
  const [selectedPrice, setSelectedPrice] = useState<'all' | 'free' | 'paid' | 'under-2500'>('all');
  const [selectedInstructor, setSelectedInstructor] = useState('all');
  const [minRating, setMinRating] = useState<number>(0);
  const [sortBy, setSortBy] = useState<'featured' | 'newest' | 'popular' | 'price-asc' | 'price-desc' | 'rating'>('featured');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const q = searchParams.get('search') || '';
    const cat = searchParams.get('category') || 'all';
    setSearchQuery(q);
    setSelectedCategory(cat);
    setPage(1);
  }, [searchParams]);

  useEffect(() => {
    let mounted = true;
    async function fetchCatalog() {
      setLoading(true);
      setErrorMsg(null);
      try {
        const [cRes, catRes] = await Promise.all([
          api.getCourses(),
          api.getCategories().catch(() => ({ success: false, categories: [] })),
        ]);
        if (!mounted) return;
        if (cRes.success && Array.isArray(cRes.courses)) {
          setCourses(cRes.courses);
        } else {
          setErrorMsg('Unable to load courses catalog.');
        }
        if (catRes.success && Array.isArray(catRes.categories)) {
          setCategories(catRes.categories);
        }
      } catch (err: any) {
        if (mounted) setErrorMsg(err.message || 'Network error loading courses.');
      } finally {
        if (mounted) setLoading(false);
      }
    }
    fetchCatalog();
    return () => {
      mounted = false;
    };
  }, []);

  const uniqueInstructors = useMemo(
    () => Array.from(new Set(courses.map((c) => c.instructor).filter(Boolean))) as string[],
    [courses]
  );

  const uniqueLevels = useMemo(
    () => Array.from(new Set(courses.map((c) => c.level).filter(Boolean))) as string[],
    [courses]
  );

  const categoryOptions = useMemo(() => {
    const fromApi = categories.map((c) => c.name);
    const fromCourses = courses.map((c) => c.category);
    return Array.from(new Set([...fromApi, ...fromCourses].filter(Boolean)));
  }, [categories, courses]);

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = courses.filter((c) => {
      if (selectedCategory !== 'all' && (c.category || '').toLowerCase() !== selectedCategory.toLowerCase()) {
        return false;
      }
      if (selectedLevel !== 'all' && (c.level || '').toLowerCase() !== selectedLevel.toLowerCase()) {
        return false;
      }
      if (selectedInstructor !== 'all' && (c.instructor || '').toLowerCase() !== selectedInstructor.toLowerCase()) {
        return false;
      }
      const price = Number(c.discount_price ?? c.regular_price ?? 0);
      if (selectedPrice === 'free' && price > 0) return false;
      if (selectedPrice === 'paid' && price <= 0) return false;
      if (selectedPrice === 'under-2500' && price > 2500) return false;

      if (minRating > 0 && (Number(c.rating) || 5) < minRating) {
        return false;
      }

      if (q) {
        const hay = `${c.title || ''} ${c.category || ''} ${c.description || ''} ${c.instructor || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'price-asc') return (a.discount_price || 0) - (b.discount_price || 0);
      if (sortBy === 'price-desc') return (b.discount_price || 0) - (a.discount_price || 0);
      if (sortBy === 'popular') return (b.students || 0) - (a.students || 0);
      if (sortBy === 'rating') return (b.rating || 5) - (a.rating || 5);
      if (sortBy === 'newest') return String(b.id).localeCompare(String(a.id));
      return 0;
    });
  }, [courses, searchQuery, selectedCategory, selectedLevel, selectedPrice, selectedInstructor, minRating, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / ITEMS_PER_PAGE));
  const paginatedCourses = filteredAndSorted.slice(
    (page - 1) * ITEMS_PER_PAGE,
    page * ITEMS_PER_PAGE
  );

  const handleClearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setSelectedLevel('all');
    setSelectedPrice('all');
    setSelectedInstructor('all');
    setMinRating(0);
    setSortBy('featured');
    setPage(1);
    setSearchParams({});
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedCategory !== 'all' ||
    selectedLevel !== 'all' ||
    selectedPrice !== 'all' ||
    selectedInstructor !== 'all' ||
    minRating > 0;

  return (
    <div className="bg-[#F8F8F8] min-h-screen">
      {/* Page Header */}
      <section className="bg-[#171717] text-white border-b border-neutral-800 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
          <div className="flex items-center gap-2 text-xs text-neutral-400 font-medium">
            <Link to="/" className="hover:text-white transition-colors">Home</Link>
            <span>/</span>
            <span className="text-[#D62828] font-semibold">Courses</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Explore Professional Courses
          </h1>
          <p className="text-sm sm:text-base text-neutral-300 max-w-2xl">
            Filter by skill category, experience level, instructor, or price to find the right training track for your career.
          </p>
        </div>
      </section>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        {/* Search & Filter Toolbar */}
        <div className="bg-white rounded-2xl border border-neutral-200 p-5 shadow-sm space-y-4">
          <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by course title, software, or instructor..."
                className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-neutral-200 bg-[#F8F8F8] focus:bg-white focus:outline-none focus:border-[#D62828]"
              />
            </div>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-neutral-500 shrink-0" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                aria-label="Sort courses"
                className="px-3.5 py-2.5 text-sm font-medium rounded-xl border border-neutral-200 bg-white text-[#171717] focus:outline-none focus:border-[#D62828]"
              >
                <option value="featured">Sort: Featured</option>
                <option value="popular">Most Popular</option>
                <option value="newest">Newest First</option>
                <option value="rating">Highest Rated</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          {/* Detailed Filters Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-3 border-t border-neutral-100">
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by category"
              className="px-3 py-2 text-xs font-semibold rounded-lg border border-neutral-200 bg-[#F8F8F8] text-[#171717] focus:outline-none focus:border-[#D62828]"
            >
              <option value="all">All Categories</option>
              {categoryOptions.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>

            <select
              value={selectedLevel}
              onChange={(e) => {
                setSelectedLevel(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by level"
              className="px-3 py-2 text-xs font-semibold rounded-lg border border-neutral-200 bg-[#F8F8F8] text-[#171717] focus:outline-none focus:border-[#D62828]"
            >
              <option value="all">All Levels</option>
              {uniqueLevels.map((lvl) => (
                <option key={lvl} value={lvl}>{lvl}</option>
              ))}
            </select>

            <select
              value={selectedPrice}
              onChange={(e) => {
                setSelectedPrice(e.target.value as any);
                setPage(1);
              }}
              aria-label="Filter by price"
              className="px-3 py-2 text-xs font-semibold rounded-lg border border-neutral-200 bg-[#F8F8F8] text-[#171717] focus:outline-none focus:border-[#D62828]"
            >
              <option value="all">All Prices</option>
              <option value="free">Free Courses</option>
              <option value="under-2500">Under ৳2,500</option>
              <option value="paid">Paid Courses</option>
            </select>

            <select
              value={selectedInstructor}
              onChange={(e) => {
                setSelectedInstructor(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by instructor"
              className="px-3 py-2 text-xs font-semibold rounded-lg border border-neutral-200 bg-[#F8F8F8] text-[#171717] focus:outline-none focus:border-[#D62828]"
            >
              <option value="all">All Instructors</option>
              {uniqueInstructors.map((inst) => (
                <option key={inst} value={inst}>{inst}</option>
              ))}
            </select>

            <select
              value={minRating}
              onChange={(e) => {
                setMinRating(Number(e.target.value));
                setPage(1);
              }}
              aria-label="Filter by rating"
              className="px-3 py-2 text-xs font-semibold rounded-lg border border-neutral-200 bg-[#F8F8F8] text-[#171717] focus:outline-none focus:border-[#D62828]"
            >
              <option value={0}>Any Rating</option>
              <option value={4.5}>4.5★ &amp; Up</option>
              <option value={4}>4.0★ &amp; Up</option>
            </select>
          </div>

          {/* Active Results Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500 pt-1">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Filter className="w-3.5 h-3.5 text-[#D62828]" />
              Showing <strong className="text-[#171717]">{filteredAndSorted.length}</strong>{' '}
              {filteredAndSorted.length === 1 ? 'course' : 'courses'}
            </span>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#D62828] hover:underline"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear all filters</span>
              </button>
            )}
          </div>
        </div>

        {/* Courses Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <CourseCardSkeleton key={i} />
            ))}
          </div>
        ) : errorMsg ? (
          <EmptyState
            title="Failed to Load Courses"
            description={errorMsg}
            action={
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 rounded-lg bg-[#D62828] text-white text-sm font-bold"
              >
                Retry
              </button>
            }
          />
        ) : paginatedCourses.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {paginatedCourses.map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 pt-6">
                <button
                  type="button"
                  disabled={page === 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-neutral-200 bg-white text-xs font-bold text-[#171717] disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Prev
                </button>
                <span className="text-xs font-semibold text-neutral-600 px-3">
                  Page {page} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page === totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-neutral-200 bg-white text-xs font-bold text-[#171717] disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </>
        ) : (
          <EmptyState
            title="No Matching Courses Found"
            description="Try adjusting your search query or clearing your active category and price filters."
            action={
              <button
                type="button"
                onClick={handleClearFilters}
                className="px-5 py-2.5 rounded-xl bg-[#D62828] text-white text-sm font-bold"
              >
                Reset Filters
              </button>
            }
          />
        )}
      </div>
    </div>
  );
};

export default Courses;
