const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = path.join(__dirname, 'data');
const JWT_SECRET = process.env.JWT_SECRET || 'elearn_super_secret_jwt_key_2026_secure_architecture';

// Helper to ensure data dir exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function readJson(filename, defaultValue = []) {
  const filePath = path.join(DATA_DIR, filename);
  try {
    if (!fs.existsSync(filePath)) {
      writeJson(filename, defaultValue);
      return defaultValue;
    }
    const data = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '');
    return JSON.parse(data || JSON.stringify(defaultValue));
  } catch (err) {
    console.error(`Error reading ${filename}:`, err);
    return defaultValue;
  }
}

function writeJson(filename, data) {
  const filePath = path.join(DATA_DIR, filename);
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
    return true;
  } catch (err) {
    console.error(`Error writing ${filename}:`, err);
    return false;
  }
}

// ==========================================
// SECURITY & CRYPTOGRAPHY HELPERS
// ==========================================

// Hash password using PBKDF2 (100,000 iterations, SHA-512)
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');
  return { hash, salt };
}

function verifyPassword(password, hash, salt) {
  const verifyHash = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');
  return hash === verifyHash;
}

// Native JWT implementation (HMAC-SHA256)
function generateToken(payload, expiresInHours = 72) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const exp = Math.floor(Date.now() / 1000) + (expiresInHours * 3600);
  const fullPayload = { ...payload, exp };

  const encode = obj => Buffer.from(JSON.stringify(obj)).toString('base64url');
  const headerB64 = encode(header);
  const payloadB64 = encode(fullPayload);

  const signature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${headerB64}.${payloadB64}`)
    .digest('base64url');

  return `${headerB64}.${payloadB64}.${signature}`;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [headerB64, payloadB64, signature] = parts;
  const expectedSig = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${headerB64}.${payloadB64}`)
    .digest('base64url');

  if (signature !== expectedSig) return null;

  try {
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (payload.exp && Math.floor(Date.now() / 1000) > payload.exp) {
      return null; // Expired
    }
    return payload;
  } catch (e) {
    return null;
  }
}

// Initialize Default Admin and Instructor Users if none exist
function initUsers() {
  const users = readJson('users.json', []);
  let modified = false;

  const hasAdmin = users.some(u => u.role === 'admin');
  if (!hasAdmin) {
    const { hash, salt } = hashPassword('admin123456');
    const defaultAdmin = {
      id: 'usr-admin-1',
      name: 'Super Admin',
      email: 'admin@elearnbd.com',
      phone: '01700-000000',
      password_hash: hash,
      salt: salt,
      role: 'admin',
      auth_provider: 'local',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80',
      enrolled_courses: ['course-revit', 'course-autocad', 'course-sketchup', 'course-3dsmax', 'course-d5render', 'course-mentorship'],
      created_at: new Date().toISOString()
    };
    users.push(defaultAdmin);
    modified = true;
    console.log('✅ Default admin user created: admin@elearnbd.com / admin123456');
  }

  const hasInstructor = users.some(u => u.role === 'instructor');
  if (!hasInstructor) {
    const { hash, salt } = hashPassword('instructor123456');
    const defaultInstructor = {
      id: 'usr-instructor-1',
      name: 'Engr. Ariful Islam',
      email: 'instructor@elearnbd.com',
      phone: '01800-000000',
      password_hash: hash,
      salt: salt,
      role: 'instructor',
      auth_provider: 'local',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80',
      assigned_courses: ['course-photoshop', 'course-capcut', 'course-premiere', 'course-revit'],
      created_at: new Date().toISOString()
    };
    users.push(defaultInstructor);
    modified = true;
    console.log('✅ Default instructor user created: instructor@elearnbd.com / instructor123456');
  }

  if (modified) {
    writeJson('users.json', users);
  }
}

initUsers();

module.exports = {
  // Security
  hashPassword,
  verifyPassword,
  generateToken,
  verifyToken,

  // Users
  getUsers: () => readJson('users.json', []),
  saveUsers: (users) => writeJson('users.json', users),
  getUserById: (id) => readJson('users.json', []).find(u => u.id === id),
  getUserByEmail: (email) => {
    if (!email) return null;
    return readJson('users.json', []).find(u => u.email.toLowerCase() === email.toLowerCase().trim());
  },

  // Courses
  getCourses: () => readJson('courses.json', []),
  saveCourses: (courses) => writeJson('courses.json', courses),
  getCourseById: (id) => readJson('courses.json', []).find(c => c.id === id),

  // Reviews
  getReviews: () => readJson('reviews.json', []),
  saveReviews: (reviews) => writeJson('reviews.json', reviews),

  // Enrollments
  getEnrollments: () => readJson('enrollments.json', []),
  saveEnrollments: (enrollments) => writeJson('enrollments.json', enrollments),
  getEnrollment: (userIdOrEmail, courseId) => {
    const enrollments = readJson('enrollments.json', []);
    const cleanId = (userIdOrEmail || '').toLowerCase().trim();
    return enrollments.find(e => 
      (e.user_id === userIdOrEmail || (e.email && e.email.toLowerCase().trim() === cleanId)) &&
      e.course_id === courseId
    );
  },

  // Orders & Transactions
  getOrders: () => readJson('orders.json', []),
  saveOrders: (orders) => writeJson('orders.json', orders),
  getOrderById: (id) => {
    const orders = readJson('orders.json', []);
    return orders.find(o => o.id === id || o.order_number === id);
  },

  // Categories
  getCategories: () => readJson('categories.json', []),
  saveCategories: (categories) => writeJson('categories.json', categories),
  getCategoryById: (id) => readJson('categories.json', []).find(c => c.id === id),

  // Activity Logs
  getLogs: () => readJson('logs.json', []),
  saveLogs: (logs) => writeJson('logs.json', logs),
  addLog: (entry) => {
    const logs = readJson('logs.json', []);
    const newLog = {
      id: 'log-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
      timestamp: new Date().toISOString(),
      ...entry
    };
    logs.unshift(newLog);
    // Keep max 500 logs
    writeJson('logs.json', logs.slice(0, 500));
    return newLog;
  },

  // Settings
  getSettings: () => readJson('settings.json', {}),
  saveSettings: (settings) => writeJson('settings.json', settings),

  // Notifications
  getNotifications: () => readJson('notifications.json', []),
  saveNotifications: (notifs) => writeJson('notifications.json', notifs),
  addNotification: (notif) => {
    const notifs = readJson('notifications.json', []);
    const newNotif = {
      id: 'notif-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
      created_at: new Date().toISOString(),
      is_read: false,
      ...notif
    };
    notifs.unshift(newNotif);
    writeJson('notifications.json', notifs);
    return newNotif;
  },

  // Coupons
  getCoupons: () => readJson('coupons.json', []),
  saveCoupons: (coupons) => writeJson('coupons.json', coupons),
  getCouponByCode: (code) => {
    if (!code) return null;
    const coupons = readJson('coupons.json', []);
    return coupons.find(c => c.code.toUpperCase() === code.trim().toUpperCase());
  },

  // Website CMS Content
  getCmsContent: () => readJson('cms_content.json', {}),
  saveCmsContent: (content) => writeJson('cms_content.json', content),

  // Memberships & Membership Orders
  getMemberships: () => readJson('memberships.json', []),
  saveMemberships: (plans) => writeJson('memberships.json', plans),
  getMembershipOrders: () => readJson('membership_orders.json', []),
  saveMembershipOrders: (orders) => writeJson('membership_orders.json', orders),

  // Certificates
  getCertificates: () => readJson('certificates.json', []),
  saveCertificates: (certs) => writeJson('certificates.json', certs),

  // Student Lesson Notes
  getLessonNotes: () => readJson('lesson_notes.json', []),
  saveLessonNotes: (notes) => writeJson('lesson_notes.json', notes),

  // Database Backups & Snapshots
  createBackup: () => {
    const backupDir = path.join(__dirname, 'backups');
    if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir, { recursive: true });
    const backupName = 'backup_' + new Date().toISOString().replace(/[:.]/g, '-');
    const targetDir = path.join(backupDir, backupName);
    fs.mkdirSync(targetDir, { recursive: true });

    const files = fs.readdirSync(DATA_DIR);
    files.forEach(file => {
      const src = path.join(DATA_DIR, file);
      if (fs.statSync(src).isFile() && file.endsWith('.json')) {
        fs.copyFileSync(src, path.join(targetDir, file));
      }
    });
    return { success: true, backupName, timestamp: new Date().toISOString() };
  },

  listBackups: () => {
    const backupDir = path.join(__dirname, 'backups');
    if (!fs.existsSync(backupDir)) return [];
    return fs.readdirSync(backupDir)
      .filter(f => fs.statSync(path.join(backupDir, f)).isDirectory())
      .map(name => ({
        name,
        created_at: fs.statSync(path.join(backupDir, name)).birthtime.toISOString()
      }))
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }
};
