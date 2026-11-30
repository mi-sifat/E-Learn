export type UserRole = 'student' | 'instructor' | 'admin' | 'owner';

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  is_owner?: boolean;
  designation?: string;
  bio?: string;
  expertise?: string[];
  social_links?: {
    facebook?: string;
    linkedin?: string;
    youtube?: string;
    website?: string;
  };
  auth_provider: 'local' | 'google';
  avatar?: string;
  enrolled_courses?: string[];
  assigned_courses?: string[];
  permissions?: string[];
  status?: 'active' | 'suspended';
  last_login?: string;
  created_at?: string;
}

export interface Lesson {
  id: number;
  title: string;
  duration?: string;
  video_url?: string | null;
  videoUrl?: string | null;
  summary?: string;
  description?: string;
  lesson_type?: 'video' | 'article' | 'resource';
  is_free_preview?: boolean;
  is_published?: boolean;
  is_locked?: boolean;
  locked?: boolean;
  completed?: boolean;
}

export interface CourseModule {
  id: string | number;
  title: string;
  description?: string;
  order?: number;
  is_published?: boolean;
  lessons: Lesson[];
}

export interface Resource {
  title: string;
  name?: string;
  type: string;
  size: string;
  url?: string | null;
}

export interface Course {
  id: string;
  slug?: string;
  title: string;
  category: string;
  instructor?: string;
  instructor_id?: string;
  badge?: string;
  badgeText?: string;
  regular_price: number;
  discount_price: number;
  rating?: number;
  students?: number;
  duration: string;
  lessons_count: number;
  thumbnail: string;
  promo_video_url?: string;
  short_description?: string;
  description: string;
  highlights?: string[];
  tools?: string[];
  gallery_images?: string[];
  is_published?: boolean;
  approval_status?: 'draft' | 'pending' | 'approved' | 'rejected';
  level?: string;
  language?: string;
  access_duration?: string;
  objectives?: string[];
  requirements?: string[];
  target_audience?: string[];
  course_faq?: Array<{ q: string; a: string }>;
  resources?: Resource[];
  lessons?: Lesson[];
  modules?: CourseModule[];
  tags?: string[];
  icon?: string;
}

export interface Enrollment {
  id: string;
  order_id?: string;
  order_number?: string;
  user_id?: string;
  student_name?: string;
  email: string;
  phone?: string;
  course_id: string;
  course_title: string;
  title?: string;
  category?: string;
  amount_paid?: number;
  payment_method?: string;
  transaction_id?: string;
  payment_status: 'Active' | 'Pending' | 'Under Review' | 'Completed' | 'Rejected';
  rejection_reason?: string;
  unlocked_lessons: number[];
  completed_lessons: number[];
  enrolled_at: string;
  approved_at?: string;
  progress?: number;
  lessons_count?: number;
  thumbnail?: string;
  duration?: string;
}

export interface Order {
  id: string;
  order_number: string;
  student_id: string;
  student_name: string;
  student_email: string;
  student_phone?: string;
  course_id: string;
  course_title: string;
  course_thumbnail?: string;
  amount: number;
  payment_method: string;
  sender_phone: string;
  transaction_id: string;
  status: 'Pending' | 'Under Review' | 'Approved' | 'Rejected';
  rejection_reason?: string;
  approved_by?: string;
  approved_at?: string;
  submitted_at?: string;
  created_at: string;
  updated_at?: string;
}

export interface Category {
  id: string;
  name: string;
  slug?: string;
  icon?: string;
  image_url?: string;
  is_visible?: boolean;
  order?: number;
  description?: string;
  course_count?: number;
  created_at?: string;
  updated_at?: string;
}

export interface ActivityLog {
  id: string;
  type: string;
  message: string;
  user?: string;
  timestamp: string;
}

export interface AdminAnalytics {
  totalRevenue: number;
  pendingRevenue: number;
  totalOrders: number;
  approvedOrdersCount: number;
  pendingOrdersCount: number;
  rejectedOrdersCount: number;
  courseSales: Record<string, number>;
  methodSales: { bKash: number; Nagad: number; Other: number };
}

export interface Review {
  id: string;
  name: string;
  role?: string;
  rating: number;
  course_id?: string;
  course_title?: string;
  comment: string;
  avatar?: string;
  date?: string;
  is_approved?: boolean;
}

export interface PlatformSettings {
  site_name?: string;
  site_tagline?: string;
  hero_notice?: string;
  primary_phone?: string;
  secondary_phone?: string;
  support_email?: string;
  bkash_number?: string;
  nagad_number?: string;
  active_students?: number;
  courses_count?: number;
}

export interface AuthResponse {
  success: boolean;
  message?: string;
  token?: string;
  user?: User;
}

export interface Notification {
  id: string;
  user_id?: string;
  title: string;
  message: string;
  type: 'order' | 'course_access' | 'announcement' | 'certificate' | 'system';
  is_read: boolean;
  link?: string;
  created_at: string;
}

export interface Coupon {
  id: string;
  code: string;
  discount_type: 'percent' | 'fixed';
  value: number;
  valid_until?: string;
  usage_count: number;
  max_uses?: number;
  active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface HeroBanner {
  id: string;
  title: string;
  subtitle: string;
  primary_cta_text: string;
  primary_cta_url: string;
  secondary_cta_text?: string;
  secondary_cta_url?: string;
  image_url: string;
  order: number;
  is_active: boolean;
}

export interface PlatformHighlight {
  id: string;
  title: string;
  description: string;
  icon: string;
  order: number;
  is_active: boolean;
}

export interface MembershipPlan {
  id: string;
  name: string;
  description: string;
  monthly_price: number;
  yearly_price: number;
  duration_days: number;
  benefits: string[];
  course_access: 'preview_only' | 'all_courses' | 'selected_courses';
  allowed_course_ids?: string[];
  is_popular: boolean;
  is_active: boolean;
  order: number;
}

export interface MembershipOrder {
  id: string;
  user_id: string;
  student_name: string;
  student_email: string;
  plan_id: string;
  plan_name: string;
  billing_cycle: 'monthly' | 'yearly';
  amount: number;
  payment_method: string;
  sender_phone: string;
  transaction_id: string;
  status: 'Pending' | 'Under Review' | 'Approved' | 'Rejected';
  rejection_reason?: string;
  expires_at?: string;
  created_at: string;
}

export interface CertificateRecord {
  id: string;
  certificate_id: string;
  user_id: string;
  student_name: string;
  course_id: string;
  course_title: string;
  issued_date: string;
  status: 'active' | 'revoked';
}

export interface LessonNote {
  id: string;
  user_id: string;
  course_id: string;
  lesson_id: number;
  content: string;
  updated_at: string;
}

export interface CMSContent {
  banners?: HeroBanner[];
  highlights?: PlatformHighlight[];
  featured_course_ids?: string[];
  featured_instructor_ids?: string[];
  visible_stats?: string[];
  hero?: {
    tagline?: string;
    title_line_1?: string;
    title_line_2?: string;
    title_line_3?: string;
    badge_text?: string;
    description?: string;
    cta_primary_text?: string;
    cta_primary_link?: string;
    cta_secondary_text?: string;
    cta_secondary_link?: string;
  };
  branding?: {
    site_name?: string;
    tagline?: string;
    logo_url?: string;
    support_email?: string;
    primary_phone?: string;
    secondary_phone?: string;
    facebook_url?: string;
    youtube_url?: string;
    linkedin_url?: string;
  };
  about?: {
    heading?: string;
    story?: string;
    mission?: string;
  };
  faq?: Array<{ q: string; a: string; category?: string; is_active?: boolean }>;
  policies?: {
    terms?: string;
    privacy?: string;
    refund?: string;
  };
  seo?: {
    meta_title?: string;
    meta_description?: string;
  };
  footer?: {
    description?: string;
    copyright_text?: string;
    address?: string;
  };
}

export interface StudentSummary {
  total_enrolled: number;
  active_courses: number;
  completed_courses: number;
  overall_progress: number;
  pending_orders: number;
  unread_notifications: number;
  continue_course: {
    id: string;
    title: string;
    category: string;
    thumbnail?: string;
    progress: number;
    completed_lessons: number;
    total_lessons: number;
    next_lesson?: {
      id: number;
      title: string;
      duration?: string;
    } | null;
  } | null;
  recent_activity: Array<{
    course_id: string;
    course_title: string;
    enrolled_at: string;
    completed_count: number;
  }>;
}

export interface StudentCourseProgressDetail {
  course_id: string;
  course_title: string;
  category: string;
  total_lessons: number;
  completed_lessons_count: number;
  percentage: number;
  is_completed: boolean;
  certificate_eligible: boolean;
  certificate_id?: string | null;
  lessons: Array<{
    id: number;
    title: string;
    duration?: string;
    completed: boolean;
    unlocked: boolean;
  }>;
}

export interface StudentDetailProfile {
  student: User;
  enrollments: Enrollment[];
  orders: Order[];
  courses_progress: Array<{
    course_id: string;
    title: string;
    category: string;
    thumbnail?: string;
    payment_status: string;
    enrolled_at: string;
    completed_lessons: number;
    total_lessons: number;
    progress: number;
    is_completed: boolean;
    lessons_checklist: Array<{
      id: number;
      title: string;
      duration?: string;
      completed: boolean;
    }>;
  }>;
}

export interface SystemHealth {
  status: string;
  node_version: string;
  uptime_seconds: number;
  memory_heap_used_mb: number;
  memory_heap_total_mb: number;
  data_storage_mode: string;
  database_status: string;
  timestamp: string;
}
