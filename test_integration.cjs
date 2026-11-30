const http = require('http');

async function testApi() {
  console.log('--- Starting E_Learn API Integration Test Suite ---');
  let failures = 0;
  let passed = 0;

  function req(options, postData = null) {
    return new Promise((resolve, reject) => {
      const request = http.request(options, (res) => {
        let body = '';
        res.on('data', (chunk) => body += chunk);
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, headers: res.headers, data: JSON.parse(body) });
          } catch (e) {
            resolve({ status: res.statusCode, headers: res.headers, data: body });
          }
        });
      });
      request.on('error', reject);
      if (postData) {
        request.write(typeof postData === 'string' ? postData : JSON.stringify(postData));
      }
      request.end();
    });
  }

  // 1. Health check / Courses list
  try {
    const res = await req({
      hostname: '127.0.0.1',
      port: 5000,
      path: '/api/courses',
      method: 'GET'
    });
    if (res.status === 200 && res.data.success && Array.isArray(res.data.courses)) {
      console.log(`[PASS] GET /api/courses: Retrieved ${res.data.courses.length} courses.`);
      passed++;
    } else {
      console.error('[FAIL] GET /api/courses:', res);
      failures++;
    }
  } catch (err) {
    console.error('[ERROR] GET /api/courses:', err.message);
    failures++;
  }

  // 2. Specific Course details
  try {
    const res = await req({
      hostname: '127.0.0.1',
      port: 5000,
      path: '/api/courses/course-revit',
      method: 'GET'
    });
    if (res.status === 200 && res.data.success && res.data.course.id === 'course-revit') {
      console.log(`[PASS] GET /api/courses/course-revit: Loaded "${res.data.course.title}".`);
      passed++;
    } else {
      console.error('[FAIL] GET /api/courses/course-revit:', res);
      failures++;
    }
  } catch (err) {
    console.error('[ERROR] GET /api/courses/course-revit:', err.message);
    failures++;
  }

  // 3. User Login
  let adminToken = '';
  try {
    const res = await req({
      hostname: '127.0.0.1',
      port: 5000,
      path: '/api/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, { email: 'admin@elearnbd.com', password: 'admin123456' });

    if (res.status === 200 && res.data.success && res.data.token) {
      adminToken = res.data.token;
      console.log(`[PASS] POST /api/auth/login: Authenticated as ${res.data.user.name} (${res.data.user.role}).`);
      passed++;
    } else {
      console.error('[FAIL] POST /api/auth/login:', res);
      failures++;
    }
  } catch (err) {
    console.error('[ERROR] POST /api/auth/login:', err.message);
    failures++;
  }

  // 4. Auth Me check
  try {
    const res = await req({
      hostname: '127.0.0.1',
      port: 5000,
      path: '/api/auth/me',
      method: 'GET',
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    if (res.status === 200 && res.data.success && res.data.user.email === 'admin@elearnbd.com') {
      console.log(`[PASS] GET /api/auth/me: Verified session for ${res.data.user.email}.`);
      passed++;
    } else {
      console.error('[FAIL] GET /api/auth/me:', res);
      failures++;
    }
  } catch (err) {
    console.error('[ERROR] GET /api/auth/me:', err.message);
    failures++;
  }

  // 5. Classroom Access with courseId parameter normalization
  try {
    const res = await req({
      hostname: '127.0.0.1',
      port: 5000,
      path: '/api/classroom/access',
      method: 'POST',
      headers: { 
        'Authorization': `Bearer ${adminToken}`,
        'Content-Type': 'application/json'
      }
    }, { courseId: 'course-photoshop' });

    if (res.status === 200 && res.data.success && res.data.course) {
      const lessons = res.data.course.lessons || [];
      const hasVideoUrl = lessons.length > 0 && (lessons[0].videoUrl !== undefined || lessons[0].video_url !== undefined);
      console.log(`[PASS] POST /api/classroom/access (with courseId): Received ${lessons.length} lessons. Video URL normalized: ${hasVideoUrl}.`);
      passed++;
    } else {
      console.error('[FAIL] POST /api/classroom/access:', res);
      failures++;
    }
  } catch (err) {
    console.error('[ERROR] POST /api/classroom/access:', err.message);
    failures++;
  }

  // 6. Complete Lesson Progression
  try {
    const res = await req({
      hostname: '127.0.0.1',
      port: 5000,
      path: '/api/classroom/complete-lesson',
      method: 'POST',
      headers: { 
        'Authorization': `Bearer ${adminToken}`,
        'Content-Type': 'application/json'
      }
    }, { courseId: 'course-photoshop', lessonId: 1 });

    if (res.status === 200 && res.data.success) {
      console.log(`[PASS] POST /api/classroom/complete-lesson: Lesson completion recorded.`);
      passed++;
    } else {
      console.error('[FAIL] POST /api/classroom/complete-lesson:', res);
      failures++;
    }
  } catch (err) {
    console.error('[ERROR] POST /api/classroom/complete-lesson:', err.message);
    failures++;
  }

  // 7. Certificate Verification
  try {
    const res = await req({
      hostname: '127.0.0.1',
      port: 5000,
      path: '/api/verify-certificate',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, { certificateId: 'EL-2026-REVIT' });

    if (res.status === 200 && res.data.success) {
      console.log(`[PASS] POST /api/verify-certificate: Certificate verified for ${res.data.certificate.student_name}.`);
      passed++;
    } else {
      console.error('[FAIL] POST /api/verify-certificate:', res);
      failures++;
    }
  } catch (err) {
    console.error('[ERROR] POST /api/verify-certificate:', err.message);
    failures++;
  }

  // 8. Contact Form message dispatch
  try {
    const res = await req({
      hostname: '127.0.0.1',
      port: 5000,
      path: '/api/contact',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, {
      name: 'Architect Tanvir',
      email: 'tanvir@test.com',
      subject: 'Inquiry regarding corporate BIM training',
      message: 'Hello eLearn team, we are interested in Revit training for 10 architects.'
    });

    if (res.status === 200 && res.data.success) {
      console.log(`[PASS] POST /api/contact: Contact inquiry saved.`);
      passed++;
    } else {
      console.error('[FAIL] POST /api/contact:', res);
      failures++;
    }
  } catch (err) {
    console.error('[ERROR] POST /api/contact:', err.message);
    failures++;
  }

  // 9. Google Auth Security Verification: Fake/unverified token must be rejected!
  try {
    const res = await req({
      hostname: '127.0.0.1',
      port: 5000,
      path: '/api/auth/google',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, {
      token: 'fake_forged_google_jwt_token_12345'
    });

    if (res.status === 401 && !res.data.success) {
      console.log(`[PASS] POST /api/auth/google: Forged/unverified Google token correctly rejected (Status 401: "${res.data.message}").`);
      passed++;
    } else {
      console.error('[FAIL] POST /api/auth/google should have rejected forged token:', res);
      failures++;
    }
  } catch (err) {
    console.error('[ERROR] POST /api/auth/google:', err.message);
    failures++;
  }

  console.log(`\n--- Test Summary: ${passed} Passed, ${failures} Failed ---`);
  process.exit(failures > 0 ? 1 : 0);
}

testApi();
