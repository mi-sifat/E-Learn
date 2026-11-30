import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, Clock, Star, Users, ArrowRight } from 'lucide-react';
import { Course } from '../../types';

interface CourseCardProps {
  course: Course;
}

export const CourseCard: React.FC<CourseCardProps> = ({ course }) => {
  const navigate = useNavigate();

  const enrolledCount = typeof course.students === 'number' ? course.students : 0;
  const lessonsCount =
    typeof course.lessons_count === 'number'
      ? course.lessons_count
      : course.lessons?.length || 0;

  const regularPrice = Number(course.regular_price) || 0;
  const discountPrice = Number(course.discount_price) || 0;
  const hasDiscount = regularPrice > discountPrice && discountPrice > 0;
  const discountPercent = hasDiscount
    ? Math.round(((regularPrice - discountPrice) / regularPrice) * 100)
    : 0;

  return (
    <article
      onClick={() => navigate(`/course/${course.id}`)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          navigate(`/course/${course.id}`);
        }
      }}
      className="group bg-white rounded-2xl border border-neutral-200 overflow-hidden shadow-sm hover:shadow-md hover:border-neutral-300 transition-all duration-200 flex flex-col cursor-pointer"
    >
      {/* Thumbnail */}
      <div className="relative aspect-video bg-neutral-100 overflow-hidden">
        <img
          src={course.thumbnail || '/assets/images/elearn-logo.png'}
          alt={course.title}
          loading="lazy"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).src = '/assets/images/elearn-logo.png';
          }}
          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
        />
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          {course.badge && (
            <span className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-[#171717] text-white shadow-sm">
              {course.badge}
            </span>
          )}
          {hasDiscount && (
            <span className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-[#D62828] text-white shadow-sm">
              {discountPercent}% OFF
            </span>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-bold uppercase tracking-wider text-[#D62828]">
              {course.category}
            </span>
            {course.level && (
              <span className="text-neutral-500 font-medium">{course.level}</span>
            )}
          </div>

          <h3 className="text-base font-bold text-[#171717] leading-snug line-clamp-2 group-hover:text-[#D62828] transition-colors">
            {course.title}
          </h3>

          <p className="text-xs text-neutral-500 font-medium">
            By {course.instructor || 'E_Learn Mentor'}
          </p>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-neutral-600 pt-1">
            <span className="inline-flex items-center gap-1">
              <BookOpen className="w-3.5 h-3.5 text-[#D62828]" />
              {lessonsCount} Lessons
            </span>
            <span className="inline-flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-neutral-500" />
              {enrolledCount} Enrolled
            </span>
            {course.duration && (
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-neutral-500" />
                {course.duration}
              </span>
            )}
            {course.rating && (
              <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                {course.rating}
              </span>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-neutral-100 flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-2">
            {discountPrice === 0 ? (
              <span className="text-lg font-extrabold text-emerald-600">Free</span>
            ) : (
              <>
                <span className="text-lg font-extrabold text-[#171717]">
                  ৳{discountPrice.toLocaleString('en-US')}
                </span>
                {hasDiscount && (
                  <span className="text-xs text-neutral-400 line-through">
                    ৳{regularPrice.toLocaleString('en-US')}
                  </span>
                )}
              </>
            )}
          </div>

          <Link
            to={`/course/${course.id}`}
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold bg-[#171717] text-white hover:bg-[#D62828] transition-colors"
          >
            <span>View Details</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
};

export default CourseCard;
