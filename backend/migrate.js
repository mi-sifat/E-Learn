const fs = require('fs');
const path = require('path');
const db = require('./db');

const DATA_DIR = path.join(__dirname, 'data');
const BACKUP_DIR = path.join(__dirname, 'backups', 'pre_redesign_v3');

function runMigration() {
  console.log('=== E_Learn Phase 1 Safe Data Migration ===');

  // 1. Create pre-redesign safety backup if not already created
  if (!fs.existsSync(BACKUP_DIR)) {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
    const files = fs.readdirSync(DATA_DIR);
    files.forEach((file) => {
      const src = path.join(DATA_DIR, file);
      if (fs.statSync(src).isFile() && file.endsWith('.json')) {
        fs.copyFileSync(src, path.join(BACKUP_DIR, file));
      }
    });
    console.log('✅ Created safety backup at:', BACKUP_DIR);
  } else {
    console.log('ℹ️  Safety backup already exists at:', BACKUP_DIR);
  }

  // 2. Migrate courses.json: add modules[], level, objectives[], requirements[], course_faq[], approval_status
  const courses = db.getCourses();
  let coursesUpdated = 0;
  const migratedCourses = courses.map((course) => {
    let changed = false;
    const updated = { ...course };

    if (!Array.isArray(updated.modules) || updated.modules.length === 0) {
      const flatLessons = Array.isArray(updated.lessons) ? updated.lessons : [];
      updated.modules = [
        {
          id: 'mod-1',
          title: 'Module 01: Core Curriculum & Practical Workflows',
          description: 'Structured step-by-step lessons and downloadable project resources.',
          order: 1,
          is_published: true,
          lessons: flatLessons.map((l, idx) => ({
            ...l,
            is_free_preview: typeof l.is_free_preview === 'boolean' ? l.is_free_preview : idx === 0,
            is_published: typeof l.is_published === 'boolean' ? l.is_published : true,
          })),
        },
      ];
      changed = true;
    }

    if (!updated.level) {
      updated.level = 'Beginner to Advanced';
      changed = true;
    }
    if (!updated.language) {
      updated.language = 'Bangla';
      changed = true;
    }
    if (!updated.access_duration) {
      updated.access_duration = 'Lifetime Access';
      changed = true;
    }
    if (!Array.isArray(updated.objectives)) {
      updated.objectives = [
        'Master industry-standard tools and real-world production workflows',
        'Build portfolio-ready practical projects from scratch',
        'Download and customize commercial templates, presets, and resources',
        'Earn a verifiable digital certificate upon 100% completion',
      ];
      changed = true;
    }
    if (!Array.isArray(updated.requirements)) {
      updated.requirements = [
        'A Windows or Mac computer (or mobile for mobile-compatible tracks)',
        'Basic computer literacy and willingness to practice',
        'Internet connection for streaming HD lessons and downloading assets',
      ];
      changed = true;
    }
    if (!Array.isArray(updated.course_faq)) {
      updated.course_faq = [
        {
          q: 'এই কোর্সটি কি একদম নতুনদের জন্য উপযুক্ত?',
          a: 'হ্যাঁ, কোর্সটি একদম বেসিক থেকে শুরু করে অ্যাডভান্সড প্রজেক্ট পর্যন্ত ধাপে ধাপে সাজানো হয়েছে।',
        },
        {
          q: 'কোর্সের অ্যাক্সেস কতদিন থাকবে?',
          a: 'একবার ভর্তি হয়ে পেমেন্ট ভেরিফাইড হলে আপনি কোর্সটিতে লাইফটাইম অ্যাক্সেস পাবেন।',
        },
      ];
      changed = true;
    }
    if (!updated.approval_status) {
      updated.approval_status = 'approved';
      changed = true;
    }

    if (changed) coursesUpdated++;
    return updated;
  });

  if (coursesUpdated > 0) {
    db.saveCourses(migratedCourses);
    console.log(`✅ Migrated ${coursesUpdated} courses with structured modules & metadata.`);
  } else {
    console.log('ℹ️  Courses already up to date.');
  }

  // 3. Ensure usr-admin-1 has is_owner: true (keeping role: 'admin' for backward compatibility)
  const users = db.getUsers();
  let usersUpdated = false;
  const migratedUsers = users.map((u) => {
    if (u.id === 'usr-admin-1' && !u.is_owner) {
      usersUpdated = true;
      return {
        ...u,
        is_owner: true,
        permissions: ['*'],
      };
    }
    return u;
  });
  if (usersUpdated) {
    db.saveUsers(migratedUsers);
    console.log('✅ Marked primary admin account (usr-admin-1) as Platform Owner.');
  }

  // 4. Extend cms_content.json with banners, highlights, featured lists, stats, seo, footer
  const cms = db.getCmsContent();
  let cmsUpdated = false;

  if (!Array.isArray(cms.banners) || cms.banners.length === 0) {
    cms.banners = [
      {
        id: 'banner-1',
        title: 'Master Creative Design, Video Editing & AI Engineering',
        subtitle: 'Learn practical production workflows in Photoshop, CapCut, Premiere Pro, After Effects, and AI Software Development directly from industry mentors.',
        primary_cta_text: 'Explore Courses',
        primary_cta_url: '/courses',
        secondary_cta_text: 'Membership Plans',
        secondary_cta_url: '/memberships',
        image_url: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=1600&auto=format&fit=crop&q=80',
        order: 1,
        is_active: true,
      },
      {
        id: 'banner-2',
        title: 'Build Real-World AI Software & Prompt Workflows',
        subtitle: 'Go beyond basic prompting—design production-grade AI applications, automations, and freelance-ready digital products.',
        primary_cta_text: 'Browse AI Courses',
        primary_cta_url: '/courses?category=ai',
        secondary_cta_text: 'Verify Certificate',
        secondary_cta_url: '/certificate',
        image_url: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=1600&auto=format&fit=crop&q=80',
        order: 2,
        is_active: true,
      },
      {
        id: 'banner-3',
        title: 'Structured Modules, Free Previews & Verified Certificates',
        subtitle: 'Preview introductory lessons for free, track your progress across devices, and earn verifiable digital credentials.',
        primary_cta_text: 'Get Started Free',
        primary_cta_url: '/register',
        secondary_cta_text: 'About E_Learn',
        secondary_cta_url: '/about',
        image_url: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=1600&auto=format&fit=crop&q=80',
        order: 3,
        is_active: true,
      },
    ];
    cmsUpdated = true;
  }

  if (!Array.isArray(cms.highlights) || cms.highlights.length === 0) {
    cms.highlights = [
      {
        id: 'hl-1',
        title: 'Project-Based Practical Training',
        description: 'Every course includes downloadable project files, LUTs packs, editing presets, prompt libraries, and code boilerplates.',
        icon: 'Layers',
        order: 1,
        is_active: true,
      },
      {
        id: 'hl-2',
        title: 'Experienced Industry Mentors',
        description: 'Learn directly from practicing designers, video editors, BIM specialists, and AI engineers with real production experience.',
        icon: 'Users',
        order: 2,
        is_active: true,
      },
      {
        id: 'hl-3',
        title: 'Verifiable Digital Certificates',
        description: 'Earn authentic, database-verified digital credentials upon completing 100% of your course modules.',
        icon: 'Award',
        order: 3,
        is_active: true,
      },
    ];
    cmsUpdated = true;
  }

  if (!Array.isArray(cms.featured_course_ids)) {
    cms.featured_course_ids = migratedCourses.filter((c) => c.is_published !== false).slice(0, 6).map((c) => c.id);
    cmsUpdated = true;
  }

  if (!Array.isArray(cms.featured_instructor_ids)) {
    cms.featured_instructor_ids = migratedUsers.filter((u) => u.role === 'instructor').map((u) => u.id);
    cmsUpdated = true;
  }

  if (!Array.isArray(cms.visible_stats)) {
    cms.visible_stats = ['totalStudents', 'publishedCourses', 'activeInstructors', 'activeEnrollments'];
    cmsUpdated = true;
  }

  if (!cms.seo) {
    cms.seo = {
      meta_title: 'E_Learn — Master Creative Design, Video Editing & AI Engineering',
      meta_description: 'Professional online learning platform and course marketplace for creative design, video editing, BIM/CAD, and AI engineering.',
    };
    cmsUpdated = true;
  }

  if (!cms.footer) {
    cms.footer = {
      description: 'Empowering creative designers, video editors, BIM specialists, and future AI engineers with practical, project-based online education.',
      copyright_text: '© 2026 E_Learn Platform. All Rights Reserved.',
      address: 'Dhaka, Bangladesh',
    };
    cmsUpdated = true;
  }

  if (cmsUpdated) {
    db.saveCmsContent(cms);
    console.log('✅ Extended cms_content.json with banners, highlights, featured items, SEO & footer.');
  }

  // 5. Seed memberships.json if empty
  const memberships = db.getMemberships();
  if (!Array.isArray(memberships) || memberships.length === 0) {
    db.saveMemberships([
      {
        id: 'plan-starter',
        name: 'Starter Tier',
        description: 'Explore fundamental creative editing and AI prompt tutorials with free preview lessons.',
        monthly_price: 0,
        yearly_price: 0,
        duration_days: 3650,
        benefits: [
          'Access to free preview lessons across published courses',
          'Sample LUTs, presets & prompt cheatsheets',
          'Standard video playback quality',
        ],
        course_access: 'preview_only',
        is_popular: false,
        is_active: true,
        order: 1,
      },
      {
        id: 'plan-pro',
        name: 'Pro Creator & AI',
        description: 'Full access to all published creative, video editing, and AI courses.',
        monthly_price: 2499,
        yearly_price: 19999,
        duration_days: 30,
        benefits: [
          'Complete access to all published courses',
          'All LUTs packs, MOGRT templates & prompt libraries',
          'Official verifiable digital completion certificates',
          'Priority instructor assistance',
        ],
        course_access: 'all_courses',
        is_popular: true,
        is_active: true,
        order: 2,
      },
      {
        id: 'plan-elite',
        name: 'Elite Studio',
        description: 'Comprehensive 1-on-1 portfolio review, freelance coaching, and all-course access.',
        monthly_price: 4999,
        yearly_price: 39999,
        duration_days: 30,
        benefits: [
          'Everything in Pro Creator & AI Tier',
          '1-on-1 Portfolio & AI App review by Lead Mentors',
          'Upwork & Fiverr freelance profile optimization',
          'Dedicated priority support channel',
        ],
        course_access: 'all_courses',
        is_popular: false,
        is_active: true,
        order: 3,
      },
    ]);
    console.log('✅ Seeded memberships.json with 3 membership plans.');
  }

  // 6. Initialize remaining collections if missing
  db.saveMembershipOrders(db.getMembershipOrders());
  db.saveCertificates(db.getCertificates());
  db.saveLessonNotes(db.getLessonNotes());

  console.log('=== Migration Complete ===');
}

runMigration();
