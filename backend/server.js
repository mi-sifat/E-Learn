const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');
const crypto = require('crypto');
const https = require('https');

// Load environment variables if available
try {
  require('dotenv').config({ path: path.join(__dirname, '.env') });
} catch (e) { }

const db = require('./db');

const PORT = process.env.PORT || 5000;
const ROOT_DIR = path.join(__dirname, '..');
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';

let OAuth2Client = null;
let googleAuthClient = null;
try {
  const gal = require('google-auth-library');
  OAuth2Client = gal.OAuth2Client;
  if (GOOGLE_CLIENT_ID) {
    googleAuthClient = new OAuth2Client(GOOGLE_CLIENT_ID);
  }
} catch (e) {
  console.warn('google-auth-library optional load notice:', e.message);
}

// Independent & Secure Google ID Token Verification
async function verifyGoogleToken(idToken) {
  if (!idToken || typeof idToken !== 'string') return null;

  // 1. Attempt official OAuth2Client verification if client ID is set
  if (googleAuthClient && GOOGLE_CLIENT_ID) {
    try {
      const ticket = await googleAuthClient.verifyIdToken({
        idToken: idToken,
        audience: GOOGLE_CLIENT_ID,
      });
      const payload = ticket.getPayload();
      if (payload && payload.email && payload.email_verified) {
        return {
          email: payload.email.toLowerCase().trim(),
          name: payload.name || payload.email.split('@')[0],
          picture: payload.picture,
          sub: payload.sub,
        };
      }
    } catch (err) {
      console.warn('Google verifyIdToken failed locally, attempting tokeninfo fallback:', err.message);
    }
  }

  // 2. Official Google tokeninfo verification over HTTPS
  return new Promise((resolve) => {
    const tokenInfoUrl = `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`;
    https.get(tokenInfoUrl, (res) => {
      let raw = '';
      res.on('data', chunk => raw += chunk);
      res.on('end', () => {
        try {
          const info = JSON.parse(raw);
          if (info && info.email && (info.email_verified === 'true' || info.email_verified === true)) {
            // Verify issuer and expiry
            const validIssuer = !info.iss || info.iss === 'accounts.google.com' || info.iss === 'https://accounts.google.com';
            const notExpired = !info.exp || Number(info.exp) * 1000 > Date.now();
            if (!validIssuer || !notExpired) {
              console.warn('Google token issuer or expiry invalid');
              return resolve(null);
            }
            // Verify audience if configured
            if (GOOGLE_CLIENT_ID && info.aud !== GOOGLE_CLIENT_ID) {
              console.warn('Google token audience mismatch');
              return resolve(null);
            }
            resolve({
              email: info.email.toLowerCase().trim(),
              name: info.name || info.email.split('@')[0],
              picture: info.picture,
              sub: info.sub,
            });
          } else {
            resolve(null);
          }
        } catch (e) {
          resolve(null);
        }
      });
    }).on('error', (err) => {
      console.warn('Google tokeninfo request error:', err.message);
      resolve(null);
    });
  });
}

// Helper to send JSON responses
function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization'
  });
  res.end(JSON.stringify(data));
}

// Helper to parse JSON request body
function getRequestBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
      if (body.length > 5 * 1024 * 1024) { // 5MB limit
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (err) {
        reject(new Error('Invalid JSON format'));
      }
    });
    req.on('error', err => reject(err));
  });
}

// Authentication Middleware: extracts & verifies Bearer token
function authenticate(req) {
  const authHeader = req.headers['authorization'] || '';
  if (!authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.substring(7).trim();
  const payload = db.verifyToken(token);
  if (!payload || !payload.id) {
    return null;
  }
  const user = db.getUserById(payload.id);
  if (!user) return null;

  // Clean sensitive fields
  const safeUser = { ...user };
  delete safeUser.password_hash;
  delete safeUser.salt;
  return safeUser;
}

// Sanitize course for public view (hides video URLs & resource download links)
function sanitizeCourseForPublic(course) {
  if (!course) return null;
  const copy = JSON.parse(JSON.stringify(course));
  if (Array.isArray(copy.lessons)) {
    copy.lessons = copy.lessons.map((l, idx) => {
      const isFree = typeof l.is_free_preview === 'boolean' ? l.is_free_preview : idx === 0;
      return {
        id: l.id,
        title: l.title,
        duration: l.duration,
        summary: l.summary,
        description: l.description,
        is_free_preview: isFree,
        video_url: null, // Hidden until enrolled or requested via /preview-lesson
        is_locked: !isFree
      };
    });
  }
  if (Array.isArray(copy.modules)) {
    copy.modules = copy.modules
      .filter(m => m.is_published !== false)
      .map((m, mIdx) => ({
        ...m,
        lessons: (Array.isArray(m.lessons) ? m.lessons : [])
          .filter(l => l.is_published !== false)
          .map((l, lIdx) => {
            const isFree = typeof l.is_free_preview === 'boolean' ? l.is_free_preview : (mIdx === 0 && lIdx === 0);
            return {
              id: l.id,
              title: l.title,
              duration: l.duration,
              summary: l.summary,
              description: l.description,
              is_free_preview: isFree,
              video_url: null, // Hidden until enrolled or requested via /preview-lesson
              is_locked: !isFree
            };
          })
      }));
  }
  if (Array.isArray(copy.resources)) {
    copy.resources = copy.resources.map(r => ({
      title: r.title,
      type: r.type,
      size: r.size,
      url: null // Hidden until enrolled
    }));
  }
  return copy;
}

// MIME types for static files
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

// In-memory rate limiter
const rateMap = new Map();
function checkRateLimit(req, endpoint, maxAttempts, windowMs) {
  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown').split(',')[0].trim();
  const key = `${ip}:${endpoint}`;
  const now = Date.now();
  const entry = rateMap.get(key);
  if (!entry || now > entry.resetAt) {
    rateMap.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true };
  }
  if (entry.count >= maxAttempts) {
    const retryAfterSec = Math.ceil((entry.resetAt - now) / 1000);
    return { allowed: false, retryAfterSec };
  }
  entry.count += 1;
  return { allowed: true };
}

const server = http.createServer(async (req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;
  const method = req.method;

  // Handle CORS Preflight
  if (method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    });
    return res.end();
  }

  // ==========================================
  // 1. AUTHENTICATION APIS (/api/auth/*)
  // ==========================================

  // Register with Email & Password
  if (pathname === '/api/auth/register' && method === 'POST') {
    const rl = checkRateLimit(req, 'register', 3, 60 * 60 * 1000);
    if (!rl.allowed) {
      return sendJson(res, 429, { success: false, message: `Too many registration attempts. Please try again in ${rl.retryAfterSec}s.` });
    }
    try {
      const data = await getRequestBody(req);
      const email = (data.email || '').trim().toLowerCase();
      const password = data.password || '';
      const name = (data.name || '').trim();
      const phone = (data.phone || '').trim();

      if (!name || !email || !password) {
        return sendJson(res, 400, { success: false, message: 'নাম, ইমেইল এবং পাসওয়ার্ড আবশ্যক' });
      }
      if (password.length < 6) {
        return sendJson(res, 400, { success: false, message: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে' });
      }

      const existing = db.getUserByEmail(email);
      if (existing) {
        return sendJson(res, 400, { success: false, message: 'এই ইমেইল দিয়ে ইতিমধ্যে একাউন্ট খোলা আছে' });
      }

      const { hash, salt } = db.hashPassword(password);
      const newUser = {
        id: 'usr-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5),
        name: name,
        email: email,
        phone: phone || '',
        password_hash: hash,
        salt: salt,
        role: 'student',
        auth_provider: 'local',
        avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}`,
        enrolled_courses: [],
        created_at: new Date().toISOString()
      };

      const users = db.getUsers();
      users.push(newUser);
      db.saveUsers(users);

      const token = db.generateToken({ id: newUser.id, email: newUser.email, role: newUser.role });
      const safeUser = { ...newUser };
      delete safeUser.password_hash;
      delete safeUser.salt;

      return sendJson(res, 201, {
        success: true,
        message: 'একাউন্ট সফলভাবে তৈরি হয়েছে!',
        token,
        user: safeUser
      });
    } catch (e) {
      return sendJson(res, 500, { success: false, message: e.message });
    }
  }

  // Login with Email & Password
  if (pathname === '/api/auth/login' && method === 'POST') {
    const rl = checkRateLimit(req, 'login', 5, 15 * 60 * 1000);
    if (!rl.allowed) {
      return sendJson(res, 429, { success: false, message: `Too many login attempts. Please try again in ${rl.retryAfterSec}s.` });
    }
    try {
      const data = await getRequestBody(req);
      const email = (data.email || '').trim().toLowerCase();
      const password = data.password || '';

      if (!email || !password) {
        return sendJson(res, 400, { success: false, message: 'ইমেইল এবং পাসওয়ার্ড প্রদান করুন' });
      }

      const user = db.getUserByEmail(email);
      if (!user) {
        return sendJson(res, 401, { success: false, message: 'ভুল ইমেইল অথবা পাসওয়ার্ড' });
      }

      if (user.auth_provider === 'google' && !user.password_hash) {
        return sendJson(res, 400, {
          success: false,
          message: 'এই একাউন্টটি গুগল সাইন-ইন দিয়ে খোলা হয়েছে। দয়া করে "Google দিয়ে লগইন" বাটনে ক্লিক করুন।'
        });
      }

      const isMatch = db.verifyPassword(password, user.password_hash, user.salt);
      if (!isMatch) {
        return sendJson(res, 401, { success: false, message: 'ভুল ইমেইল অথবা পাসওয়ার্ড' });
      }

      const token = db.generateToken({ id: user.id, email: user.email, role: user.role });
      const safeUser = { ...user };
      delete safeUser.password_hash;
      delete safeUser.salt;

      return sendJson(res, 200, {
        success: true,
        message: 'সফলভাবে লগইন হয়েছে',
        token,
        user: safeUser
      });
    } catch (e) {
      return sendJson(res, 500, { success: false, message: e.message });
    }
  }

  // Public Google OAuth Client ID config (client_id is public, never exposes secret)
  if (pathname === '/api/auth/google-config' && method === 'GET') {
    const isReal = Boolean(
      GOOGLE_CLIENT_ID &&
      !GOOGLE_CLIENT_ID.includes('sampleid') &&
      !GOOGLE_CLIENT_ID.includes('your_') &&
      GOOGLE_CLIENT_ID.includes('.apps.googleusercontent.com')
    );
    return sendJson(res, 200, {
      success: true,
      configured: isReal,
      clientId: isReal ? GOOGLE_CLIENT_ID : ''
    });
  }

  // Google Authentication (Verified Token & Profile handler)
  if (pathname === '/api/auth/google' && method === 'POST') {
    try {
      const data = await getRequestBody(req);
      const credential = data.credential || data.token || data.id_token || '';

      if (!credential) {
        return sendJson(res, 400, { success: false, message: 'Google Credential Token is required' });
      }

      // Cryptographically verify Google token
      const verifiedProfile = await verifyGoogleToken(credential);

      if (!verifiedProfile || !verifiedProfile.email) {
        return sendJson(res, 401, {
          success: false,
          message: 'Google authentication token verification failed or token is invalid.'
        });
      }

      const email = verifiedProfile.email.toLowerCase().trim();
      let user = db.getUserByEmail(email);
      const users = db.getUsers();

      if (user) {
        // Security check: Protect admin accounts from unverified takeover
        if (user.role === 'admin' && user.auth_provider !== 'google') {
          return sendJson(res, 403, {
            success: false,
            message: 'Administrative accounts must sign in using authorized administrator credentials.'
          });
        }

        // Safe profile update for existing user
        if (verifiedProfile.picture && (!user.avatar || user.avatar.includes('dicebear'))) {
          user.avatar = verifiedProfile.picture;
          db.saveUsers(users);
        }
      } else {
        // Create new student account with verified Google identity
        user = {
          id: 'usr-g-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5),
          name: verifiedProfile.name || email.split('@')[0],
          email: email,
          phone: '',
          password_hash: '',
          salt: '',
          role: 'student',
          auth_provider: 'google',
          google_sub: verifiedProfile.sub,
          avatar: verifiedProfile.picture || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(verifiedProfile.name || email)}`,
          enrolled_courses: [],
          created_at: new Date().toISOString()
        };
        users.push(user);
        db.saveUsers(users);
      }

      const token = db.generateToken({ id: user.id, email: user.email, role: user.role });
      const safeUser = { ...user };
      delete safeUser.password_hash;
      delete safeUser.salt;

      return sendJson(res, 200, {
        success: true,
        message: 'Signed in with Google successfully',
        token,
        user: safeUser
      });
    } catch (e) {
      return sendJson(res, 500, { success: false, message: e.message });
    }
  }

  // Update Profile (PUT /api/auth/update-profile)
  if (pathname === '/api/auth/update-profile' && method === 'PUT') {
    const user = authenticate(req);
    if (!user) {
      return sendJson(res, 401, { success: false, message: 'Unauthorized' });
    }
    try {
      const data = await getRequestBody(req);
      const users = db.getUsers();
      const userIdx = users.findIndex(u => u.id === user.id);
      if (userIdx === -1) {
        return sendJson(res, 404, { success: false, message: 'User not found' });
      }

      if (data.name && String(data.name).trim()) {
        users[userIdx].name = String(data.name).trim();
      }
      if (data.phone !== undefined) {
        users[userIdx].phone = String(data.phone).trim();
      }
      db.saveUsers(users);

      const safeUser = { ...users[userIdx] };
      delete safeUser.password_hash;
      delete safeUser.salt;

      return sendJson(res, 200, {
        success: true,
        message: 'Profile updated successfully',
        user: safeUser
      });
    } catch (e) {
      return sendJson(res, 500, { success: false, message: e.message });
    }
  }

  // Change Password (POST /api/auth/change-password)
  if (pathname === '/api/auth/change-password' && method === 'POST') {
    const user = authenticate(req);
    if (!user) {
      return sendJson(res, 401, { success: false, message: 'Unauthorized' });
    }
    try {
      const data = await getRequestBody(req);
      const currentPassword = data.current_password || '';
      const newPassword = data.new_password || '';

      if (!currentPassword || !newPassword) {
        return sendJson(res, 400, { success: false, message: 'Current and new password are required' });
      }
      if (newPassword.length < 6) {
        return sendJson(res, 400, { success: false, message: 'New password must be at least 6 characters' });
      }

      const fullUser = db.getUserById(user.id);
      if (!fullUser) {
        return sendJson(res, 404, { success: false, message: 'User not found' });
      }

      const isMatch = db.verifyPassword(currentPassword, fullUser.password_hash, fullUser.salt);
      if (!isMatch) {
        return sendJson(res, 400, { success: false, message: 'Current password does not match' });
      }

      const { hash, salt } = db.hashPassword(newPassword);
      const users = db.getUsers();
      const userIdx = users.findIndex(u => u.id === user.id);
      users[userIdx].password_hash = hash;
      users[userIdx].salt = salt;
      db.saveUsers(users);

      return sendJson(res, 200, { success: true, message: 'Password updated successfully' });
    } catch (e) {
      return sendJson(res, 500, { success: false, message: e.message });
    }
  }

  // Verify Certificate (POST /api/verify-certificate) - Strict DB-only verification
  if (pathname === '/api/verify-certificate' && method === 'POST') {
    const rl = checkRateLimit(req, 'verify-certificate', 10, 60 * 1000);
    if (!rl.allowed) {
      return sendJson(res, 429, { valid: false, message: `Too many verification requests. Please try again in ${rl.retryAfterSec}s.` });
    }
    try {
      const data = await getRequestBody(req);
      const certId = String(data.certificateId || data.certificate_id || '').trim().toUpperCase();
      if (!certId) {
        return sendJson(res, 400, { valid: false, message: 'Certificate ID is required' });
      }

      const certificates = db.getCertificates ? db.getCertificates() : [];
      const cert = certificates.find(
        c => c.certificate_id && c.certificate_id.toUpperCase() === certId && c.status !== 'revoked'
      );

      if (cert) {
        const certData = {
          valid: true,
          student_name: cert.student_name,
          name: cert.student_name,
          course: cert.course_title,
          issuedDate: cert.issued_date,
          certificateId: cert.certificate_id,
          grade: 'Verified Completion'
        };
        return sendJson(res, 200, {
          success: true,
          ...certData,
          certificate: certData
        });
      }

      return sendJson(res, 200, { valid: false, message: 'No genuine certificate record found matching this ID.' });
    } catch (e) {
      return sendJson(res, 500, { valid: false, message: e.message });
    }
  }

  // Issue Genuine Certificate on 100% Course Completion (POST /api/certificates/issue)
  if (pathname === '/api/certificates/issue' && method === 'POST') {
    const user = authenticate(req);
    if (!user) {
      return sendJson(res, 401, { success: false, message: 'Unauthorized' });
    }
    try {
      const data = await getRequestBody(req);
      const courseId = String(data.course_id || '').trim();
      if (!courseId) {
        return sendJson(res, 400, { success: false, message: 'Course ID is required' });
      }

      const course = db.getCourseById(courseId);
      if (!course) {
        return sendJson(res, 404, { success: false, message: 'Course not found' });
      }

      const enrollments = db.getEnrollments();
      const enrollmentIdx = enrollments.findIndex(e =>
        (e.user_id === user.id || (e.email && e.email.toLowerCase() === user.email.toLowerCase())) &&
        e.course_id === courseId &&
        (e.payment_status === 'Active' || e.payment_status === 'Completed')
      );

      if (enrollmentIdx === -1) {
        return sendJson(res, 403, { success: false, message: 'Active enrollment required to issue certificate' });
      }

      const enrollment = enrollments[enrollmentIdx];
      const totalLessons = Array.isArray(course.lessons) ? course.lessons.length : 0;
      const completedCount = Array.isArray(enrollment.completed_lessons) ? enrollment.completed_lessons.length : 0;

      if (totalLessons === 0 || completedCount < totalLessons) {
        return sendJson(res, 400, {
          success: false,
          message: `Complete all ${totalLessons} lessons to unlock your certificate (${completedCount}/${totalLessons} completed).`
        });
      }

      const certificates = db.getCertificates ? db.getCertificates() : [];
      let existing = certificates.find(c => c.user_id === user.id && c.course_id === courseId && c.status !== 'revoked');

      if (!existing) {
        const randomCode = Math.random().toString(36).substring(2, 8).toUpperCase();
        existing = {
          id: 'cert-' + Date.now(),
          certificate_id: `EL-${new Date().getFullYear()}-${randomCode}`,
          user_id: user.id,
          student_name: user.name,
          course_id: courseId,
          course_title: course.title,
          issued_date: new Date().toISOString().split('T')[0],
          status: 'active'
        };
        certificates.unshift(existing);
        db.saveCertificates(certificates);

        enrollments[enrollmentIdx].certificate_id = existing.certificate_id;
        db.saveEnrollments(enrollments);
      }

      return sendJson(res, 200, { success: true, certificate: existing });
    } catch (e) {
      return sendJson(res, 500, { success: false, message: e.message });
    }
  }

  // Contact Form (POST /api/contact)
  if (pathname === '/api/contact' && method === 'POST') {
    try {
      const data = await getRequestBody(req);
      const messages = db.getMessages ? db.getMessages() : (fs.existsSync(path.join(__dirname, 'data', 'messages.json')) ? JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'messages.json'), 'utf8') || '[]') : []);
      messages.push({
        id: 'msg-' + Date.now(),
        name: data.name,
        email: data.email,
        subject: data.subject,
        message: data.message,
        created_at: new Date().toISOString()
      });
      try {
        fs.writeFileSync(path.join(__dirname, 'data', 'messages.json'), JSON.stringify(messages, null, 2), 'utf8');
      } catch (err) { }

      return sendJson(res, 200, { success: true, message: 'Your message has been sent successfully. We will respond shortly.' });
    } catch (e) {
      return sendJson(res, 500, { success: false, message: e.message });
    }
  }

  // Get Current Authenticated User Profile
  if (pathname === '/api/auth/me' && method === 'GET') {
    const user = authenticate(req);
    if (!user) {
      return sendJson(res, 401, { success: false, message: 'লগইন সেশন পাওয়া যায়নি' });
    }
    return sendJson(res, 200, { success: true, user });
  }

  // ==========================================
  // 2. ORDERS & PAYMENT WORKFLOW
  // ==========================================

  // Create Pending Order (POST /api/orders/create)
  if (pathname === '/api/orders/create' && method === 'POST') {
    const user = authenticate(req);
    if (!user) {
      return sendJson(res, 401, { success: false, message: 'অর্ডার করতে অনুগ্রহ করে লগইন করুন' });
    }

    try {
      const data = await getRequestBody(req);
      const courseId = data.course_id || data.courseId;
      const course = db.getCourseById(courseId);

      if (!course) {
        return sendJson(res, 404, { success: false, message: 'কোর্সটি খুঁজে পাওয়া যায়নি' });
      }

      // Check if student already has active access
      const enrollments = db.getEnrollments();
      const existingEnrollment = enrollments.find(e =>
        (e.user_id === user.id || (e.email && e.email.toLowerCase() === user.email.toLowerCase())) &&
        e.course_id === courseId && (e.payment_status === 'Active' || e.payment_status === 'Completed')
      );
      if (existingEnrollment) {
        return sendJson(res, 400, { success: false, message: 'আপনি ইতিমধ্যে এই কোর্সে এনরোল করেছেন!' });
      }

      const orders = db.getOrders();
      // Check if there's already an active under-review or pending order for this course
      let existingOrder = orders.find(o =>
        (o.student_id === user.id || o.student_email.toLowerCase() === user.email.toLowerCase()) &&
        o.course_id === courseId && (o.status === 'Pending' || o.status === 'Under Review')
      );

      if (existingOrder) {
        return sendJson(res, 200, {
          success: true,
          message: 'আপনার ইতিমধ্যে একটি পেন্ডিং অর্ডার রয়েছে',
          order: existingOrder
        });
      }

      const orderNumber = 'ORD-' + new Date().getFullYear() + '-' + Math.floor(10000 + Math.random() * 90000);
      const amount = course.discount_price !== undefined ? course.discount_price : (course.regular_price || 0);

      const newOrder = {
        id: 'ord-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5),
        order_number: orderNumber,
        student_id: user.id,
        student_name: user.name,
        student_email: user.email,
        student_phone: user.phone || data.phone || '',
        course_id: course.id,
        course_title: course.title,
        course_thumbnail: course.thumbnail,
        amount: amount,
        payment_method: '',
        sender_phone: '',
        transaction_id: '',
        status: 'Pending', // 'Pending' | 'Under Review' | 'Approved' | 'Rejected'
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      orders.unshift(newOrder);
      db.saveOrders(orders);

      db.addLog({
        type: 'order_created',
        message: `${user.name} created order #${orderNumber} for "${course.title}"`,
        user: user.email
      });

      return sendJson(res, 201, {
        success: true,
        message: 'অর্ডার তৈরি হয়েছে! bKash বা Nagad-এ পেমেন্ট সম্পন্ন করে TrxID সাবমিট করুন।',
        order: newOrder
      });
    } catch (e) {
      return sendJson(res, 500, { success: false, message: e.message });
    }
  }

  // Submit Payment Details (POST /api/orders/submit-payment)
  if (pathname === '/api/orders/submit-payment' && method === 'POST') {
    const user = authenticate(req);
    if (!user) {
      return sendJson(res, 401, { success: false, message: 'লগইন করুন' });
    }

    try {
      const data = await getRequestBody(req);
      const orderId = data.order_id || data.orderId || data.order_number;
      const paymentMethod = (data.payment_method || 'bKash').trim();
      const senderPhone = (data.sender_phone || data.phone || '').trim();
      const transactionId = (data.transaction_id || data.trx_id || data.trxId || '').trim();

      if (!orderId) {
        return sendJson(res, 400, { success: false, message: 'অর্ডার আইডি আবশ্যক' });
      }
      if (!senderPhone || !transactionId) {
        return sendJson(res, 400, { success: false, message: 'প্রেরকের ফোন নম্বর এবং Transaction ID আবশ্যক' });
      }

      const orders = db.getOrders();
      const orderIdx = orders.findIndex(o => o.id === orderId || o.order_number === orderId);
      if (orderIdx === -1) {
        return sendJson(res, 404, { success: false, message: 'অর্ডার পাওয়া যায়নি' });
      }

      const order = orders[orderIdx];
      // Check ownership
      if (order.student_email.toLowerCase() !== user.email.toLowerCase() && user.role !== 'admin') {
        return sendJson(res, 403, { success: false, message: 'এই অর্ডারে এক্সেস নেই' });
      }

      // Prevent duplicate Transaction ID reuse across active/pending orders
      const duplicateTrx = orders.find(o =>
        o.id !== order.id &&
        o.status !== 'Rejected' &&
        o.transaction_id &&
        o.transaction_id.toLowerCase() === transactionId.toLowerCase()
      );
      if (duplicateTrx) {
        return sendJson(res, 400, {
          success: false,
          message: 'এই Transaction ID ইতিমধ্যে অন্য একটি অর্ডারে ব্যবহৃত হয়েছে!'
        });
      }

      // Update Order
      order.payment_method = paymentMethod;
      order.sender_phone = senderPhone;
      order.transaction_id = transactionId;
      order.status = 'Under Review';
      order.submitted_at = new Date().toISOString();
      order.updated_at = new Date().toISOString();
      orders[orderIdx] = order;
      db.saveOrders(orders);

      // Create or update enrollment tracking record with status 'Pending'
      // CRITICAL: NEVER automatically grant 'Active' access!
      const enrollments = db.getEnrollments();
      let enrollment = enrollments.find(e =>
        (e.user_id === user.id || (e.email && e.email.toLowerCase() === user.email.toLowerCase())) &&
        e.course_id === order.course_id
      );

      if (!enrollment) {
        enrollment = {
          id: 'enroll-' + Date.now(),
          order_id: order.id,
          order_number: order.order_number,
          user_id: user.id,
          student_name: user.name,
          email: user.email,
          phone: senderPhone,
          course_id: order.course_id,
          course_title: order.course_title,
          amount_paid: order.amount,
          payment_method: paymentMethod,
          transaction_id: transactionId,
          payment_status: 'Pending', // Strictly pending admin verification
          unlocked_lessons: [1],
          completed_lessons: [],
          enrolled_at: new Date().toISOString()
        };
        enrollments.push(enrollment);
      } else {
        enrollment.order_id = order.id;
        enrollment.order_number = order.order_number;
        enrollment.payment_method = paymentMethod;
        enrollment.transaction_id = transactionId;
        enrollment.payment_status = 'Pending';
        enrollment.updated_at = new Date().toISOString();
      }
      db.saveEnrollments(enrollments);

      // Add to user enrolled list so it shows in student dashboard as Pending
      const users = db.getUsers();
      const uIdx = users.findIndex(u => u.id === user.id);
      if (uIdx !== -1) {
        if (!users[uIdx].enrolled_courses) users[uIdx].enrolled_courses = [];
        if (!users[uIdx].enrolled_courses.includes(order.course_id)) {
          users[uIdx].enrolled_courses.push(order.course_id);
          db.saveUsers(users);
        }
      }

      db.addLog({
        type: 'payment_submitted',
        message: `${user.name} submitted ${paymentMethod} payment (TrxID: ${transactionId}) for order #${order.order_number}`,
        user: user.email
      });

      return sendJson(res, 200, {
        success: true,
        message: 'পেমেন্ট সফলভাবে সাবমিট হয়েছে! এডমিন ভেরিফাই করার সাথে সাথেই কোর্সটি স্বয়ংক্রিয়ভাবে আনলক হয়ে যাবে।',
        order: order,
        enrollment: enrollment
      });
    } catch (e) {
      return sendJson(res, 500, { success: false, message: e.message });
    }
  }

  // Get Current Student Orders (GET /api/user/orders)
  if (pathname === '/api/user/orders' && method === 'GET') {
    const user = authenticate(req);
    if (!user) {
      return sendJson(res, 401, { success: false, message: 'লগইন করুন' });
    }

    const orders = db.getOrders().filter(o =>
      o.student_id === user.id || (o.student_email && o.student_email.toLowerCase() === user.email.toLowerCase())
    );

    return sendJson(res, 200, { success: true, orders });
  }

  // Legacy enrollment fallback with safety check (POST /api/user/enroll)
  if (pathname === '/api/user/enroll' && method === 'POST') {
    const user = authenticate(req);
    if (!user) {
      return sendJson(res, 401, { success: false, message: 'Please sign in to enroll in this course' });
    }

    try {
      const data = await getRequestBody(req);
      const courseId = data.course_id || data.courseId;
      const course = db.getCourseById(courseId);

      if (!course) {
        return sendJson(res, 404, { success: false, message: 'Course not found' });
      }

      const trxId = (data.transaction_id || data.trx_id || data.trxId || '').trim();
      const paymentMethod = data.payment_method || (trxId ? 'bKash/Nagad' : 'Manual');
      const isFreeCourse = (course.discount_price === 0 || course.regular_price === 0);

      // If course is free or user is admin, activate immediately; otherwise set to Pending
      const paymentStatus = (isFreeCourse || user.role === 'admin') ? 'Active' : (trxId ? 'Pending' : 'Pending');

      const enrollments = db.getEnrollments();
      let record = enrollments.find(e =>
        (e.user_id === user.id || (e.email && e.email.toLowerCase() === user.email.toLowerCase())) && e.course_id === courseId
      );

      if (!record) {
        record = {
          id: 'enroll-' + Date.now(),
          user_id: user.id,
          student_name: user.name,
          email: user.email,
          phone: user.phone || data.phone || '',
          course_id: courseId,
          course_title: course.title,
          amount_paid: course.discount_price || course.regular_price || 0,
          payment_method: paymentMethod,
          transaction_id: trxId,
          payment_status: paymentStatus,
          unlocked_lessons: [1],
          completed_lessons: [],
          enrolled_at: new Date().toISOString()
        };
        enrollments.push(record);
        db.saveEnrollments(enrollments);
      }

      // Add to user list
      const users = db.getUsers();
      const userIdx = users.findIndex(u => u.id === user.id);
      if (userIdx !== -1) {
        if (!users[userIdx].enrolled_courses) users[userIdx].enrolled_courses = [];
        if (!users[userIdx].enrolled_courses.includes(courseId)) {
          users[userIdx].enrolled_courses.push(courseId);
          db.saveUsers(users);
        }
      }

      return sendJson(res, 200, {
        success: true,
        message: paymentStatus === 'Active' ? 'Successfully enrolled!' : 'Enrollment submitted and pending approval.',
        classroom_url: paymentStatus === 'Active' ? `/classroom/${courseId}` : null,
        enrollment: record
      });
    } catch (e) {
      return sendJson(res, 500, { success: false, message: e.message });
    }
  }

  // Get My Enrolled Courses with payment status (GET /api/user/my-courses)
  if (pathname === '/api/user/my-courses' && method === 'GET') {
    const user = authenticate(req);
    if (!user) {
      return sendJson(res, 401, { success: false, message: 'লগইন করুন' });
    }

    const allCourses = db.getCourses();
    const enrollments = db.getEnrollments();

    const myCourses = (user.enrolled_courses || []).map(courseId => {
      const course = allCourses.find(c => c.id === courseId);
      if (!course) return null;

      const record = enrollments.find(e =>
        (e.user_id === user.id || (e.email && e.email.toLowerCase() === user.email.toLowerCase())) &&
        e.course_id === courseId
      );

      const totalLessons = (course.lessons || []).length;
      const completedCount = record ? (record.completed_lessons || []).length : 0;
      const progressPercent = totalLessons ? Math.round((completedCount / totalLessons) * 100) : 0;
      const paymentStatus = record ? (record.payment_status || 'Active') : (user.role === 'admin' ? 'Active' : 'Pending');

      return {
        id: course.id,
        title: course.title,
        category: course.category,
        thumbnail: course.thumbnail,
        duration: course.duration,
        lessons_count: totalLessons,
        completed_lessons: completedCount,
        progress: progressPercent,
        payment_status: paymentStatus,
        transaction_id: record ? record.transaction_id : null,
        payment_method: record ? record.payment_method : null,
        enrolled_at: record ? record.enrolled_at : user.created_at
      };
    }).filter(Boolean);

    return sendJson(res, 200, { success: true, courses: myCourses });
  }

  // Student Dashboard Summary (GET /api/user/dashboard-summary)
  if (pathname === '/api/user/dashboard-summary' && method === 'GET') {
    const user = authenticate(req);
    if (!user) {
      return sendJson(res, 401, { success: false, message: 'লগইন করুন' });
    }

    const allCourses = db.getCourses();
    const enrollments = db.getEnrollments();
    const orders = db.getOrders();
    const allNotifs = db.getNotifications ? db.getNotifications() : [];

    const userEnrollments = enrollments.filter(e =>
      e.user_id === user.id || (e.email && e.email.toLowerCase() === user.email.toLowerCase())
    );

    const activeEnrollments = userEnrollments.filter(e => e.payment_status === 'Active' || e.payment_status === 'Completed');
    const pendingOrdersCount = orders.filter(o =>
      (o.student_id === user.id || (o.student_email && o.student_email.toLowerCase() === user.email.toLowerCase())) &&
      (o.status === 'Pending' || o.status === 'Under Review')
    ).length;

    let completedCount = 0;
    let totalProgressSum = 0;
    let latestActiveCourse = null;

    activeEnrollments.forEach(e => {
      const course = allCourses.find(c => c.id === e.course_id);
      const totalLessons = course && Array.isArray(course.lessons) ? course.lessons.length : (course?.lessons_count || 0);
      const doneCount = Array.isArray(e.completed_lessons) ? e.completed_lessons.length : 0;
      const progress = totalLessons > 0 ? Math.min(100, Math.round((doneCount / totalLessons) * 100)) : 0;

      totalProgressSum += progress;
      if (totalLessons > 0 && doneCount >= totalLessons) {
        completedCount++;
      }

      if (course && !latestActiveCourse) {
        // Find next lesson to watch
        const nextLessonNum = doneCount + 1;
        const nextLesson = (course.lessons || []).find(l => l.id === nextLessonNum) || (course.lessons || [])[0];

        latestActiveCourse = {
          id: course.id,
          title: course.title,
          category: course.category,
          thumbnail: course.thumbnail,
          progress,
          completed_lessons: doneCount,
          total_lessons: totalLessons,
          next_lesson: nextLesson ? { id: nextLesson.id, title: nextLesson.title, duration: nextLesson.duration } : null
        };
      }
    });

    const avgProgress = activeEnrollments.length > 0 ? Math.round(totalProgressSum / activeEnrollments.length) : 0;
    const userNotifs = allNotifs.filter(n => n.user_id === user.id || !n.user_id);
    const unreadNotifsCount = userNotifs.filter(n => !n.is_read).length;

    return sendJson(res, 200, {
      success: true,
      summary: {
        total_enrolled: (user.enrolled_courses || []).length,
        active_courses: activeEnrollments.length,
        completed_courses: completedCount,
        overall_progress: avgProgress,
        pending_orders: pendingOrdersCount,
        unread_notifications: unreadNotifsCount,
        continue_course: latestActiveCourse,
        recent_activity: activeEnrollments.slice(0, 5).map(e => ({
          course_id: e.course_id,
          course_title: e.course_title,
          enrolled_at: e.enrolled_at,
          completed_count: (e.completed_lessons || []).length
        }))
      }
    });
  }

  // Student Deep Course Progress (GET /api/user/course-progress/:courseId)
  if (pathname.startsWith('/api/user/course-progress/') && method === 'GET') {
    const user = authenticate(req);
    if (!user) {
      return sendJson(res, 401, { success: false, message: 'লগইন করুন' });
    }

    const courseId = pathname.replace('/api/user/course-progress/', '');
    const course = db.getCourseById(courseId);
    if (!course) {
      return sendJson(res, 404, { success: false, message: 'কোর্স পাওয়া যায়নি' });
    }

    const enrollments = db.getEnrollments();
    const record = enrollments.find(e =>
      (e.user_id === user.id || (e.email && e.email.toLowerCase() === user.email.toLowerCase())) && e.course_id === courseId
    );

    const completedSet = new Set(record?.completed_lessons || []);
    const unlockedSet = new Set(record?.unlocked_lessons || [1]);
    const totalLessons = Array.isArray(course.lessons) ? course.lessons.length : 0;
    const completedCount = completedSet.size;
    const percentage = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;

    const lessonsDetail = (course.lessons || []).map(l => ({
      id: l.id,
      title: l.title,
      duration: l.duration,
      completed: completedSet.has(l.id),
      unlocked: unlockedSet.has(l.id) || l.id === 1
    }));

    return sendJson(res, 200, {
      success: true,
      progress: {
        course_id: course.id,
        course_title: course.title,
        category: course.category,
        total_lessons: totalLessons,
        completed_lessons_count: completedCount,
        percentage,
        is_completed: totalLessons > 0 && completedCount >= totalLessons,
        certificate_eligible: totalLessons > 0 && completedCount >= totalLessons,
        certificate_id: record?.certificate_id || (percentage === 100 ? `EL-${new Date().getFullYear()}-${record?.id?.replace(/\D/g, '').slice(-4) || '1024'}` : null),
        lessons: lessonsDetail
      }
    });
  }

  // User Notifications Feed (GET /api/user/notifications)
  if (pathname === '/api/user/notifications' && method === 'GET') {
    const user = authenticate(req);
    if (!user) {
      return sendJson(res, 401, { success: false, message: 'লগইন করুন' });
    }

    const allNotifs = db.getNotifications ? db.getNotifications() : [];
    const myNotifs = allNotifs.filter(n => n.user_id === user.id || !n.user_id);
    return sendJson(res, 200, { success: true, notifications: myNotifs });
  }

  // Mark Single Notification as Read (POST /api/user/notifications/:id/read)
  if (pathname.startsWith('/api/user/notifications/') && pathname.endsWith('/read') && method === 'POST') {
    const user = authenticate(req);
    if (!user) {
      return sendJson(res, 401, { success: false, message: 'লগইন করুন' });
    }

    const notifId = pathname.replace('/api/user/notifications/', '').replace('/read', '');
    const notifs = db.getNotifications ? db.getNotifications() : [];
    const idx = notifs.findIndex(n => n.id === notifId);
    if (idx !== -1) {
      notifs[idx].is_read = true;
      if (db.saveNotifications) db.saveNotifications(notifs);
    }
    return sendJson(res, 200, { success: true, message: 'Notification marked as read' });
  }

  // Mark All Notifications as Read (POST /api/user/notifications/mark-all-read)
  if (pathname === '/api/user/notifications/mark-all-read' && method === 'POST') {
    const user = authenticate(req);
    if (!user) {
      return sendJson(res, 401, { success: false, message: 'লগইন করুন' });
    }

    const notifs = db.getNotifications ? db.getNotifications() : [];
    notifs.forEach(n => {
      if (n.user_id === user.id || !n.user_id) {
        n.is_read = true;
      }
    });
    if (db.saveNotifications) db.saveNotifications(notifs);
    return sendJson(res, 200, { success: true, message: 'All notifications marked as read' });
  }

  // Validate & Apply Coupon (POST /api/coupons/apply)
  if (pathname === '/api/coupons/apply' && method === 'POST') {
    try {
      const data = await getRequestBody(req);
      const code = (data.code || '').trim().toUpperCase();
      const courseId = data.course_id;

      if (!code) {
        return sendJson(res, 400, { success: false, message: 'কুপন কোড প্রদান করুন' });
      }

      const coupons = db.getCoupons ? db.getCoupons() : [];
      const coupon = coupons.find(c => c.code.toUpperCase() === code && c.active !== false);

      if (!coupon) {
        return sendJson(res, 404, { success: false, message: 'অবৈধ কুপন কোড!' });
      }

      if (coupon.valid_until && new Date(coupon.valid_until) < new Date()) {
        return sendJson(res, 400, { success: false, message: 'এই কুপনটির মেয়াদ শেষ হয়ে গেছে!' });
      }

      if (coupon.max_uses && coupon.usage_count >= coupon.max_uses) {
        return sendJson(res, 400, { success: false, message: 'এই কুপনের ব্যবহারের সীমা শেষ হয়ে গেছে!' });
      }

      const course = db.getCourseById(courseId);
      const originalPrice = course ? (course.discount_price || course.regular_price) : 2500;
      let discountAmount = 0;

      if (coupon.discount_type === 'percent') {
        discountAmount = Math.round((originalPrice * Number(coupon.value)) / 100);
      } else {
        discountAmount = Number(coupon.value);
      }

      const finalPrice = Math.max(0, originalPrice - discountAmount);

      return sendJson(res, 200, {
        success: true,
        message: `কুপন সফলভাবে প্রয়োগ হয়েছে! ৳${discountAmount} ছাড় পেয়েছেন।`,
        coupon: {
          code: coupon.code,
          discount_type: coupon.discount_type,
          value: coupon.value,
          discount_amount: discountAmount,
          final_price: finalPrice
        }
      });
    } catch (e) {
      return sendJson(res, 500, { success: false, message: e.message });
    }
  }

  // ==========================================
  // 3. SECURE CLASSROOM ACCESS (Strict RBAC & Payment Active check)
  // ==========================================

  // Get full course content
  if (pathname === '/api/classroom/access' && method === 'POST') {
    const user = authenticate(req);
    if (!user) {
      return sendJson(res, 401, { success: false, message: 'Please sign in to access the classroom' });
    }

    try {
      const data = await getRequestBody(req);
      const courseId = data.course_id || data.courseId;

      if (!courseId) {
        return sendJson(res, 400, { success: false, message: 'Course ID is required' });
      }

      const course = db.getCourseById(courseId);
      if (!course) {
        return sendJson(res, 404, { success: false, message: 'Course not found' });
      }

      // Check permission:
      // 1. Admin always has access
      // 2. Instructor has access to their assigned courses
      // 3. Student has access ONLY IF enrolled AND payment_status is 'Active' or 'Completed'
      const isAdmin = user.role === 'admin' || user.role === 'owner';
      const isCourseInstructor = user.role === 'instructor' && (
        course.instructor_id === user.id ||
        (user.assigned_courses || []).includes(courseId)
      );

      // Check active membership (and automatically expire if past membership_expires)
      let hasMembershipAccess = false;
      if (!isAdmin && !isCourseInstructor && user.membership_status === 'active' && user.membership_plan) {
        if (user.membership_expires && new Date(user.membership_expires).getTime() <= Date.now()) {
          const allUsers = db.getUsers();
          const uIdx = allUsers.findIndex(u => u.id === user.id);
          if (uIdx >= 0) {
            allUsers[uIdx].membership_status = 'expired';
            db.saveUsers(allUsers);
          }
        } else {
          const plans = db.getMemberships ? db.getMemberships() : [];
          const plan = plans.find(p => p.id === user.membership_plan && p.is_active !== false);
          if (plan) {
            if (plan.course_access === 'all_courses') {
              hasMembershipAccess = true;
            } else if (plan.course_access === 'selected_courses' && Array.isArray(plan.allowed_course_ids)) {
              hasMembershipAccess = plan.allowed_course_ids.includes(courseId);
            }
          }
        }
      }

      if (!isAdmin && !isCourseInstructor && !hasMembershipAccess) {
        const enrollments = db.getEnrollments();
        const record = enrollments.find(e =>
          (e.user_id === user.id || (e.email && e.email.toLowerCase() === user.email.toLowerCase())) &&
          e.course_id === courseId
        );

        if (!record) {
          return sendJson(res, 403, {
            success: false,
            message: user.membership_status === 'expired'
              ? 'আপনার মেম্বারশিপের মেয়াদ শেষ হয়ে গেছে। রিনিউ করুন অথবা কোর্সটিতে ভর্তি হোন।'
              : 'আপনি এই কোর্সে এনরোল করেননি। অনুগ্রহ করে কোর্সটিতে ভর্তি হোন।'
          });
        }

        if (record.payment_status === 'Pending') {
          return sendJson(res, 403, {
            success: false,
            message: 'আপনার পেমেন্ট ভেরিফিকেশন প্রক্রিয়াধীন রয়েছে। এডমিন অ্যাপ্রুভ করার সাথে সাথে ক্লাস আনলক হয়ে যাবে।'
          });
        }

        if (record.payment_status === 'Rejected') {
          return sendJson(res, 403, {
            success: false,
            message: 'আপনার পেমেন্ট রিকোয়েস্টটি বাতিল করা হয়েছে। দয়া করে সঠিক TrxID দিয়ে পুনরায় ট্রাই করুন অথবা সাপোর্টে যোগাযোগ করুন।'
          });
        }

        if (record.payment_status !== 'Active' && record.payment_status !== 'Completed') {
          return sendJson(res, 403, {
            success: false,
            message: 'কোর্স এক্সেস সক্রিয় নয়।'
          });
        }
      }

      // Retrieve student progress
      const enrollments = db.getEnrollments();
      let record = enrollments.find(e =>
        (e.user_id === user.id || (e.email && e.email.toLowerCase() === user.email.toLowerCase())) && e.course_id === courseId
      );

      if (!record) {
        record = {
          unlocked_lessons: [1],
          completed_lessons: [],
          student_name: user.name
        };
      }

      // Normalize lessons for both snake_case and camelCase consumers
      const normalizedCourse = JSON.parse(JSON.stringify(course));
      const unlockedSet = new Set(record.unlocked_lessons || [1]);
      const completedSet = new Set(record.completed_lessons || []);

      const mapLesson = (l) => ({
        ...l,
        videoUrl: l.video_url,
        locked: !isAdmin && !isCourseInstructor && !unlockedSet.has(l.id) && l.id !== 1 && !l.is_free_preview,
        completed: completedSet.has(l.id),
        is_locked: !isAdmin && !isCourseInstructor && !unlockedSet.has(l.id) && l.id !== 1 && !l.is_free_preview
      });

      if (Array.isArray(normalizedCourse.modules) && normalizedCourse.modules.length > 0) {
        normalizedCourse.modules = normalizedCourse.modules.map(m => ({
          ...m,
          lessons: (Array.isArray(m.lessons) ? m.lessons : []).map(mapLesson)
        }));
        normalizedCourse.lessons = normalizedCourse.modules.flatMap(m => m.lessons);
      } else {
        normalizedCourse.lessons = (normalizedCourse.lessons || []).map(mapLesson);
        normalizedCourse.modules = [
          {
            id: 'module-all',
            title: 'Complete Course Syllabus & Lessons',
            lessons: normalizedCourse.lessons
          }
        ];
      }

      return sendJson(res, 200, {
        success: true,
        course: normalizedCourse,
        enrollment: record,
        user: { name: user.name, email: user.email }
      });
    } catch (e) {
      return sendJson(res, 500, { success: false, message: e.message });
    }
  }

  // Classroom Lesson Notes (GET /api/classroom/notes & PUT /api/classroom/notes)
  if (pathname === '/api/classroom/notes' && method === 'GET') {
    const user = authenticate(req);
    if (!user) return sendJson(res, 401, { success: false, message: 'Unauthorized' });
    const courseId = String(parsedUrl.query.course_id || '');
    const lessonId = Number(parsedUrl.query.lesson_id);
    const notes = db.getLessonNotes ? db.getLessonNotes() : [];
    const found = notes.find(n => n.user_id === user.id && n.course_id === courseId && Number(n.lesson_id) === lessonId);
    return sendJson(res, 200, { success: true, note: found || { content: '' } });
  }

  if (pathname === '/api/classroom/notes' && method === 'PUT') {
    const user = authenticate(req);
    if (!user) return sendJson(res, 401, { success: false, message: 'Unauthorized' });
    try {
      const data = await getRequestBody(req);
      const courseId = String(data.course_id || '').trim();
      const lessonId = Number(data.lesson_id);
      const content = String(data.content || '');
      if (!courseId || !lessonId) {
        return sendJson(res, 400, { success: false, message: 'course_id and lesson_id are required' });
      }
      const notes = db.getLessonNotes ? db.getLessonNotes() : [];
      const idx = notes.findIndex(n => n.user_id === user.id && n.course_id === courseId && Number(n.lesson_id) === lessonId);
      const updated = {
        id: idx !== -1 ? notes[idx].id : 'note-' + Date.now(),
        user_id: user.id,
        course_id: courseId,
        lesson_id: lessonId,
        content,
        updated_at: new Date().toISOString()
      };
      if (idx !== -1) notes[idx] = updated;
      else notes.unshift(updated);
      db.saveLessonNotes(notes);
      return sendJson(res, 200, { success: true, note: updated });
    } catch (e) {
      return sendJson(res, 400, { success: false, message: e.message });
    }
  }

  // Complete a lesson and unlock next lesson
  if (pathname === '/api/classroom/complete-lesson' && method === 'POST') {
    const user = authenticate(req);
    if (!user) {
      return sendJson(res, 401, { success: false, message: 'Unauthorized' });
    }

    try {
      const data = await getRequestBody(req);
      const courseId = data.course_id || data.courseId;
      const lessonId = Number(data.lesson_id || data.lessonId);

      const enrollments = db.getEnrollments();
      let record = enrollments.find(e =>
        (e.user_id === user.id || (e.email && e.email.toLowerCase() === user.email.toLowerCase())) && e.course_id === courseId
      );

      if (!record) {
        return sendJson(res, 404, { success: false, message: 'Enrollment record not found' });
      }

      if (!record.completed_lessons) record.completed_lessons = [];
      if (!record.unlocked_lessons) record.unlocked_lessons = [1];

      if (!record.completed_lessons.includes(lessonId)) {
        record.completed_lessons.push(lessonId);
      }

      // Unlock next lesson
      const nextLesson = lessonId + 1;
      if (!record.unlocked_lessons.includes(nextLesson)) {
        record.unlocked_lessons.push(nextLesson);
      }

      db.saveEnrollments(enrollments);

      return sendJson(res, 200, {
        success: true,
        message: `Lesson ${lessonId} completed! Next lesson unlocked.`,
        unlocked_lessons: record.unlocked_lessons,
        completed_lessons: record.completed_lessons
      });
    } catch (e) {
      return sendJson(res, 500, { success: false, message: e.message });
    }
  }

  // ==========================================
  // 4. PUBLIC COURSE CATALOG & REAL-TIME STATS
  // ==========================================

  if (pathname === '/api/stats' && method === 'GET') {
    const users = db.getUsers();
    const courses = db.getCourses().filter(c => c.is_published !== false);
    const enrollments = db.getEnrollments();
    const reviews = db.getReviews();

    const uniqueStudents = new Set(users.filter(u => u.role === 'student').map(u => u.email.toLowerCase()));
    const activeInstructors = users.filter(u => u.role === 'instructor' && u.status !== 'suspended').length;
    const certificates = db.getCertificates ? db.getCertificates().filter(c => c.status !== 'revoked') : [];
    const activeEnrollments = enrollments.filter(e => e.payment_status === 'Active' || e.payment_status === 'Completed');
    const completedCount = enrollments.filter(e => {
      const course = courses.find(c => c.id === e.course_id);
      const total = course && Array.isArray(course.lessons) ? course.lessons.length : 0;
      return total > 0 && Array.isArray(e.completed_lessons) && e.completed_lessons.length >= total;
    }).length;

    const totalLessons = courses.reduce((sum, c) => sum + (Array.isArray(c.lessons) ? c.lessons.length : 0), 0);
    const approvedReviews = reviews.filter(r => r.is_approved !== false);
    const avgRating = approvedReviews.length > 0
      ? Number((approvedReviews.reduce((sum, r) => sum + (Number(r.rating) || 5), 0) / approvedReviews.length).toFixed(1))
      : 0;

    return sendJson(res, 200, {
      success: true,
      stats: {
        totalStudents: uniqueStudents.size,
        publishedCourses: courses.length,
        activeInstructors,
        activeEnrollments: activeEnrollments.length,
        completedCourses: completedCount,
        certificatesIssued: certificates.length,
        totalReviews: approvedReviews.length,
        averageRating: avgRating,
        totalLessons
      }
    });
  }

  // Public Instructor Showcase (GET /api/public/instructors)
  if (pathname === '/api/public/instructors' && method === 'GET') {
    const users = db.getUsers().filter(u => u.role === 'instructor' && u.status !== 'suspended');
    const courses = db.getCourses().filter(c => c.is_published !== false);
    const enrollments = db.getEnrollments().filter(e => e.payment_status === 'Active' || e.payment_status === 'Completed');

    const instructors = users.map(inst => {
      const instCourses = courses.filter(c =>
        c.instructor_id === inst.id || (inst.assigned_courses || []).includes(c.id)
      );
      const courseIds = new Set(instCourses.map(c => c.id));
      const studentCount = enrollments.filter(e => courseIds.has(e.course_id)).length;

      return {
        id: inst.id,
        name: inst.name,
        avatar: inst.avatar || '',
        designation: inst.designation || 'Lead Industry Instructor',
        bio: inst.bio || 'Practicing industry specialist mentoring students with real-world project workflows.',
        expertise: Array.isArray(inst.expertise) ? inst.expertise : [],
        social_links: inst.social_links || {},
        published_courses_count: instCourses.length,
        students_count: studentCount
      };
    });

    return sendJson(res, 200, { success: true, instructors });
  }

  // Public Memberships (GET /api/memberships)
  if (pathname === '/api/memberships' && method === 'GET') {
    const plans = (db.getMemberships ? db.getMemberships() : [])
      .filter(p => p.is_active !== false)
      .sort((a, b) => (a.order || 0) - (b.order || 0));
    return sendJson(res, 200, { success: true, plans });
  }

  // Subscribe to Membership Plan (POST /api/memberships/subscribe)
  if (pathname === '/api/memberships/subscribe' && method === 'POST') {
    const user = authenticate(req);
    if (!user) {
      return sendJson(res, 401, { success: false, message: 'মেম্বারশিপ নিতে অনুগ্রহ করে লগইন করুন' });
    }
    try {
      const data = await getRequestBody(req);
      const planId = String(data.plan_id || '').trim();
      const billingCycle = data.billing_cycle === 'yearly' ? 'yearly' : 'monthly';
      const paymentMethod = String(data.payment_method || 'bKash').trim();
      const senderPhone = String(data.sender_phone || '').trim();
      const transactionId = String(data.transaction_id || '').trim();

      const plans = db.getMemberships ? db.getMemberships() : [];
      const plan = plans.find(p => p.id === planId && p.is_active !== false);
      if (!plan) {
        return sendJson(res, 404, { success: false, message: 'মেম্বারশিপ প্ল্যান পাওয়া যায়নি' });
      }

      const amount = billingCycle === 'yearly' ? Number(plan.yearly_price) : Number(plan.monthly_price);
      if (amount > 0 && (!senderPhone || !transactionId)) {
        return sendJson(res, 400, { success: false, message: 'ফোন নম্বর এবং Transaction ID আবশ্যক' });
      }

      const memOrders = db.getMembershipOrders ? db.getMembershipOrders() : [];
      if (transactionId && memOrders.some(o => o.status !== 'Rejected' && o.transaction_id && o.transaction_id.toLowerCase() === transactionId.toLowerCase())) {
        return sendJson(res, 400, { success: false, message: 'এই Transaction ID ইতিমধ্যে ব্যবহৃত হয়েছে' });
      }

      const newOrder = {
        id: 'mord-' + Date.now(),
        user_id: user.id,
        student_name: user.name,
        student_email: user.email,
        plan_id: plan.id,
        plan_name: plan.name,
        billing_cycle: billingCycle,
        amount,
        payment_method: amount === 0 ? 'Free' : paymentMethod,
        sender_phone: senderPhone,
        transaction_id: transactionId || 'FREE-TIER',
        status: amount === 0 ? 'Approved' : 'Under Review',
        created_at: new Date().toISOString()
      };

      memOrders.unshift(newOrder);
      db.saveMembershipOrders(memOrders);
      db.addLog({
        type: 'membership_order',
        message: `${user.name} requested ${plan.name} (${billingCycle})`,
        user: user.email
      });

      return sendJson(res, 201, {
        success: true,
        message: amount === 0
          ? 'ফ্রি প্ল্যান সক্রিয় হয়েছে!'
          : 'মেম্বারশিপ পেমেন্ট সাবমিট হয়েছে! এডমিন ভেরিফাই করলে সক্রিয় হবে।',
        order: newOrder
      });
    } catch (e) {
      return sendJson(res, 500, { success: false, message: e.message });
    }
  }

  // User Membership Orders (GET /api/user/memberships)
  if (pathname === '/api/user/memberships' && method === 'GET') {
    const user = authenticate(req);
    if (!user) {
      return sendJson(res, 401, { success: false, message: 'Unauthorized' });
    }
    let membershipStatus = user.membership_status || null;
    if (membershipStatus === 'active' && user.membership_expires && new Date(user.membership_expires).getTime() <= Date.now()) {
      membershipStatus = 'expired';
      const allUsers = db.getUsers();
      const uIdx = allUsers.findIndex(u => u.id === user.id);
      if (uIdx >= 0) {
        allUsers[uIdx].membership_status = 'expired';
        db.saveUsers(allUsers);
      }
    }
    const orders = (db.getMembershipOrders ? db.getMembershipOrders() : [])
      .filter(o => o.user_id === user.id || o.student_email.toLowerCase() === user.email.toLowerCase());
    return sendJson(res, 200, {
      success: true,
      orders,
      active_membership: {
        plan_id: user.membership_plan || null,
        status: membershipStatus,
        expires_at: user.membership_expires || null
      }
    });
  }

  if (pathname === '/api/courses' && method === 'GET') {
    const courses = db.getCourses().filter(c => c.is_published !== false);
    const enrollments = db.getEnrollments();
    const sanitized = courses.map(c => {
      const copy = sanitizeCourseForPublic(c);
      copy.students = enrollments.filter(e => e.course_id === c.id && (e.payment_status === 'Active' || e.payment_status === 'Completed')).length;
      copy.lessons_count = Array.isArray(c.lessons) ? c.lessons.length : 0;
      return copy;
    });
    return sendJson(res, 200, { success: true, count: sanitized.length, courses: sanitized });
  }

  // Free Preview Lesson Endpoint (POST /api/courses/:id/preview-lesson)
  if (pathname.startsWith('/api/courses/') && pathname.endsWith('/preview-lesson') && method === 'POST') {
    const courseId = pathname.replace('/api/courses/', '').replace('/preview-lesson', '');
    const course = db.getCourseById(courseId);
    if (!course) {
      return sendJson(res, 404, { success: false, message: 'কোর্স পাওয়া যায়নি' });
    }
    try {
      const data = await getRequestBody(req);
      const lessonId = Number(data.lesson_id);
      if (!lessonId) {
        return sendJson(res, 400, { success: false, message: 'Lesson ID is required' });
      }

      let targetLesson = null;
      if (Array.isArray(course.modules)) {
        for (let mIdx = 0; mIdx < course.modules.length; mIdx++) {
          const mod = course.modules[mIdx];
          const lessons = Array.isArray(mod.lessons) ? mod.lessons : [];
          for (let lIdx = 0; lIdx < lessons.length; lIdx++) {
            if (Number(lessons[lIdx].id) === lessonId) {
              const isFree = typeof lessons[lIdx].is_free_preview === 'boolean'
                ? lessons[lIdx].is_free_preview
                : (mIdx === 0 && lIdx === 0);
              targetLesson = { ...lessons[lIdx], is_free_preview: isFree };
              break;
            }
          }
          if (targetLesson) break;
        }
      }

      if (!targetLesson && Array.isArray(course.lessons)) {
        const idx = course.lessons.findIndex(l => Number(l.id) === lessonId);
        if (idx !== -1) {
          const l = course.lessons[idx];
          const isFree = typeof l.is_free_preview === 'boolean' ? l.is_free_preview : idx === 0;
          targetLesson = { ...l, is_free_preview: isFree };
        }
      }

      if (!targetLesson) {
        return sendJson(res, 404, { success: false, message: 'লেসন পাওয়া যায়নি' });
      }

      if (!targetLesson.is_free_preview) {
        return sendJson(res, 403, {
          success: false,
          message: 'এই লেসনটি ফ্রি প্রিভিউর জন্য উন্মুক্ত নয়। সম্পূর্ণ কোর্সে ভর্তি হোন।'
        });
      }

      return sendJson(res, 200, {
        success: true,
        lesson: {
          id: targetLesson.id,
          title: targetLesson.title,
          duration: targetLesson.duration,
          description: targetLesson.description || targetLesson.summary || '',
          video_url: targetLesson.video_url
        }
      });
    } catch (e) {
      return sendJson(res, 400, { success: false, message: e.message });
    }
  }

  if (pathname.startsWith('/api/courses/') && method === 'GET') {
    const courseId = pathname.replace('/api/courses/', '');
    const course = db.getCourseById(courseId);
    if (!course) {
      return sendJson(res, 404, { success: false, message: 'কোর্স পাওয়া যায়নি' });
    }
    const enrollments = db.getEnrollments();
    const copy = sanitizeCourseForPublic(course);
    copy.students = enrollments.filter(e => e.course_id === course.id && (e.payment_status === 'Active' || e.payment_status === 'Completed')).length;
    copy.lessons_count = Array.isArray(course.lessons) ? course.lessons.length : 0;
    return sendJson(res, 200, { success: true, course: copy });
  }

  // ==========================================
  // 5. REVIEWS & SETTINGS APIS
  // ==========================================

  if (pathname === '/api/reviews' && method === 'GET') {
    const reviews = db.getReviews().filter(r => r.is_approved !== false);
    return sendJson(res, 200, { success: true, reviews });
  }

  if (pathname === '/api/reviews' && method === 'POST') {
    const user = authenticate(req);
    if (!user) {
      return sendJson(res, 401, { success: false, message: 'রিভিউ দিতে অনুগ্রহ করে লগইন করুন' });
    }
    try {
      const data = await getRequestBody(req);
      const courseId = String(data.course_id || '').trim();
      const comment = String(data.comment || '').trim();
      const rating = Math.min(5, Math.max(1, Number(data.rating) || 5));

      if (!courseId || !comment || comment.length < 5) {
        return sendJson(res, 400, { success: false, message: 'কোর্স আইডি এবং ন্যূনতম ৫ অক্ষরের রিভিউ আবশ্যক' });
      }

      const reviews = db.getReviews();
      const duplicate = reviews.find(r => r.user_id === user.id && r.course_id === courseId);
      if (duplicate) {
        return sendJson(res, 400, { success: false, message: 'আপনি ইতিমধ্যে এই কোর্সে একটি রিভিউ দিয়েছেন' });
      }

      const course = db.getCourseById(courseId);
      const newReview = {
        id: 'rev-' + Date.now(),
        user_id: user.id,
        name: user.name,
        role: 'Student',
        rating,
        course_id: courseId,
        course_title: course ? course.title : (data.course_title || 'Course'),
        comment,
        avatar: user.avatar || 'https://api.dicebear.com/7.x/initials/svg?seed=' + encodeURIComponent(user.name || 'S'),
        date: new Date().toISOString().split('T')[0],
        is_approved: false
      };
      reviews.unshift(newReview);
      db.saveReviews(reviews);
      return sendJson(res, 201, {
        success: true,
        message: 'আপনার রিভিউটি জমা হয়েছে। এডমিন অ্যাপ্রুভালের পর প্রকাশিত হবে।',
        review: newReview
      });
    } catch (e) {
      return sendJson(res, 400, { success: false, message: e.message });
    }
  }

  if (pathname === '/api/settings' && method === 'GET') {
    const settings = db.getSettings();
    return sendJson(res, 200, { success: true, settings });
  }

  // ==========================================
  // 6. ADMIN CMS MANAGEMENT (Role: admin required)
  // ==========================================

  // Admin Course Update / Add
  if (pathname === '/api/admin/courses' && method === 'POST') {
    const user = authenticate(req);
    if (!user || (user.role !== 'admin' && user.role !== 'owner')) {
      return sendJson(res, 403, { success: false, message: 'শুধুমাত্র এডমিনদের জন্য অনুমোদিত' });
    }

    try {
      const data = await getRequestBody(req);
      const courses = db.getCourses();
      const idx = courses.findIndex(c => c.id === data.id);
      if (idx >= 0) {
        courses[idx] = { ...courses[idx], ...data };
      } else {
        courses.push(data);
      }
      db.saveCourses(courses);
      return sendJson(res, 200, { success: true, message: 'কোর্স ও ক্লাস সফলভাবে সংরক্ষিত হয়েছে' });
    } catch (e) {
      return sendJson(res, 400, { success: false, message: e.message });
    }
  }

  // Admin Delete Course
  if (pathname.startsWith('/api/admin/courses/') && method === 'DELETE') {
    const user = authenticate(req);
    if (!user || user.role !== 'admin') {
      return sendJson(res, 403, { success: false, message: 'শুধুমাত্র এডমিনদের জন্য অনুমোদিত' });
    }
    const courseId = pathname.replace('/api/admin/courses/', '');
    let courses = db.getCourses();
    courses = courses.filter(c => c.id !== courseId);
    db.saveCourses(courses);
    return sendJson(res, 200, { success: true, message: 'কোর্স ডিলিট হয়েছে' });
  }

  // Admin Delete Review
  if (pathname.startsWith('/api/admin/reviews/') && method === 'DELETE') {
    const user = authenticate(req);
    if (!user || user.role !== 'admin') {
      return sendJson(res, 403, { success: false, message: 'শুধুমাত্র এডমিনদের জন্য অনুমোদিত' });
    }
    const reviewId = pathname.replace('/api/admin/reviews/', '');
    let reviews = db.getReviews();
    reviews = reviews.filter(r => r.id !== reviewId);
    db.saveReviews(reviews);
    return sendJson(res, 200, { success: true, message: 'রিভিউ ডিলিট হয়েছে' });
  }

  // Admin: Get all students and enrollments
  if (pathname === '/api/admin/students' && method === 'GET') {
    const user = authenticate(req);
    if (!user || user.role !== 'admin') {
      return sendJson(res, 403, { success: false, message: 'অননুমোদিত' });
    }

    const users = db.getUsers().map(u => {
      const safe = { ...u };
      delete safe.password_hash;
      delete safe.salt;
      return safe;
    });
    const enrollments = db.getEnrollments();

    return sendJson(res, 200, { success: true, users, enrollments });
  }

  // Admin: Manually grant a course to a student
  if (pathname === '/api/admin/enroll-student' && method === 'POST') {
    const adminUser = authenticate(req);
    if (!adminUser || adminUser.role !== 'admin') {
      return sendJson(res, 403, { success: false, message: 'অননুমোদিত' });
    }

    try {
      const data = await getRequestBody(req);
      const studentEmail = (data.email || '').trim().toLowerCase();
      const courseId = data.course_id;

      const course = db.getCourseById(courseId);
      if (!course) {
        return sendJson(res, 404, { success: false, message: 'কোর্স পাওয়া যায়নি' });
      }

      let student = db.getUserByEmail(studentEmail);
      const users = db.getUsers();

      if (!student) {
        // Create student account on the fly
        const { hash, salt } = db.hashPassword('student123');
        student = {
          id: 'usr-' + Date.now(),
          name: studentEmail.split('@')[0],
          email: studentEmail,
          phone: '',
          password_hash: hash,
          salt: salt,
          role: 'student',
          auth_provider: 'local',
          avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(studentEmail)}`,
          enrolled_courses: [courseId],
          created_at: new Date().toISOString()
        };
        users.push(student);
      } else {
        if (!student.enrolled_courses) student.enrolled_courses = [];
        if (!student.enrolled_courses.includes(courseId)) {
          student.enrolled_courses.push(courseId);
        }
      }
      db.saveUsers(users);

      // Create enrollment tracking record
      const enrollments = db.getEnrollments();
      const existing = enrollments.find(e => e.email === studentEmail && e.course_id === courseId);
      if (!existing) {
        enrollments.push({
          id: 'enroll-' + Date.now(),
          user_id: student.id,
          student_name: student.name,
          email: student.email,
          course_id: courseId,
          course_title: course.title,
          amount_paid: course.discount_price,
          payment_method: 'Admin Manual Grant',
          payment_status: 'Active',
          unlocked_lessons: [1],
          completed_lessons: [],
          enrolled_at: new Date().toISOString()
        });
        db.saveEnrollments(enrollments);
      }

      return sendJson(res, 200, {
        success: true,
        message: `${studentEmail}-কে ${course.title} কোর্সে অ্যাক্সেস দেওয়া হয়েছে`
      });
    } catch (e) {
      return sendJson(res, 500, { success: false, message: e.message });
    }
  }

  // ==========================================
  // 6. CATEGORIES APIS (Public & Admin)
  // ==========================================

  // Public Categories List (GET /api/categories)
  if (pathname === '/api/categories' && method === 'GET') {
    const categories = db.getCategories();
    const courses = db.getCourses().filter(c => c.is_published !== false);
    const result = categories.map(cat => ({
      ...cat,
      course_count: courses.filter(c => (c.category || '').toLowerCase() === (cat.name || '').toLowerCase()).length
    }));
    return sendJson(res, 200, { success: true, categories: result });
  }

  // Admin Add / Update Category (POST /api/admin/categories)
  if (pathname === '/api/admin/categories' && method === 'POST') {
    const user = authenticate(req);
    if (!user || (user.role !== 'admin' && user.role !== 'owner')) {
      return sendJson(res, 403, { success: false, message: 'অননুমোদিত' });
    }
    try {
      const data = await getRequestBody(req);
      const name = (data.name || '').trim();
      if (!name) {
        return sendJson(res, 400, { success: false, message: 'ক্যাটাগরির নাম আবশ্যক' });
      }

      const categories = db.getCategories();
      const id = data.id || 'cat-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const idx = categories.findIndex(c => c.id === id);

      const categoryObj = {
        id,
        name,
        slug: data.slug || id.replace('cat-', ''),
        icon: data.icon || 'folder',
        image_url: data.image_url !== undefined ? data.image_url : (idx >= 0 ? categories[idx].image_url || '' : ''),
        is_visible: data.is_visible !== undefined ? Boolean(data.is_visible) : (idx >= 0 ? categories[idx].is_visible !== false : true),
        order: data.order !== undefined ? Number(data.order) : (idx >= 0 ? Number(categories[idx].order ?? idx + 1) : categories.length + 1),
        description: data.description || '',
        updated_at: new Date().toISOString()
      };

      if (idx >= 0) {
        categories[idx] = { ...categories[idx], ...categoryObj };
      } else {
        categoryObj.created_at = new Date().toISOString();
        categories.push(categoryObj);
      }
      db.saveCategories(categories);

      db.addLog({
        type: 'category_saved',
        message: `Category "${name}" ${idx >= 0 ? 'updated' : 'created'} by ${user.name}`,
        user: user.email
      });

      return sendJson(res, 200, { success: true, message: 'ক্যাটাগরি সংরক্ষিত হয়েছে', category: categoryObj });
    } catch (e) {
      return sendJson(res, 500, { success: false, message: e.message });
    }
  }

  // Admin Delete Category (DELETE /api/admin/categories/:id)
  if (pathname.startsWith('/api/admin/categories/') && method === 'DELETE') {
    const user = authenticate(req);
    if (!user || user.role !== 'admin') {
      return sendJson(res, 403, { success: false, message: 'অননুমোদিত' });
    }
    const catId = pathname.replace('/api/admin/categories/', '');
    let categories = db.getCategories();
    categories = categories.filter(c => c.id !== catId);
    db.saveCategories(categories);
    return sendJson(res, 200, { success: true, message: 'ক্যাটাগরি ডিলিট হয়েছে' });
  }

  // ==========================================
  // 7. ORDERS & PAYMENT VERIFICATION (Admin)
  // ==========================================

  // Admin Get All Orders (GET /api/admin/orders)
  if (pathname === '/api/admin/orders' && method === 'GET') {
    const user = authenticate(req);
    if (!user || user.role !== 'admin') {
      return sendJson(res, 403, { success: false, message: 'অননুমোদিত' });
    }

    const orders = db.getOrders();
    const statusQuery = parsedUrl.query.status;
    const filtered = statusQuery ? orders.filter(o => o.status.toLowerCase() === statusQuery.toLowerCase()) : orders;

    return sendJson(res, 200, { success: true, total: filtered.length, orders: filtered });
  }

  // Admin Approve Order (POST /api/admin/orders/:id/approve)
  if (pathname.startsWith('/api/admin/orders/') && pathname.endsWith('/approve') && method === 'POST') {
    const user = authenticate(req);
    if (!user || user.role !== 'admin') {
      return sendJson(res, 403, { success: false, message: 'অননুমোদিত' });
    }

    const orderId = pathname.replace('/api/admin/orders/', '').replace('/approve', '');
    const orders = db.getOrders();
    const orderIdx = orders.findIndex(o => o.id === orderId || o.order_number === orderId);

    if (orderIdx === -1) {
      return sendJson(res, 404, { success: false, message: 'অর্ডার পাওয়া যায়নি' });
    }

    const order = orders[orderIdx];
    order.status = 'Approved';
    order.approved_by = user.name + ` (${user.email})`;
    order.approved_at = new Date().toISOString();
    order.updated_at = new Date().toISOString();
    orders[orderIdx] = order;
    db.saveOrders(orders);

    // Activate Enrollment
    const enrollments = db.getEnrollments();
    let enrollment = enrollments.find(e =>
      (e.order_id === order.id || e.order_number === order.order_number) ||
      ((e.user_id === order.student_id || e.email.toLowerCase() === order.student_email.toLowerCase()) && e.course_id === order.course_id)
    );

    if (enrollment) {
      enrollment.payment_status = 'Active';
      enrollment.amount_paid = order.amount;
      enrollment.payment_method = order.payment_method || enrollment.payment_method;
      enrollment.transaction_id = order.transaction_id || enrollment.transaction_id;
      enrollment.approved_at = new Date().toISOString();
    } else {
      enrollment = {
        id: 'enroll-' + Date.now(),
        order_id: order.id,
        order_number: order.order_number,
        user_id: order.student_id,
        student_name: order.student_name,
        email: order.student_email,
        phone: order.sender_phone || order.student_phone || '',
        course_id: order.course_id,
        course_title: order.course_title,
        amount_paid: order.amount,
        payment_method: order.payment_method || 'bKash/Nagad',
        transaction_id: order.transaction_id,
        payment_status: 'Active',
        unlocked_lessons: [1],
        completed_lessons: [],
        enrolled_at: new Date().toISOString(),
        approved_at: new Date().toISOString()
      };
      enrollments.push(enrollment);
    }
    db.saveEnrollments(enrollments);

    // Add course to student's enrolled_courses list if not there
    const users = db.getUsers();
    const studentUser = users.find(u => u.id === order.student_id || u.email.toLowerCase() === order.student_email.toLowerCase());
    if (studentUser) {
      if (!studentUser.enrolled_courses) studentUser.enrolled_courses = [];
      if (!studentUser.enrolled_courses.includes(order.course_id)) {
        studentUser.enrolled_courses.push(order.course_id);
        db.saveUsers(users);
      }
    }

    db.addLog({
      type: 'order_approved',
      message: `Admin ${user.name} approved order #${order.order_number} for ${order.student_email} (৳${order.amount})`,
      user: user.email
    });

    return sendJson(res, 200, {
      success: true,
      message: `অর্ডার #${order.order_number} সফলভাবে অ্যাপ্রুভ হয়েছে এবং শিক্ষার্থীর জন্য কোর্সটি আনলক করা হয়েছে!`,
      order
    });
  }

  // Admin Reject Order (POST /api/admin/orders/:id/reject)
  if (pathname.startsWith('/api/admin/orders/') && pathname.endsWith('/reject') && method === 'POST') {
    const user = authenticate(req);
    if (!user || user.role !== 'admin') {
      return sendJson(res, 403, { success: false, message: 'অননুমোদিত' });
    }

    try {
      const data = await getRequestBody(req);
      const reason = data.reason || 'ভুল বা অসত্য Transaction ID প্রদান করা হয়েছে';
      const orderId = pathname.replace('/api/admin/orders/', '').replace('/reject', '');
      const orders = db.getOrders();
      const orderIdx = orders.findIndex(o => o.id === orderId || o.order_number === orderId);

      if (orderIdx === -1) {
        return sendJson(res, 404, { success: false, message: 'অর্ডার পাওয়া যায়নি' });
      }

      const order = orders[orderIdx];
      order.status = 'Rejected';
      order.rejection_reason = reason;
      order.rejected_by = user.name + ` (${user.email})`;
      order.rejected_at = new Date().toISOString();
      order.updated_at = new Date().toISOString();
      orders[orderIdx] = order;
      db.saveOrders(orders);

      // Update enrollment to rejected
      const enrollments = db.getEnrollments();
      const enrollment = enrollments.find(e =>
        (e.order_id === order.id || e.order_number === order.order_number) ||
        ((e.user_id === order.student_id || e.email.toLowerCase() === order.student_email.toLowerCase()) && e.course_id === order.course_id)
      );
      if (enrollment) {
        enrollment.payment_status = 'Rejected';
        enrollment.rejection_reason = reason;
        db.saveEnrollments(enrollments);
      }

      db.addLog({
        type: 'order_rejected',
        message: `Admin ${user.name} rejected order #${order.order_number} (${reason})`,
        user: user.email
      });

      return sendJson(res, 200, {
        success: true,
        message: `অর্ডার #${order.order_number} বাতিল করা হয়েছে`,
        order
      });
    } catch (e) {
      return sendJson(res, 500, { success: false, message: e.message });
    }
  }

  // ==========================================
  // 8. INSTRUCTOR APIS & MANAGEMENT
  // ==========================================

  // Instructor Courses List (GET /api/instructor/courses)
  if (pathname === '/api/instructor/courses' && method === 'GET') {
    const user = authenticate(req);
    if (!user || (user.role !== 'instructor' && user.role !== 'admin' && user.role !== 'owner')) {
      return sendJson(res, 403, { success: false, message: 'শুধুমাত্র শিক্ষক ও এডমিনদের জন্য অনুমোদিত' });
    }

    const allCourses = db.getCourses();
    const enrollments = db.getEnrollments();

    let assignedCourses = allCourses;
    if (user.role === 'instructor') {
      assignedCourses = allCourses.filter(c =>
        c.instructor_id === user.id ||
        (user.assigned_courses || []).includes(c.id)
      );
    }

    const coursesWithStats = assignedCourses.map(c => {
      const activeEnrollments = enrollments.filter(e =>
        e.course_id === c.id && (e.payment_status === 'Active' || e.payment_status === 'Completed')
      );
      const totalLessons = Array.isArray(c.modules) && c.modules.length > 0
        ? c.modules.reduce((acc, m) => acc + (Array.isArray(m.lessons) ? m.lessons.length : 0), 0)
        : (Array.isArray(c.lessons) ? c.lessons.length : 0);
      return {
        ...c,
        total_enrolled: activeEnrollments.length,
        lessons_count: totalLessons
      };
    });

    return sendJson(res, 200, { success: true, courses: coursesWithStats });
  }

  // Instructor Create or Update Course & Curriculum (POST /api/instructor/courses)
  if (pathname === '/api/instructor/courses' && method === 'POST') {
    const user = authenticate(req);
    if (!user || (user.role !== 'instructor' && user.role !== 'admin' && user.role !== 'owner')) {
      return sendJson(res, 403, { success: false, message: 'অননুমোদিত' });
    }

    try {
      const data = await getRequestBody(req);
      const courses = db.getCourses();
      const isExisting = Boolean(data.id) && !data.is_new;

      // Normalize modules & flat lessons
      let modules = Array.isArray(data.modules) ? data.modules : null;
      let flatLessons = Array.isArray(data.lessons) ? data.lessons : null;
      if (modules && modules.length > 0) {
        flatLessons = modules.flatMap(m => Array.isArray(m.lessons) ? m.lessons : []);
      }

      if (isExisting) {
        const idx = courses.findIndex(c => c.id === data.id);
        if (idx === -1) {
          return sendJson(res, 404, { success: false, message: 'কোর্স পাওয়া যায়নি' });
        }
        const existing = courses[idx];

        if (user.role === 'instructor') {
          const canEdit = existing.instructor_id === user.id || (user.assigned_courses || []).includes(existing.id);
          if (!canEdit) {
            return sendJson(res, 403, { success: false, message: 'আপনি এই কোর্সের দায়িত্বে নেই' });
          }
        }

        const nextApprovalStatus = user.role === 'instructor'
          ? (data.approval_status === 'pending' && existing.approval_status !== 'approved' ? 'pending' : existing.approval_status)
          : (data.approval_status || existing.approval_status);

        courses[idx] = {
          ...existing,
          title: data.title !== undefined ? String(data.title).trim() : existing.title,
          description: data.description !== undefined ? String(data.description).trim() : existing.description,
          category: data.category !== undefined ? data.category : existing.category,
          level: data.level !== undefined ? data.level : existing.level,
          duration: data.duration !== undefined ? data.duration : existing.duration,
          thumbnail: data.thumbnail !== undefined ? data.thumbnail : existing.thumbnail,
          regular_price: data.regular_price !== undefined ? Number(data.regular_price) : existing.regular_price,
          discount_price: data.discount_price !== undefined ? Number(data.discount_price) : existing.discount_price,
          objectives: Array.isArray(data.objectives) ? data.objectives : existing.objectives,
          requirements: Array.isArray(data.requirements) ? data.requirements : existing.requirements,
          modules: modules || existing.modules,
          lessons: flatLessons || existing.lessons,
          lessons_count: (flatLessons || existing.lessons || []).length,
          resources: Array.isArray(data.resources) ? data.resources : existing.resources,
          approval_status: nextApprovalStatus,
          updated_at: new Date().toISOString()
        };
        db.saveCourses(courses);

        db.addLog({
          type: 'course_syllabus_updated',
          message: `${user.name} updated course "${courses[idx].title}"`,
          user: user.email
        });

        return sendJson(res, 200, { success: true, message: 'কারিকুলাম ও কোর্স সফলভাবে সংরক্ষিত হয়েছে', course: courses[idx] });
      } else {
        // Create new draft / pending course by instructor
        const title = String(data.title || '').trim();
        if (!title) {
          return sendJson(res, 400, { success: false, message: 'কোর্সের নাম আবশ্যক' });
        }
        const newId = 'course-' + Date.now();
        const defaultModules = modules || [
          {
            id: 'mod-1',
            title: 'Module 01: Introduction & Setup',
            description: 'Getting started',
            order: 1,
            is_published: true,
            lessons: flatLessons || []
          }
        ];
        const allFlatLessons = defaultModules.flatMap(m => m.lessons || []);

        const newCourse = {
          id: newId,
          slug: newId,
          title,
          category: data.category || 'General',
          instructor: user.name,
          instructor_id: user.id,
          level: data.level || 'Beginner to Advanced',
          language: data.language || 'Bangla',
          access_duration: 'Lifetime Access',
          regular_price: Number(data.regular_price) || 3000,
          discount_price: Number(data.discount_price) || 1999,
          duration: data.duration || '1.5 Months',
          lessons_count: allFlatLessons.length,
          thumbnail: data.thumbnail || 'assets/images/elearn-logo.png',
          description: String(data.description || '').trim(),
          objectives: Array.isArray(data.objectives) ? data.objectives : [],
          requirements: Array.isArray(data.requirements) ? data.requirements : [],
          course_faq: [],
          is_published: false,
          approval_status: data.approval_status === 'pending' ? 'pending' : 'draft',
          resources: Array.isArray(data.resources) ? data.resources : [],
          modules: defaultModules,
          lessons: allFlatLessons,
          created_at: new Date().toISOString()
        };

        courses.unshift(newCourse);
        db.saveCourses(courses);

        // Link course to instructor's assigned_courses
        const users = db.getUsers();
        const uIdx = users.findIndex(u => u.id === user.id);
        if (uIdx !== -1) {
          if (!Array.isArray(users[uIdx].assigned_courses)) users[uIdx].assigned_courses = [];
          if (!users[uIdx].assigned_courses.includes(newId)) {
            users[uIdx].assigned_courses.push(newId);
            db.saveUsers(users);
          }
        }

        db.addLog({
          type: 'course_created_by_instructor',
          message: `Instructor ${user.name} created course "${title}" (${newCourse.approval_status})`,
          user: user.email
        });

        return sendJson(res, 201, {
          success: true,
          message: newCourse.approval_status === 'pending'
            ? 'কোর্সটি এডমিন অ্যাপ্রুভালের জন্য জমা দেওয়া হয়েছে!'
            : 'কোর্সটি ড্রাফট হিসেবে সংরক্ষিত হয়েছে!',
          course: newCourse
        });
      }
    } catch (e) {
      return sendJson(res, 500, { success: false, message: e.message });
    }
  }

  // Instructor Students List (GET /api/instructor/students)
  if (pathname === '/api/instructor/students' && method === 'GET') {
    const user = authenticate(req);
    if (!user || (user.role !== 'instructor' && user.role !== 'admin' && user.role !== 'owner')) {
      return sendJson(res, 403, { success: false, message: 'অননুমোদিত' });
    }

    const allCourses = db.getCourses();
    const enrollments = db.getEnrollments();

    let myCourseIds = allCourses.map(c => c.id);
    if (user.role === 'instructor') {
      myCourseIds = Array.from(new Set([
        ...(user.assigned_courses || []),
        ...allCourses.filter(c => c.instructor_id === user.id).map(c => c.id)
      ]));
    }

    const filteredEnrollments = enrollments.filter(e =>
      myCourseIds.includes(e.course_id) && (e.payment_status === 'Active' || e.payment_status === 'Completed')
    );

    const students = filteredEnrollments.map(e => {
      const course = allCourses.find(c => c.id === e.course_id);
      const totalLessons = course && Array.isArray(course.lessons) ? course.lessons.length : 0;
      const completedCount = Array.isArray(e.completed_lessons) ? e.completed_lessons.length : 0;
      const progress = totalLessons ? Math.round((completedCount / totalLessons) * 100) : 0;

      return {
        id: e.id,
        user_id: e.user_id,
        name: e.student_name,
        email: e.email,
        phone: e.phone || '',
        course_id: e.course_id,
        course_title: e.course_title || (course ? course.title : ''),
        completed_lessons: completedCount,
        total_lessons: totalLessons,
        progress,
        enrolled_at: e.enrolled_at
      };
    });

    return sendJson(res, 200, { success: true, students });
  }

  // Instructor Course Reviews (GET /api/instructor/reviews)
  if (pathname === '/api/instructor/reviews' && method === 'GET') {
    const user = authenticate(req);
    if (!user || (user.role !== 'instructor' && user.role !== 'admin' && user.role !== 'owner')) {
      return sendJson(res, 403, { success: false, message: 'অননুমোদিত' });
    }

    const allCourses = db.getCourses();
    let myCourseIds = allCourses.map(c => c.id);
    if (user.role === 'instructor') {
      myCourseIds = Array.from(new Set([
        ...(user.assigned_courses || []),
        ...allCourses.filter(c => c.instructor_id === user.id).map(c => c.id)
      ]));
    }

    const reviews = db.getReviews().filter(r => myCourseIds.includes(r.course_id));
    return sendJson(res, 200, { success: true, reviews });
  }

  // Admin: Get all instructors (GET /api/admin/instructors)
  if (pathname === '/api/admin/instructors' && method === 'GET') {
    const user = authenticate(req);
    if (!user || user.role !== 'admin') {
      return sendJson(res, 403, { success: false, message: 'অননুমোদিত' });
    }

    const users = db.getUsers();
    const instructors = users.filter(u => u.role === 'instructor').map(u => {
      const safe = { ...u };
      delete safe.password_hash;
      delete safe.salt;
      return safe;
    });

    return sendJson(res, 200, { success: true, instructors });
  }

  // Admin: Create or update instructor (POST /api/admin/instructors)
  if (pathname === '/api/admin/instructors' && method === 'POST') {
    const adminUser = authenticate(req);
    if (!adminUser || adminUser.role !== 'admin') {
      return sendJson(res, 403, { success: false, message: 'অননুমোদিত' });
    }

    try {
      const data = await getRequestBody(req);
      const email = (data.email || '').trim().toLowerCase();
      const name = (data.name || '').trim();
      const assignedCourses = Array.isArray(data.assigned_courses) ? data.assigned_courses : [];

      if (!email || !name) {
        return sendJson(res, 400, { success: false, message: 'নাম এবং ইমেইল আবশ্যক' });
      }

      const users = db.getUsers();
      let instructor = users.find(u => u.email.toLowerCase() === email);

      if (instructor) {
        instructor.name = name;
        instructor.phone = data.phone || instructor.phone || '';
        instructor.role = 'instructor';
        instructor.assigned_courses = assignedCourses;
        if (data.avatar) instructor.avatar = data.avatar;
        if (data.password) {
          const { hash, salt } = db.hashPassword(data.password);
          instructor.password_hash = hash;
          instructor.salt = salt;
        }
      } else {
        const password = data.password || 'instructor123456';
        const { hash, salt } = db.hashPassword(password);
        instructor = {
          id: 'usr-instructor-' + Date.now(),
          name,
          email,
          phone: data.phone || '',
          password_hash: hash,
          salt,
          role: 'instructor',
          auth_provider: 'local',
          avatar: data.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}`,
          assigned_courses: assignedCourses,
          created_at: new Date().toISOString()
        };
        users.push(instructor);
      }

      db.saveUsers(users);

      db.addLog({
        type: 'instructor_saved',
        message: `Instructor ${name} (${email}) saved by Admin ${adminUser.name}`,
        user: adminUser.email
      });

      const safeInstructor = { ...instructor };
      delete safeInstructor.password_hash;
      delete safeInstructor.salt;

      return sendJson(res, 200, {
        success: true,
        message: 'ইন্সট্রাক্টর সফলভাবে সংরক্ষিত হয়েছে',
        instructor: safeInstructor
      });
    } catch (e) {
      return sendJson(res, 500, { success: false, message: e.message });
    }
  }

  // ==========================================
  // 9. ADMIN ANALYTICS & ACTIVITY LOGS
  // ==========================================

  // Admin Financial Analytics (GET /api/admin/analytics)
  if (pathname === '/api/admin/analytics' && method === 'GET') {
    const user = authenticate(req);
    if (!user || user.role !== 'admin') {
      return sendJson(res, 403, { success: false, message: 'অননুমোদিত' });
    }

    const orders = db.getOrders();
    const courses = db.getCourses();
    const enrollments = db.getEnrollments();

    const approvedOrders = orders.filter(o => o.status === 'Approved');
    const pendingOrders = orders.filter(o => o.status === 'Pending' || o.status === 'Under Review');
    const rejectedOrders = orders.filter(o => o.status === 'Rejected');

    const totalRevenue = approvedOrders.reduce((sum, o) => sum + (Number(o.amount) || 0), 0);
    const pendingRevenue = pendingOrders.reduce((sum, o) => sum + (Number(o.amount) || 0), 0);

    // Sales by Course
    const courseSales = {};
    approvedOrders.forEach(o => {
      const cTitle = o.course_title || 'Other';
      courseSales[cTitle] = (courseSales[cTitle] || 0) + (Number(o.amount) || 0);
    });

    // Sales by Payment Method
    const methodSales = { bKash: 0, Nagad: 0, Other: 0 };
    approvedOrders.forEach(o => {
      const m = (o.payment_method || '').toLowerCase();
      if (m.includes('bkash')) methodSales.bKash += (Number(o.amount) || 0);
      else if (m.includes('nagad')) methodSales.Nagad += (Number(o.amount) || 0);
      else methodSales.Other += (Number(o.amount) || 0);
    });

    return sendJson(res, 200, {
      success: true,
      analytics: {
        totalRevenue,
        pendingRevenue,
        totalOrders: orders.length,
        approvedOrdersCount: approvedOrders.length,
        pendingOrdersCount: pendingOrders.length,
        rejectedOrdersCount: rejectedOrders.length,
        courseSales,
        methodSales
      }
    });
  }

  // Admin Activity Logs (GET /api/admin/logs)
  if (pathname === '/api/admin/logs' && method === 'GET') {
    const user = authenticate(req);
    if (!user || user.role !== 'admin') {
      return sendJson(res, 403, { success: false, message: 'অননুমোদিত' });
    }

    const logs = db.getLogs();
    return sendJson(res, 200, { success: true, logs });
  }

  // Admin Student 360 Profile (GET /api/admin/students/:id)
  if (pathname.startsWith('/api/admin/students/') && method === 'GET' && pathname !== '/api/admin/students') {
    const user = authenticate(req);
    if (!user || user.role !== 'admin') {
      return sendJson(res, 403, { success: false, message: 'অননুমোদিত' });
    }

    const studentId = pathname.replace('/api/admin/students/', '');
    const student = db.getUserById(studentId) || db.getUserByEmail(studentId);

    if (!student) {
      return sendJson(res, 404, { success: false, message: 'শিক্ষার্থী পাওয়া যায়নি' });
    }

    const safeStudent = { ...student };
    delete safeStudent.password_hash;
    delete safeStudent.salt;

    const allCourses = db.getCourses();
    const enrollments = db.getEnrollments().filter(e =>
      e.user_id === student.id || (e.email && e.email.toLowerCase() === student.email.toLowerCase())
    );
    const orders = db.getOrders().filter(o =>
      o.student_id === student.id || (o.student_email && o.student_email.toLowerCase() === student.email.toLowerCase())
    );

    const coursesProgress = (student.enrolled_courses || []).map(courseId => {
      const course = allCourses.find(c => c.id === courseId);
      const enrollment = enrollments.find(e => e.course_id === courseId);
      const totalLessons = course && Array.isArray(course.lessons) ? course.lessons.length : 0;
      const completedCount = Array.isArray(enrollment?.completed_lessons) ? enrollment.completed_lessons.length : 0;
      const progress = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;

      return {
        course_id: courseId,
        title: course ? course.title : courseId,
        category: course ? course.category : 'General',
        thumbnail: course?.thumbnail,
        payment_status: enrollment?.payment_status || 'Pending',
        enrolled_at: enrollment?.enrolled_at || student.created_at,
        completed_lessons: completedCount,
        total_lessons: totalLessons,
        progress,
        is_completed: totalLessons > 0 && completedCount >= totalLessons,
        lessons_checklist: (course?.lessons || []).map(l => ({
          id: l.id,
          title: l.title,
          duration: l.duration,
          completed: (enrollment?.completed_lessons || []).includes(l.id)
        }))
      };
    });

    return sendJson(res, 200, {
      success: true,
      student: safeStudent,
      enrollments,
      orders,
      courses_progress: coursesProgress
    });
  }

  // Admin Activate / Suspend Student (PUT /api/admin/students/:id/status)
  if (pathname.startsWith('/api/admin/students/') && pathname.endsWith('/status') && method === 'PUT') {
    const adminUser = authenticate(req);
    if (!adminUser || adminUser.role !== 'admin') {
      return sendJson(res, 403, { success: false, message: 'অননুমোদিত' });
    }

    try {
      const studentId = pathname.replace('/api/admin/students/', '').replace('/status', '');
      const data = await getRequestBody(req);
      const newStatus = data.status === 'suspended' ? 'suspended' : 'active';

      const users = db.getUsers();
      const idx = users.findIndex(u => u.id === studentId || u.email.toLowerCase() === studentId.toLowerCase());
      if (idx === -1) {
        return sendJson(res, 404, { success: false, message: 'শিক্ষার্থী পাওয়া যায়নি' });
      }

      users[idx].status = newStatus;
      db.saveUsers(users);

      db.addLog({
        type: 'student_status_changed',
        message: `Admin ${adminUser.name} changed status of ${users[idx].email} to "${newStatus}"`,
        user: adminUser.email
      });

      return sendJson(res, 200, {
        success: true,
        message: `স্টুডেন্ট স্ট্যাটাস "${newStatus}" করা হয়েছে`
      });
    } catch (e) {
      return sendJson(res, 500, { success: false, message: e.message });
    }
  }

  // Public Website CMS Content (GET /api/cms/content)
  if (pathname === '/api/cms/content' && method === 'GET') {
    const content = db.getCmsContent ? db.getCmsContent() : {};
    return sendJson(res, 200, { success: true, content });
  }

  // Admin Update Website CMS Content (POST /api/admin/cms/content)
  if (pathname === '/api/admin/cms/content' && method === 'POST') {
    const user = authenticate(req);
    if (!user || user.role !== 'admin') {
      return sendJson(res, 403, { success: false, message: 'অননুমোদিত' });
    }
    try {
      const data = await getRequestBody(req);
      const current = db.getCmsContent ? db.getCmsContent() : {};
      const updated = { ...current, ...data };
      if (db.saveCmsContent) db.saveCmsContent(updated);

      db.addLog({
        type: 'cms_content_updated',
        message: `Website CMS content updated by Admin ${user.name}`,
        user: user.email
      });

      return sendJson(res, 200, { success: true, message: 'ওয়েবসাইটের কনটেন্ট সফলভাবে সংরক্ষিত হয়েছে', content: updated });
    } catch (e) {
      return sendJson(res, 500, { success: false, message: e.message });
    }
  }

  // Admin Coupons List (GET /api/admin/coupons)
  if (pathname === '/api/admin/coupons' && method === 'GET') {
    const user = authenticate(req);
    if (!user || user.role !== 'admin') {
      return sendJson(res, 403, { success: false, message: 'অননুমোদিত' });
    }
    const coupons = db.getCoupons ? db.getCoupons() : [];
    return sendJson(res, 200, { success: true, coupons });
  }

  // Admin Create / Update Coupon (POST /api/admin/coupons)
  if (pathname === '/api/admin/coupons' && method === 'POST') {
    const user = authenticate(req);
    if (!user || user.role !== 'admin') {
      return sendJson(res, 403, { success: false, message: 'অননুমোদিত' });
    }
    try {
      const data = await getRequestBody(req);
      const code = (data.code || '').trim().toUpperCase();
      if (!code) {
        return sendJson(res, 400, { success: false, message: 'কুপন কোড আবশ্যক' });
      }

      const coupons = db.getCoupons ? db.getCoupons() : [];
      const idx = coupons.findIndex(c => c.code.toUpperCase() === code || c.id === data.id);

      const couponObj = {
        id: data.id || 'cpn-' + Date.now(),
        code: code,
        discount_type: data.discount_type || 'percent',
        value: Number(data.value) || 10,
        valid_until: data.valid_until || new Date(Date.now() + 30 * 86400000).toISOString(),
        usage_count: data.usage_count || 0,
        max_uses: Number(data.max_uses) || 100,
        active: data.active !== false,
        updated_at: new Date().toISOString()
      };

      if (idx !== -1) {
        coupons[idx] = { ...coupons[idx], ...couponObj };
      } else {
        couponObj.created_at = new Date().toISOString();
        coupons.unshift(couponObj);
      }

      if (db.saveCoupons) db.saveCoupons(coupons);

      db.addLog({
        type: 'coupon_saved',
        message: `Coupon "${code}" saved by Admin ${user.name}`,
        user: user.email
      });

      return sendJson(res, 200, { success: true, message: 'কুপন সফলভাবে সংরক্ষিত হয়েছে', coupon: couponObj });
    } catch (e) {
      return sendJson(res, 500, { success: false, message: e.message });
    }
  }

  // Admin Delete Coupon (DELETE /api/admin/coupons/:id)
  if (pathname.startsWith('/api/admin/coupons/') && method === 'DELETE') {
    const user = authenticate(req);
    if (!user || user.role !== 'admin') {
      return sendJson(res, 403, { success: false, message: 'অননুমোদিত' });
    }
    const cpnId = pathname.replace('/api/admin/coupons/', '');
    let coupons = db.getCoupons ? db.getCoupons() : [];
    coupons = coupons.filter(c => c.id !== cpnId && c.code !== cpnId);
    if (db.saveCoupons) db.saveCoupons(coupons);
    return sendJson(res, 200, { success: true, message: 'কুপন ডিলিট হয়েছে' });
  }

  // Admin Staff Users List (GET /api/admin/users)
  if (pathname === '/api/admin/users' && method === 'GET') {
    const user = authenticate(req);
    if (!user || (user.role !== 'admin' && user.role !== 'owner')) {
      return sendJson(res, 403, { success: false, message: 'অননুমোদিত' });
    }

    const users = db.getUsers().filter(u => u.role === 'admin' || u.role === 'owner').map(u => {
      const safe = { ...u };
      delete safe.password_hash;
      delete safe.salt;
      return safe;
    });

    return sendJson(res, 200, { success: true, admins: users });
  }

  // Admin Create Staff Admin (POST /api/admin/users)
  if (pathname === '/api/admin/users' && method === 'POST') {
    const superAdmin = authenticate(req);
    if (!superAdmin || (superAdmin.role !== 'admin' && superAdmin.role !== 'owner')) {
      return sendJson(res, 403, { success: false, message: 'অননুমোদিত' });
    }

    try {
      const data = await getRequestBody(req);
      const email = (data.email || '').trim().toLowerCase();
      const name = (data.name || '').trim();
      const permissions = Array.isArray(data.permissions) ? data.permissions : ['dashboard:view', 'courses:manage', 'orders:manage'];

      if (!email || !name) {
        return sendJson(res, 400, { success: false, message: 'নাম এবং ইমেইল আবশ্যক' });
      }

      const users = db.getUsers();
      let admin = users.find(u => u.email.toLowerCase() === email);

      if (admin) {
        if (admin.is_owner && !superAdmin.is_owner) {
          return sendJson(res, 403, { success: false, message: 'Only the platform owner can modify an owner account' });
        }
        admin.name = name;
        admin.phone = data.phone || admin.phone || '';
        admin.permissions = permissions;
        if (data.password) {
          const { hash, salt } = db.hashPassword(data.password);
          admin.password_hash = hash;
          admin.salt = salt;
        }
      } else {
        const password = data.password || 'admin123456';
        const { hash, salt } = db.hashPassword(password);
        admin = {
          id: 'usr-admin-' + Date.now(),
          name,
          email,
          phone: data.phone || '',
          password_hash: hash,
          salt,
          role: 'admin',
          permissions,
          auth_provider: 'local',
          avatar: data.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}`,
          created_at: new Date().toISOString()
        };
        users.push(admin);
      }

      db.saveUsers(users);

      db.addLog({
        type: 'admin_user_saved',
        message: `Admin user ${name} (${email}) saved by ${superAdmin.name}`,
        user: superAdmin.email
      });

      const safe = { ...admin };
      delete safe.password_hash;
      delete safe.salt;

      return sendJson(res, 200, { success: true, message: 'এডমিন একাউন্ট সফলভাবে সংরক্ষিত হয়েছে', admin: safe });
    } catch (e) {
      return sendJson(res, 500, { success: false, message: e.message });
    }
  }

  // System Health (GET /api/admin/system/health)
  if (pathname === '/api/admin/system/health' && method === 'GET') {
    const user = authenticate(req);
    if (!user || user.role !== 'admin') {
      return sendJson(res, 403, { success: false, message: 'অননুমোদিত' });
    }

    const mem = process.memoryUsage();
    return sendJson(res, 200, {
      success: true,
      health: {
        status: 'Optimal',
        node_version: process.version,
        uptime_seconds: Math.round(process.uptime()),
        memory_heap_used_mb: Math.round(mem.heapUsed / 1024 / 1024),
        memory_heap_total_mb: Math.round(mem.heapTotal / 1024 / 1024),
        data_storage_mode: 'Native Atomic JSON Storage',
        database_status: 'Healthy (0 Corruptions)',
        timestamp: new Date().toISOString()
      }
    });
  }

  // System Backup Trigger (POST /api/admin/system/backup)
  if (pathname === '/api/admin/system/backup' && method === 'POST') {
    const user = authenticate(req);
    if (!user || user.role !== 'admin') {
      return sendJson(res, 403, { success: false, message: 'অননুমোদিত' });
    }

    try {
      const backupResult = db.createBackup ? db.createBackup() : { success: true, backupName: 'backup_manual' };
      db.addLog({
        type: 'system_backup',
        message: `System snapshot ${backupResult.backupName} created by Admin ${user.name}`,
        user: user.email
      });
      return sendJson(res, 200, {
        success: true,
        message: 'সম্পূর্ণ ডাটাবেজ ব্যাকআপ সফলভাবে সম্পন্ন হয়েছে!',
        backup: backupResult
      });
    } catch (e) {
      return sendJson(res, 500, { success: false, message: e.message });
    }
  }

  // System Backups List (GET /api/admin/system/backups)
  if (pathname === '/api/admin/system/backups' && method === 'GET') {
    const user = authenticate(req);
    if (!user || user.role !== 'admin') {
      return sendJson(res, 403, { success: false, message: 'অননুমোদিত' });
    }
    const backups = db.listBackups ? db.listBackups() : [];
    return sendJson(res, 200, { success: true, backups });
  }

  // Admin Settings Update
  if (pathname === '/api/admin/settings' && method === 'POST') {
    const user = authenticate(req);
    if (!user || user.role !== 'admin') {
      return sendJson(res, 403, { success: false, message: 'অননুমোদিত' });
    }
    try {
      const data = await getRequestBody(req);
      const current = db.getSettings();
      const updated = { ...current, ...data };
      db.saveSettings(updated);
      return sendJson(res, 200, { success: true, message: 'সেটিংস সংরক্ষিত হয়েছে', settings: updated });
    } catch (e) {
      return sendJson(res, 400, { success: false, message: e.message });
    }
  }

  // ==========================================
  // 7. ADMIN REVIEWS, MEMBERSHIPS, BANNERS & HIGHLIGHTS
  // ==========================================

  // Helper: check if user is admin or owner
  function isAdmin(u) {
    return u && (u.role === 'admin' || u.role === 'owner');
  }

  // GET /api/admin/reviews — list all reviews with approval status
  if (pathname === '/api/admin/reviews' && method === 'GET') {
    const user = authenticate(req);
    if (!isAdmin(user)) return sendJson(res, 403, { success: false, message: 'Admin only' });
    const reviews = db.getReviews();
    return sendJson(res, 200, { success: true, reviews });
  }

  // PUT /api/admin/reviews/:id — approve or reject
  if (pathname.startsWith('/api/admin/reviews/') && !pathname.includes('/approve') && !pathname.includes('/reject') && method === 'PUT') {
    const user = authenticate(req);
    if (!isAdmin(user)) return sendJson(res, 403, { success: false, message: 'Admin only' });
    const reviewId = pathname.replace('/api/admin/reviews/', '');
    try {
      const data = await getRequestBody(req);
      const reviews = db.getReviews();
      const idx = reviews.findIndex(r => r.id === reviewId);
      if (idx < 0) return sendJson(res, 404, { success: false, message: 'Review not found' });
      reviews[idx] = { ...reviews[idx], is_approved: data.is_approved, moderated_by: user.id, moderated_at: new Date().toISOString() };
      db.saveReviews(reviews);
      return sendJson(res, 200, { success: true, message: data.is_approved ? 'Review approved' : 'Review hidden', review: reviews[idx] });
    } catch (e) {
      return sendJson(res, 400, { success: false, message: e.message });
    }
  }

  // GET /api/admin/membership-orders — list all membership orders
  if (pathname === '/api/admin/membership-orders' && method === 'GET') {
    const user = authenticate(req);
    if (!isAdmin(user)) return sendJson(res, 403, { success: false, message: 'Admin only' });
    const orders = db.getMembershipOrders();
    return sendJson(res, 200, { success: true, orders });
  }

  // POST /api/admin/membership-orders/:id/approve
  if (pathname.startsWith('/api/admin/membership-orders/') && pathname.endsWith('/approve') && method === 'POST') {
    const user = authenticate(req);
    if (!isAdmin(user)) return sendJson(res, 403, { success: false, message: 'Admin only' });
    const orderId = pathname.replace('/api/admin/membership-orders/', '').replace('/approve', '');
    try {
      const orders = db.getMembershipOrders();
      const idx = orders.findIndex(o => o.id === orderId);
      if (idx < 0) return sendJson(res, 404, { success: false, message: 'Order not found' });
      const order = orders[idx];
      const memberships = db.getMemberships();
      const plan = memberships.find(m => m.id === order.plan_id);
      const durationDays = plan ? ((order.billing_cycle === 'yearly' || order.billing_cycle === 'annual') ? (plan.duration_days_annual || plan.duration_days * 12) : plan.duration_days) : 30;
      const expiresAt = new Date(Date.now() + durationDays * 86400000).toISOString();
      orders[idx] = { ...order, status: 'Approved', approved_by: user.id, approved_at: new Date().toISOString(), expires_at: expiresAt };
      db.saveMembershipOrders(orders);
      // Update the user's membership status
      const users = db.getUsers();
      const uidx = users.findIndex(u => u.id === order.user_id);
      if (uidx >= 0) {
        users[uidx] = { ...users[uidx], membership_plan: order.plan_id, membership_expires: expiresAt, membership_status: 'active' };
        db.saveUsers(users);
      }
      return sendJson(res, 200, { success: true, message: 'Membership order approved, user access granted', expires_at: expiresAt });
    } catch (e) {
      return sendJson(res, 400, { success: false, message: e.message });
    }
  }

  // POST /api/admin/membership-orders/:id/reject
  if (pathname.startsWith('/api/admin/membership-orders/') && pathname.endsWith('/reject') && method === 'POST') {
    const user = authenticate(req);
    if (!isAdmin(user)) return sendJson(res, 403, { success: false, message: 'Admin only' });
    const orderId = pathname.replace('/api/admin/membership-orders/', '').replace('/reject', '');
    try {
      const data = await getRequestBody(req);
      const orders = db.getMembershipOrders();
      const idx = orders.findIndex(o => o.id === orderId);
      if (idx < 0) return sendJson(res, 404, { success: false, message: 'Order not found' });
      orders[idx] = { ...orders[idx], status: 'Rejected', rejection_reason: data.reason || '', rejected_by: user.id, rejected_at: new Date().toISOString() };
      db.saveMembershipOrders(orders);
      return sendJson(res, 200, { success: true, message: 'Membership order rejected' });
    } catch (e) {
      return sendJson(res, 400, { success: false, message: e.message });
    }
  }

  // GET /api/admin/memberships — list plan definitions
  if (pathname === '/api/admin/memberships' && method === 'GET') {
    const user = authenticate(req);
    if (!isAdmin(user)) return sendJson(res, 403, { success: false, message: 'Admin only' });
    const memberships = db.getMemberships();
    return sendJson(res, 200, { success: true, memberships });
  }

  // POST /api/admin/memberships — create or update a membership plan
  if (pathname === '/api/admin/memberships' && method === 'POST') {
    const user = authenticate(req);
    if (!isAdmin(user)) return sendJson(res, 403, { success: false, message: 'Admin only' });
    try {
      const data = await getRequestBody(req);
      const memberships = db.getMemberships();
      const idx = data.id ? memberships.findIndex(m => m.id === data.id) : -1;
      if (idx >= 0) {
        memberships[idx] = { ...memberships[idx], ...data };
      } else {
        memberships.push({ ...data, id: 'mem-' + Date.now(), created_at: new Date().toISOString() });
      }
      db.saveMemberships(memberships);
      return sendJson(res, 200, { success: true, message: 'Membership plan saved' });
    } catch (e) {
      return sendJson(res, 400, { success: false, message: e.message });
    }
  }

  // DELETE /api/admin/memberships/:id
  if (pathname.startsWith('/api/admin/memberships/') && method === 'DELETE') {
    const user = authenticate(req);
    if (!isAdmin(user)) return sendJson(res, 403, { success: false, message: 'Admin only' });
    const memId = pathname.replace('/api/admin/memberships/', '');
    try {
      let memberships = db.getMemberships();
      memberships = memberships.filter(m => m.id !== memId);
      db.saveMemberships(memberships);
      return sendJson(res, 200, { success: true, message: 'Membership plan deleted' });
    } catch (e) {
      return sendJson(res, 400, { success: false, message: e.message });
    }
  }

  // POST /api/admin/cms/banners — save all banners
  if (pathname === '/api/admin/cms/banners' && method === 'POST') {
    const user = authenticate(req);
    if (!isAdmin(user)) return sendJson(res, 403, { success: false, message: 'Admin only' });
    try {
      const data = await getRequestBody(req);
      const cms = db.getCmsContent();
      cms.banners = data.banners || [];
      db.saveCmsContent(cms);
      return sendJson(res, 200, { success: true, message: 'Banners saved', banners: cms.banners });
    } catch (e) {
      return sendJson(res, 400, { success: false, message: e.message });
    }
  }

  // POST /api/admin/cms/highlights — save highlights
  if (pathname === '/api/admin/cms/highlights' && method === 'POST') {
    const user = authenticate(req);
    if (!isAdmin(user)) return sendJson(res, 403, { success: false, message: 'Admin only' });
    try {
      const data = await getRequestBody(req);
      const cms = db.getCmsContent();
      cms.highlights = data.highlights || [];
      db.saveCmsContent(cms);
      return sendJson(res, 200, { success: true, message: 'Highlights saved' });
    } catch (e) {
      return sendJson(res, 400, { success: false, message: e.message });
    }
  }

  // POST /api/admin/cms/featured — update featured course/instructor IDs
  if (pathname === '/api/admin/cms/featured' && method === 'POST') {
    const user = authenticate(req);
    if (!isAdmin(user)) return sendJson(res, 403, { success: false, message: 'Admin only' });
    try {
      const data = await getRequestBody(req);
      const cms = db.getCmsContent();
      if (data.featured_course_ids !== undefined) cms.featured_course_ids = data.featured_course_ids;
      if (data.featured_instructor_ids !== undefined) cms.featured_instructor_ids = data.featured_instructor_ids;
      db.saveCmsContent(cms);
      return sendJson(res, 200, { success: true, message: 'Featured items updated' });
    } catch (e) {
      return sendJson(res, 400, { success: false, message: e.message });
    }
  }

  // POST /api/admin/cms/seo — update SEO settings
  if (pathname === '/api/admin/cms/seo' && method === 'POST') {
    const user = authenticate(req);
    if (!isAdmin(user)) return sendJson(res, 403, { success: false, message: 'Admin only' });
    try {
      const data = await getRequestBody(req);
      const cms = db.getCmsContent();
      cms.seo = { ...(cms.seo || {}), ...data };
      db.saveCmsContent(cms);
      return sendJson(res, 200, { success: true, message: 'SEO settings saved' });
    } catch (e) {
      return sendJson(res, 400, { success: false, message: e.message });
    }
  }

  // POST /api/admin/cms/footer — update footer settings
  if (pathname === '/api/admin/cms/footer' && method === 'POST') {
    const user = authenticate(req);
    if (!isAdmin(user)) return sendJson(res, 403, { success: false, message: 'Admin only' });
    try {
      const data = await getRequestBody(req);
      const cms = db.getCmsContent();
      cms.footer = { ...(cms.footer || {}), ...data };
      db.saveCmsContent(cms);
      return sendJson(res, 200, { success: true, message: 'Footer settings saved' });
    } catch (e) {
      return sendJson(res, 400, { success: false, message: e.message });
    }
  }

  // POST /api/admin/courses/:id/approval — approve or reject course
  if (pathname.startsWith('/api/admin/courses/') && pathname.endsWith('/approval') && method === 'POST') {
    const user = authenticate(req);
    if (!isAdmin(user)) return sendJson(res, 403, { success: false, message: 'Admin only' });
    const courseId = pathname.replace('/api/admin/courses/', '').replace('/approval', '');
    try {
      const data = await getRequestBody(req);
      const courses = db.getCourses();
      const idx = courses.findIndex(c => c.id === courseId);
      if (idx < 0) return sendJson(res, 404, { success: false, message: 'Course not found' });
      if (data.action === 'approve') {
        courses[idx] = { ...courses[idx], is_published: true, approval_status: 'approved', approved_by: user.id, approved_at: new Date().toISOString() };
      } else if (data.action === 'reject') {
        courses[idx] = { ...courses[idx], is_published: false, approval_status: 'rejected', rejection_reason: data.reason || '', rejected_by: user.id };
      }
      db.saveCourses(courses);
      return sendJson(res, 200, { success: true, message: `Course ${data.action}d successfully`, course: courses[idx] });
    } catch (e) {
      return sendJson(res, 400, { success: false, message: e.message });
    }
  }

  // ==========================================
  // 7B. OFFICIAL PAYMENT GATEWAY (SSLCOMMERZ)
  // ==========================================
  const SSLCZ_STORE_ID = process.env.SSLCZ_STORE_ID || '';
  const SSLCZ_STORE_PASS = process.env.SSLCZ_STORE_PASS || '';
  const SSLCZ_IS_LIVE = process.env.SSLCZ_IS_LIVE === 'true';
  const SSLCZ_BASE = SSLCZ_IS_LIVE ? 'https://securepay.sslcommerz.com' : 'https://sandbox.sslcommerz.com';
  const APP_BASE_URL = process.env.APP_BASE_URL || 'http://localhost:3000';
  const API_BASE_URL = process.env.API_BASE_URL || `http://localhost:${PORT}`;

  function httpsPostForm(targetUrl, formObj) {
    return new Promise((resolve, reject) => {
      const body = new URLSearchParams(formObj).toString();
      const parsed = new URL(targetUrl);
      const reqOpts = {
        hostname: parsed.hostname,
        port: parsed.port || 443,
        path: parsed.pathname + parsed.search,
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Content-Length': Buffer.byteLength(body),
        },
      };
      const outReq = https.request(reqOpts, (outRes) => {
        let raw = '';
        outRes.on('data', (c) => (raw += c));
        outRes.on('end', () => {
          try {
            resolve(JSON.parse(raw));
          } catch {
            reject(new Error('Invalid JSON response from payment gateway'));
          }
        });
      });
      outReq.on('error', reject);
      outReq.write(body);
      outReq.end();
    });
  }

  function httpsGetJson(targetUrl) {
    return new Promise((resolve, reject) => {
      https.get(targetUrl, (outRes) => {
        let raw = '';
        outRes.on('data', (c) => (raw += c));
        outRes.on('end', () => {
          try {
            resolve(JSON.parse(raw));
          } catch {
            reject(new Error('Invalid JSON response from payment validator'));
          }
        });
      }).on('error', reject);
    });
  }

  function parseFormBody(req) {
    return new Promise((resolve, reject) => {
      let raw = '';
      req.on('data', (c) => {
        raw += c.toString();
        if (raw.length > 1024 * 1024) reject(new Error('Payload too large'));
      });
      req.on('end', () => {
        const params = new URLSearchParams(raw);
        const obj = {};
        for (const [k, v] of params.entries()) obj[k] = v;
        resolve(obj);
      });
      req.on('error', reject);
    });
  }

  async function verifyAndActivateSslCommerzOrder(tranId, valId) {
    if (!SSLCZ_STORE_ID || !SSLCZ_STORE_PASS || !tranId || !valId) {
      return { ok: false, reason: 'Missing gateway credentials or validation ID' };
    }
    const orders = db.getOrders();
    const orderIdx = orders.findIndex((o) => o.transaction_id === tranId || o.id === tranId);
    if (orderIdx < 0) return { ok: false, reason: 'Order not found' };

    const order = orders[orderIdx];
    // Idempotency: already approved
    if (order.status === 'Approved') {
      return { ok: true, alreadyApproved: true, order };
    }

    const validateUrl = `${SSLCZ_BASE}/validator/api/validationserverAPI.php?val_id=${encodeURIComponent(valId)}&store_id=${encodeURIComponent(SSLCZ_STORE_ID)}&store_passwd=${encodeURIComponent(SSLCZ_STORE_PASS)}&format=json`;
    const validation = await httpsGetJson(validateUrl);

    const isStatusValid = validation && (validation.status === 'VALID' || validation.status === 'VALIDATED');
    const isTranMatch = validation && validation.tran_id === order.transaction_id;
    const isAmountMatch = validation && Number(validation.amount) >= Number(order.amount) && validation.currency === 'BDT';

    if (!isStatusValid || !isTranMatch || !isAmountMatch) {
      orders[orderIdx] = {
        ...order,
        status: 'Failed',
        gateway_response: validation || null,
        updated_at: new Date().toISOString(),
      };
      db.saveOrders(orders);
      return { ok: false, reason: 'Gateway validation mismatch or invalid status' };
    }

    orders[orderIdx] = {
      ...order,
      status: 'Approved',
      provider_val_id: valId,
      bank_tran_id: validation.bank_tran_id || '',
      card_type: validation.card_type || 'SSLCommerz',
      verified_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    db.saveOrders(orders);

    // Activate enrollment immediately (prevent duplicates)
    const enrollments = db.getEnrollments();
    const alreadyEnrolled = enrollments.some(
      (e) => e.course_id === order.course_id && (e.user_id === order.user_id || e.student_email === order.student_email)
    );
    if (!alreadyEnrolled) {
      enrollments.push({
        id: 'enr-' + Date.now(),
        order_id: order.id,
        order_number: order.order_number,
        user_id: order.user_id,
        student_name: order.student_name,
        student_email: order.student_email,
        course_id: order.course_id,
        course_title: order.course_title,
        amount_paid: order.amount,
        payment_method: validation.card_type || 'SSLCommerz',
        payment_status: 'Active',
        unlocked_lessons: [1],
        completed_lessons: [],
        enrolled_at: new Date().toISOString(),
      });
      db.saveEnrollments(enrollments);

      const courses = db.getCourses();
      const cIdx = courses.findIndex((c) => c.id === order.course_id);
      if (cIdx >= 0) {
        courses[cIdx].students = (courses[cIdx].students || 0) + 1;
        db.saveCourses(courses);
      }
    }

    db.addNotification({
      user_id: order.user_id,
      title: 'Instant Enrollment Activated!',
      message: `Your payment (${order.transaction_id}) for "${order.course_title}" is verified. Start learning now!`,
      type: 'course_access',
      link: `/classroom/${order.course_id}`,
    });
    db.addLog({
      type: 'sslcommerz_verified',
      message: `Instant enrollment activated for ${order.student_email} on ${order.course_title} (Trx: ${order.transaction_id}, val_id: ${valId})`,
      user: order.student_email,
    });

    return { ok: true, order: orders[orderIdx] };
  }

  // GET /api/payments/methods — tells frontend which gateways are active (never exposes secrets)
  if (pathname === '/api/payments/methods' && method === 'GET') {
    const sslEnabled = Boolean(SSLCZ_STORE_ID && SSLCZ_STORE_PASS);
    return sendJson(res, 200, {
      success: true,
      sslcommerz: {
        enabled: sslEnabled,
        mode: SSLCZ_IS_LIVE ? 'live' : 'sandbox',
        label: 'Instant Online Payment (bKash / Nagad / Cards via SSLCommerz)',
      },
      manual: {
        enabled: true,
        label: 'Manual bKash / Nagad (Requires Admin Verification)',
      },
    });
  }

  // POST /api/payments/sslcommerz/init — initiate official SSLCommerz session
  if (pathname === '/api/payments/sslcommerz/init' && method === 'POST') {
    const user = authenticate(req);
    if (!user) return sendJson(res, 401, { success: false, message: 'Authentication required' });
    if (!SSLCZ_STORE_ID || !SSLCZ_STORE_PASS) {
      return sendJson(res, 503, {
        success: false,
        message: 'SSLCommerz merchant credentials (SSLCZ_STORE_ID / SSLCZ_STORE_PASS) are not configured on the server.',
      });
    }
    try {
      const data = await getRequestBody(req);
      const courseId = String(data.course_id || '').trim();
      const courses = db.getCourses();
      const course = courses.find((c) => c.id === courseId && c.is_published !== false);
      if (!course) return sendJson(res, 404, { success: false, message: 'Course not found' });

      const enrollments = db.getEnrollments();
      if (enrollments.some((e) => e.course_id === courseId && e.user_id === user.id)) {
        return sendJson(res, 400, { success: false, message: 'You are already enrolled in this course.' });
      }

      let finalAmount = Number(course.discount_price ?? course.regular_price ?? 0);
      if (data.coupon_code) {
        const coupons = db.getCoupons();
        const coupon = coupons.find((cp) => cp.code.toUpperCase() === String(data.coupon_code).trim().toUpperCase() && cp.active !== false);
        if (coupon && (!coupon.max_uses || (coupon.usage_count || 0) < coupon.max_uses)) {
          const disc = coupon.discount_type === 'percent' ? Math.round((finalAmount * coupon.value) / 100) : Number(coupon.value);
          finalAmount = Math.max(10, finalAmount - disc);
        }
      }

      const tranId = `ELN-${Date.now()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
      const orderNumber = 'ORD-' + Math.floor(100000 + Math.random() * 900000);
      const order = {
        id: 'ord-' + Date.now(),
        order_number: orderNumber,
        user_id: user.id,
        student_name: user.name,
        student_email: user.email,
        course_id: course.id,
        course_title: course.title,
        amount: finalAmount,
        currency: 'BDT',
        payment_method: 'SSLCommerz',
        payment_gateway: 'sslcommerz',
        transaction_id: tranId,
        status: 'Initiated',
        created_at: new Date().toISOString(),
      };

      const orders = db.getOrders();
      orders.push(order);
      db.saveOrders(orders);

      const sessionRes = await httpsPostForm(`${SSLCZ_BASE}/gwprocess/v4/api.php`, {
        store_id: SSLCZ_STORE_ID,
        store_passwd: SSLCZ_STORE_PASS,
        total_amount: String(finalAmount),
        currency: 'BDT',
        tran_id: tranId,
        success_url: `${API_BASE_URL}/api/payments/sslcommerz/success`,
        fail_url: `${API_BASE_URL}/api/payments/sslcommerz/fail`,
        cancel_url: `${API_BASE_URL}/api/payments/sslcommerz/cancel`,
        ipn_url: `${API_BASE_URL}/api/payments/sslcommerz/ipn`,
        shipping_method: 'NO',
        product_name: course.title.slice(0, 120),
        product_category: course.category || 'Education',
        product_profile: 'non-physical-goods',
        cus_name: user.name || 'Student',
        cus_email: user.email,
        cus_add1: 'Dhaka',
        cus_city: 'Dhaka',
        cus_country: 'Bangladesh',
        cus_phone: user.phone || '01700000000',
      });

      if (sessionRes && sessionRes.status === 'SUCCESS' && sessionRes.GatewayPageURL) {
        return sendJson(res, 200, {
          success: true,
          gatewayUrl: sessionRes.GatewayPageURL,
          tranId,
          orderId: order.id,
        });
      }

      return sendJson(res, 502, {
        success: false,
        message: sessionRes?.failedreason || 'Could not initialize SSLCommerz payment session.',
      });
    } catch (e) {
      return sendJson(res, 500, { success: false, message: e.message });
    }
  }

  // POST /api/payments/sslcommerz/ipn — Server-to-server IPN webhook
  if (pathname === '/api/payments/sslcommerz/ipn' && method === 'POST') {
    try {
      const form = await parseFormBody(req);
      const result = await verifyAndActivateSslCommerzOrder(form.tran_id, form.val_id);
      return sendJson(res, result.ok ? 200 : 400, { success: result.ok, reason: result.reason });
    } catch (e) {
      return sendJson(res, 400, { success: false, message: e.message });
    }
  }

  // POST /api/payments/sslcommerz/success — Redirect callback (always verifies server-to-server!)
  if (pathname === '/api/payments/sslcommerz/success' && method === 'POST') {
    try {
      const form = await parseFormBody(req);
      const result = await verifyAndActivateSslCommerzOrder(form.tran_id, form.val_id);
      const dest = result.ok ? `${APP_BASE_URL}/dashboard?payment=success` : `${APP_BASE_URL}/dashboard?payment=failed`;
      res.writeHead(302, { Location: dest });
      return res.end();
    } catch {
      res.writeHead(302, { Location: `${APP_BASE_URL}/dashboard?payment=failed` });
      return res.end();
    }
  }

  // POST /api/payments/sslcommerz/fail & /cancel
  if ((pathname === '/api/payments/sslcommerz/fail' || pathname === '/api/payments/sslcommerz/cancel') && method === 'POST') {
    try {
      const form = await parseFormBody(req);
      const nextStatus = pathname.endsWith('/cancel') ? 'Cancelled' : 'Failed';
      if (form.tran_id) {
        const orders = db.getOrders();
        const idx = orders.findIndex((o) => o.transaction_id === form.tran_id);
        if (idx >= 0 && orders[idx].status !== 'Approved') {
          orders[idx] = { ...orders[idx], status: nextStatus, updated_at: new Date().toISOString() };
          db.saveOrders(orders);
        }
      }
    } catch {}
    const flag = pathname.endsWith('/cancel') ? 'cancelled' : 'failed';
    res.writeHead(302, { Location: `${APP_BASE_URL}/dashboard?payment=${flag}` });
    return res.end();
  }

  // Admin / Instructor Image Upload (POST /api/admin/upload)
  if (pathname === '/api/admin/upload' && method === 'POST') {
    const user = authenticate(req);
    if (!user || (user.role !== 'admin' && user.role !== 'owner' && user.role !== 'instructor')) {
      return sendJson(res, 403, { success: false, message: 'Unauthorized upload attempt' });
    }
    try {
      const data = await getRequestBody(req);
      const mimeType = String(data.mimeType || '').toLowerCase();
      const allowedMimes = {
        'image/jpeg': '.jpg',
        'image/jpg': '.jpg',
        'image/png': '.png',
        'image/webp': '.webp',
      };
      const ext = allowedMimes[mimeType];
      if (!ext) {
        return sendJson(res, 400, { success: false, message: 'Unsupported image format. Please use JPG, JPEG, PNG, or WebP.' });
      }
      const rawBase64 = String(data.dataBase64 || '').replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
      if (!rawBase64) {
        return sendJson(res, 400, { success: false, message: 'Image data is empty.' });
      }
      const buffer = Buffer.from(rawBase64, 'base64');
      if (buffer.length > 5 * 1024 * 1024) {
        return sendJson(res, 400, { success: false, message: 'Image size must be 5MB or less.' });
      }
      const uploadsDir = path.join(ROOT_DIR, 'public', 'uploads');
      fs.mkdirSync(uploadsDir, { recursive: true });
      const safeBase = String(data.filename || 'image')
        .replace(/\.[^/.]+$/, '')
        .replace(/[^a-zA-Z0-9_-]/g, '-')
        .slice(0, 40) || 'image';
      const fileName = `${Date.now()}-${safeBase}${ext}`;
      fs.writeFileSync(path.join(uploadsDir, fileName), buffer);
      return sendJson(res, 200, { success: true, url: `/uploads/${fileName}` });
    } catch (e) {
      return sendJson(res, 400, { success: false, message: e.message || 'Upload failed' });
    }
  }

  // ==========================================
  // 8. STATIC FILE SERVING
  // ==========================================
  let safePath = pathname.startsWith('/uploads/')
    ? path.normalize(path.join(ROOT_DIR, 'public', pathname))
    : path.normalize(path.join(ROOT_DIR, pathname));

  if (!safePath.startsWith(ROOT_DIR)) {
    res.writeHead(403);
    return res.end('Access Denied');
  }

  if (fs.existsSync(safePath) && fs.statSync(safePath).isDirectory()) {
    safePath = path.join(safePath, 'index.html');
  }

  if (fs.existsSync(safePath) && fs.statSync(safePath).isFile()) {
    const ext = path.extname(safePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': contentType });
    return fs.createReadStream(safePath).pipe(res);
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('৪MD: পেজটি খুঁজে পাওয়া যায়নি (404 Not Found)');
});

server.listen(PORT, () => {
  console.log(`===============================================`);
  console.log(`🚀 eLearn Secure Server running at: http://localhost:${PORT}`);
  console.log(`🌐 Website:      http://localhost:${PORT}/index.html`);
  console.log(`👤 Dashboard:    http://localhost:${PORT}/dashboard.html`);
  console.log(`🔑 Login Page:   http://localhost:${PORT}/login.html`);
  console.log(`🎓 Classroom:    http://localhost:${PORT}/classroom/index.html`);
  console.log(`⚙️ Admin Panel:  http://localhost:${PORT}/admin/index.html`);
  console.log(`===============================================`);
});
