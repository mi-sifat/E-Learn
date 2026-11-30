import {
  ActivityLog,
  AdminAnalytics,
  Category,
  CMSContent,
  Coupon,
  Course,
  CertificateRecord,
  Enrollment,
  HeroBanner,
  MembershipOrder,
  MembershipPlan,
  Notification,
  Order,
  PlatformHighlight,
  PlatformSettings,
  Review,
  StudentCourseProgressDetail,
  StudentDetailProfile,
  StudentSummary,
  SystemHealth,
  User
} from '../types';

export interface PublicStats {
  totalStudents: number;
  publishedCourses: number;
  activeInstructors: number;
  activeEnrollments: number;
  completedCourses: number;
  certificatesIssued: number;
  totalReviews: number;
  averageRating: number;
  totalLessons: number;
}

export interface PublicInstructor {
  id: string;
  name: string;
  avatar?: string;
  designation: string;
  bio: string;
  expertise: string[];
  social_links?: {
    facebook?: string;
    linkedin?: string;
    youtube?: string;
    website?: string;
  };
  published_courses_count: number;
  students_count: number;
}

// In production (Netlify), set VITE_API_BASE_URL to your backend URL
// e.g. https://your-backend.railway.app
// In development, Vite proxies /api → localhost:5000
const API_BASE = import.meta.env.VITE_API_BASE_URL
  ? `${import.meta.env.VITE_API_BASE_URL}/api`
  : '/api';
const CACHE_TTL_MS = 15000; // 15 seconds cache for public read endpoints
const responseCache = new Map<string, { data: unknown; timestamp: number }>();
const inflightRequests = new Map<string, Promise<unknown>>();

export function clearApiCache(): void {
  responseCache.clear();
}

function getAuthToken(): string | null {
  return localStorage.getItem('elearn_token');
}

async function request<T>(endpoint: string, options: RequestInit = {}, useCache = false): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();

  // Invalidate cache on any write mutation
  if (method !== 'GET') {
    responseCache.clear();
  }

  // Return cached response for cacheable GET endpoints
  if (useCache && method === 'GET') {
    const cached = responseCache.get(endpoint);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
      return cached.data as T;
    }
    const inflight = inflightRequests.get(endpoint);
    if (inflight) {
      return inflight as Promise<T>;
    }
  }

  const fetchPromise = (async () => {
    const token = getAuthToken();
    const headers = new Headers(options.headers || {});

    if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
      headers.set('Content-Type', 'application/json');
    }

    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }

    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const errorMsg = data.message || `Request failed with status ${response.status}`;
      throw new Error(errorMsg);
    }

    if (useCache && method === 'GET') {
      responseCache.set(endpoint, { data, timestamp: Date.now() });
    }

    return data as T;
  })();

  if (useCache && method === 'GET') {
    inflightRequests.set(endpoint, fetchPromise);
    try {
      return await fetchPromise;
    } finally {
      inflightRequests.delete(endpoint);
    }
  }

  return fetchPromise;
}

export const api = {
  // Auth
  login: (data: { email: string; password: string }) =>
    request<{ success: boolean; token: string; user: User; message?: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  register: (data: { name: string; email: string; password: string; phone?: string }) =>
    request<{ success: boolean; token: string; user: User; message?: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  googleAuth: (credential: string) =>
    request<{ success: boolean; token: string; user: User; message?: string }>('/auth/google', {
      method: 'POST',
      body: JSON.stringify({ credential }),
    }),

  getMe: () =>
    request<{ success: boolean; user: User }>('/auth/me'),

  updateProfile: (data: { name: string; phone?: string }) =>
    request<{ success: boolean; user: User; message?: string }>('/auth/update-profile', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  changePassword: (data: { current_password: string; new_password: string }) =>
    request<{ success: boolean; message: string }>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Public Stats & Courses
  getStats: () =>
    request<{ success: boolean; stats: PublicStats }>('/stats', {}, true),

  getCourses: () =>
    request<{ success: boolean; count: number; courses: Course[] }>('/courses', {}, true),

  getCourseById: (id: string) =>
    request<{ success: boolean; course: Course }>(`/courses/${id}`, {}, true),

  getFreePreviewLesson: (courseId: string, lessonId: number) =>
    request<{
      success: boolean;
      message?: string;
      lesson: { id: number; title: string; duration?: string; description?: string; video_url: string };
    }>(`/courses/${courseId}/preview-lesson`, {
      method: 'POST',
      body: JSON.stringify({ lesson_id: lessonId }),
    }),

  // Student & Enrollment
  getMyCourses: () =>
    request<{ success: boolean; courses: Enrollment[] }>('/user/my-courses'),

  enrollInCourse: (data: { course_id: string; payment_method?: string; phone?: string; transaction_id?: string }) =>
    request<{ success: boolean; message: string; classroom_url?: string; enrollment: Enrollment }>('/user/enroll', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Classroom
  accessClassroom: (courseId: string) =>
    request<{
      success: boolean;
      message?: string;
      course: Course;
      enrollment: { unlocked_lessons: number[]; completed_lessons: number[]; student_name?: string };
      user: { name: string; email: string };
    }>('/classroom/access', {
      method: 'POST',
      body: JSON.stringify({ course_id: courseId }),
    }),

  completeLesson: (courseId: string, lessonId: number) =>
    request<{
      success: boolean;
      message: string;
      unlocked_lessons: number[];
      completed_lessons: number[];
    }>('/classroom/complete-lesson', {
      method: 'POST',
      body: JSON.stringify({ course_id: courseId, lesson_id: lessonId }),
    }),

  getLessonNote: (courseId: string, lessonId: number) =>
    request<{ success: boolean; note: { content: string; updated_at?: string } }>(
      `/classroom/notes?course_id=${encodeURIComponent(courseId)}&lesson_id=${lessonId}`
    ),

  saveLessonNote: (courseId: string, lessonId: number, content: string) =>
    request<{ success: boolean; note: { content: string; updated_at?: string } }>('/classroom/notes', {
      method: 'PUT',
      body: JSON.stringify({ course_id: courseId, lesson_id: lessonId, content }),
    }),

  // Public CMS, Instructors & Memberships
  getPublicInstructors: () =>
    request<{ success: boolean; instructors: PublicInstructor[] }>('/public/instructors', {}, true),

  getMemberships: () =>
    request<{ success: boolean; plans: MembershipPlan[] }>('/memberships', {}, true),

  subscribeMembership: (data: {
    plan_id: string;
    billing_cycle: 'monthly' | 'yearly';
    payment_method: string;
    sender_phone: string;
    transaction_id: string;
  }) =>
    request<{ success: boolean; message: string; order: MembershipOrder }>('/memberships/subscribe', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getUserMemberships: () =>
    request<{ success: boolean; orders: MembershipOrder[] }>('/user/memberships'),

  issueCertificate: (courseId: string) =>
    request<{ success: boolean; certificate: CertificateRecord }>('/certificates/issue', {
      method: 'POST',
      body: JSON.stringify({ course_id: courseId }),
    }),

  // Reviews
  getReviews: () =>
    request<{ success: boolean; reviews: Review[] }>('/reviews', {}, true),

  addReview: (data: Partial<Review>) =>
    request<{ success: boolean; message: string; review: Review }>('/reviews', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  deleteReview: (id: string) =>
    request<{ success: boolean; message: string }>(`/admin/reviews/${id}`, {
      method: 'DELETE',
    }),

  // Settings
  getSettings: () =>
    request<{ success: boolean; settings: PlatformSettings }>('/settings'),

  saveSettings: (data: Partial<PlatformSettings>) =>
    request<{ success: boolean; message: string; settings: PlatformSettings }>('/admin/settings', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Admin CMS
  saveAdminCourse: (data: Course) =>
    request<{ success: boolean; message: string }>('/admin/courses', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  deleteAdminCourse: (id: string) =>
    request<{ success: boolean; message: string }>(`/admin/courses/${id}`, {
      method: 'DELETE',
    }),

  getAdminStudents: () =>
    request<{ success: boolean; users: User[]; enrollments: Enrollment[] }>('/admin/students'),

  grantCourseAccess: (data: { email: string; course_id: string }) =>
    request<{ success: boolean; message: string }>('/admin/enroll-student', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Orders & Payment
  createOrder: (data: { course_id: string; phone?: string }) =>
    request<{ success: boolean; message: string; order: Order }>('/orders/create', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  submitPayment: (data: { order_id: string; payment_method: string; sender_phone: string; transaction_id: string }) =>
    request<{ success: boolean; message: string; order: Order; enrollment: Enrollment }>('/orders/submit-payment', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getUserOrders: () =>
    request<{ success: boolean; orders: Order[] }>('/user/orders'),

  // Categories
  getCategories: () =>
    request<{ success: boolean; categories: Category[] }>('/categories', {}, true),

  saveAdminCategory: (data: Partial<Category>) =>
    request<{ success: boolean; message: string; category: Category }>('/admin/categories', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  deleteAdminCategory: (id: string) =>
    request<{ success: boolean; message: string }>(`/admin/categories/${id}`, {
      method: 'DELETE',
    }),

  // Admin Orders & Payment Approvals
  getAdminOrders: (status?: string) =>
    request<{ success: boolean; total: number; orders: Order[] }>(
      status ? `/admin/orders?status=${encodeURIComponent(status)}` : '/admin/orders'
    ),

  approveAdminOrder: (orderId: string) =>
    request<{ success: boolean; message: string; order: Order }>(`/admin/orders/${orderId}/approve`, {
      method: 'POST',
    }),

  rejectAdminOrder: (orderId: string, reason?: string) =>
    request<{ success: boolean; message: string; order: Order }>(`/admin/orders/${orderId}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),

  // Instructor APIs
  getInstructorCourses: () =>
    request<{ success: boolean; courses: (Course & { total_enrolled: number })[] }>('/instructor/courses'),

  saveInstructorCourse: (data: Partial<Course> & { is_new?: boolean }) =>
    request<{ success: boolean; message: string; course?: Course }>('/instructor/courses', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getInstructorReviews: () =>
    request<{ success: boolean; reviews: Review[] }>('/instructor/reviews'),

  getInstructorStudents: () =>
    request<{
      success: boolean; students: Array<{
        id: string;
        user_id?: string;
        name: string;
        email: string;
        phone: string;
        course_id: string;
        course_title: string;
        completed_lessons: number;
        total_lessons: number;
        progress: number;
        enrolled_at: string;
      }>
    }>('/instructor/students'),

  // Admin Instructors Management
  getAdminInstructors: () =>
    request<{ success: boolean; instructors: User[] }>('/admin/instructors'),

  saveAdminInstructor: (data: { name: string; email: string; phone?: string; password?: string; assigned_courses: string[] }) =>
    request<{ success: boolean; message: string; instructor: User }>('/admin/instructors', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Admin Analytics & Logs
  getAdminAnalytics: () =>
    request<{ success: boolean; analytics: AdminAnalytics }>('/admin/analytics'),

  getAdminLogs: () =>
    request<{ success: boolean; logs: ActivityLog[] }>('/admin/logs'),

  // Student 360 & Progress APIs
  getDashboardSummary: () =>
    request<{ success: boolean; summary: StudentSummary }>('/user/dashboard-summary'),

  getCourseProgressDetail: (courseId: string) =>
    request<{ success: boolean; progress: StudentCourseProgressDetail }>(`/user/course-progress/${courseId}`),

  getNotifications: () =>
    request<{ success: boolean; notifications: Notification[] }>('/user/notifications'),

  markNotificationRead: (id: string) =>
    request<{ success: boolean; message: string }>(`/user/notifications/${id}/read`, {
      method: 'POST',
    }),

  markAllNotificationsRead: () =>
    request<{ success: boolean; message: string }>('/user/notifications/mark-all-read', {
      method: 'POST',
    }),

  applyCoupon: (code: string, courseId?: string) =>
    request<{
      success: boolean;
      message: string;
      coupon: { code: string; discount_type: string; value: number; discount_amount: number; final_price: number };
    }>('/coupons/apply', {
      method: 'POST',
      body: JSON.stringify({ code, course_id: courseId }),
    }),

  // Admin Student 360
  getStudentDetail: (studentId: string) =>
    request<{
      success: boolean;
      student: User;
      enrollments: Enrollment[];
      orders: Order[];
      courses_progress: StudentDetailProfile['courses_progress'];
    }>(`/admin/students/${studentId}`),

  updateStudentStatus: (studentId: string, status: 'active' | 'suspended') =>
    request<{ success: boolean; message: string }>(`/admin/students/${studentId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    }),

  // Website CMS APIs
  getCmsContent: () =>
    request<{ success: boolean; content: CMSContent }>('/cms/content', {}, true),

  saveCmsContent: (content: CMSContent) =>
    request<{ success: boolean; message: string; content: CMSContent }>('/admin/cms/content', {
      method: 'POST',
      body: JSON.stringify(content),
    }),

  saveCmsBanners: (banners: HeroBanner[]) =>
    request<{ success: boolean; message: string; banners: HeroBanner[] }>('/admin/cms/banners', {
      method: 'POST',
      body: JSON.stringify({ banners }),
    }),

  saveCmsHighlights: (highlights: PlatformHighlight[]) =>
    request<{ success: boolean; message: string }>('/admin/cms/highlights', {
      method: 'POST',
      body: JSON.stringify({ highlights }),
    }),

  saveCmsFeatured: (data: { featured_course_ids?: string[]; featured_instructor_ids?: string[] }) =>
    request<{ success: boolean; message: string }>('/admin/cms/featured', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  saveCmsSeo: (seo: NonNullable<CMSContent['seo']>) =>
    request<{ success: boolean; message: string }>('/admin/cms/seo', {
      method: 'POST',
      body: JSON.stringify(seo),
    }),

  saveCmsFooter: (footer: NonNullable<CMSContent['footer']>) =>
    request<{ success: boolean; message: string }>('/admin/cms/footer', {
      method: 'POST',
      body: JSON.stringify(footer),
    }),

  // Admin Reviews Moderation
  getAdminReviews: () =>
    request<{ success: boolean; reviews: Review[] }>('/admin/reviews'),

  moderateReview: (id: string, is_approved: boolean) =>
    request<{ success: boolean; message: string; review: Review }>(`/admin/reviews/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ is_approved }),
    }),

  deleteAdminReview: (id: string) =>
    request<{ success: boolean; message: string }>(`/admin/reviews/${id}`, {
      method: 'DELETE',
    }),

  // Admin Memberships & Membership Orders
  getAdminMemberships: () =>
    request<{ success: boolean; memberships: MembershipPlan[] }>('/admin/memberships'),

  saveAdminMembership: (plan: Partial<MembershipPlan>) =>
    request<{ success: boolean; message: string }>('/admin/memberships', {
      method: 'POST',
      body: JSON.stringify(plan),
    }),

  deleteAdminMembership: (id: string) =>
    request<{ success: boolean; message: string }>(`/admin/memberships/${id}`, {
      method: 'DELETE',
    }),

  getAdminMembershipOrders: () =>
    request<{ success: boolean; orders: MembershipOrder[] }>('/admin/membership-orders'),

  approveMembershipOrder: (id: string) =>
    request<{ success: boolean; message: string; expires_at?: string }>(`/admin/membership-orders/${id}/approve`, {
      method: 'POST',
    }),

  rejectMembershipOrder: (id: string, reason: string) =>
    request<{ success: boolean; message: string }>(`/admin/membership-orders/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),

  // Admin Course Approval & Image Upload
  uploadImage: async (file: File): Promise<{ success: boolean; url: string; message?: string }> => {
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type.toLowerCase())) {
      throw new Error('Only JPG, JPEG, PNG, and WebP images are supported.');
    }
    if (file.size > 5 * 1024 * 1024) {
      throw new Error('Image size must be 5MB or less.');
    }
    const dataBase64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Failed to read image file.'));
      reader.readAsDataURL(file);
    });
    const res = await request<{ success: boolean; url: string; message?: string }>('/admin/upload', {
      method: 'POST',
      body: JSON.stringify({ filename: file.name, mimeType: file.type, dataBase64 }),
    });
    const apiBase = import.meta.env.VITE_API_BASE_URL;
    if (res.success && res.url && res.url.startsWith('/') && apiBase) {
      res.url = `${apiBase.replace(/\/+$/, '')}${res.url}`;
    }
    return res;
  },

  approveOrRejectCourse: (courseId: string, action: 'approve' | 'reject', reason?: string) =>
    request<{ success: boolean; message: string; course: Course }>(`/admin/courses/${courseId}/approval`, {
      method: 'POST',
      body: JSON.stringify({ action, reason }),
    }),

  // Admin Coupons
  getAdminCoupons: () =>
    request<{ success: boolean; coupons: Coupon[] }>('/admin/coupons'),

  saveAdminCoupon: (data: Partial<Coupon>) =>
    request<{ success: boolean; message: string; coupon: Coupon }>('/admin/coupons', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  deleteAdminCoupon: (id: string) =>
    request<{ success: boolean; message: string }>(`/admin/coupons/${id}`, {
      method: 'DELETE',
    }),

  // Admin Staff Users
  getAdminUsers: () =>
    request<{ success: boolean; admins: User[] }>('/admin/users'),

  saveAdminUser: (data: { name: string; email: string; phone?: string; password?: string; permissions: string[] }) =>
    request<{ success: boolean; message: string; admin: User }>('/admin/users', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // System Health & Backups
  getSystemHealth: () =>
    request<{ success: boolean; health: SystemHealth }>('/admin/system/health'),

  createSystemBackup: () =>
    request<{ success: boolean; message: string; backup: { success: boolean; backupName: string; timestamp: string } }>(
      '/admin/system/backup',
      { method: 'POST' }
    ),

  getSystemBackups: () =>
    request<{ success: boolean; backups: Array<{ name: string; created_at: string }> }>('/admin/system/backups'),

  // Payment Gateways & Verification
  getPaymentMethods: () =>
    request<{
      success: boolean;
      sslcommerz: { enabled: boolean; mode: string; label: string };
      manual: { enabled: boolean; label: string };
    }>('/payments/methods', {}, true),

  initSslCommerzPayment: (courseId: string, couponCode?: string) =>
    request<{ success: boolean; gatewayUrl: string; tranId: string; orderId: string; message?: string }>(
      '/payments/sslcommerz/init',
      {
        method: 'POST',
        body: JSON.stringify({ course_id: courseId, coupon_code: couponCode }),
      }
    ),

  // Verification & Support
  verifyCertificate: (certId: string) =>
    request<{ valid: boolean; name?: string; course?: string; issuedDate?: string; certificateId?: string; message?: string }>(
      '/verify-certificate',
      {
        method: 'POST',
        body: JSON.stringify({ certificateId: certId }),
      }
    ),

  sendContactMessage: (data: { name: string; email: string; subject: string; message: string }) =>
    request<{ success: boolean; message: string }>('/contact', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};
