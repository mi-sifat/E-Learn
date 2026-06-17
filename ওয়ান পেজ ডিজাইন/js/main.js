/* =============================================
   FAB Academy — JavaScript
   Freelancer Architects of Bangladesh
   ============================================= */

'use strict';

// ============================
// Course Data
// ============================
const courses = [
  {
    id: 1,
    title: "Mastering Revit: Complete BIM Solutions",
    instructor: "Al Masum Tamim",
    category: "software",
    tags: ["software", "bim"],
    price: 3000,
    originalPrice: 5000,
    rating: 5.0,
    students: 1200,
    duration: "48+ ঘণ্টা",
    badge: "bestseller",
    badgeText: "বেস্টসেলার",
    icon: "fas fa-drafting-compass",
    url: "course-revit.html",
    thumbnail: "https://edu.freelancerarchitectsbd.com/uploads/section/section_images/1705247836_thumbnail_revit.jpg"
  },
  {
    id: 2,
    title: "Architectural Drafting with AutoCAD (2D & 3D)",
    instructor: "Al Masum Tamim",
    category: "software",
    tags: ["software"],
    price: 2000,
    originalPrice: 4000,
    rating: 5.0,
    students: 2100,
    duration: "35+ ঘণ্টা",
    badge: "popular",
    badgeText: "জনপ্রিয়",
    icon: "fas fa-pencil-ruler",
    url: "course-autocad.html",
    thumbnail: ""
  },
  {
    id: 3,
    title: "SketchUp Exterior & Interior 3D Modeling",
    instructor: "Al Masum Tamim",
    category: "software",
    tags: ["software", "design"],
    price: 2500,
    originalPrice: 4500,
    rating: 5.0,
    students: 950,
    duration: "30+ ঘণ্টা",
    badge: "new",
    badgeText: "নতুন",
    icon: "fas fa-cube",
    url: "course-sketchup.html",
    thumbnail: ""
  },
  {
    id: 4,
    title: "3ds Max with V-Ray Rendering",
    instructor: "Al Masum Tamim",
    category: "software",
    tags: ["software", "design"],
    price: 3500,
    originalPrice: 6000,
    rating: 5.0,
    students: 780,
    duration: "40+ ঘণ্টা",
    badge: "bestseller",
    badgeText: "বেস্টসেলার",
    icon: "fas fa-boxes",
    url: "course-3dsmax.html",
    thumbnail: ""
  },
  {
    id: 5,
    title: "D5 Architectural Exterior & Interior Rendering",
    instructor: "Al Masum Tamim",
    category: "design",
    tags: ["design"],
    price: 2000,
    originalPrice: 3500,
    rating: 5.0,
    students: 640,
    duration: "25+ ঘণ্টা",
    badge: "new",
    badgeText: "নতুন",
    icon: "fas fa-layer-group",
    url: "course-d5render.html",
    thumbnail: ""
  },
  {
    id: 6,
    title: "Freelance Architect Mentorship Program",
    instructor: "Al Masum Tamim",
    category: "freelancing",
    tags: ["freelancing"],
    price: 5000,
    originalPrice: 10000,
    rating: 5.0,
    students: 420,
    duration: "মেন্টরশিপ + লাইভ",
    badge: "popular",
    badgeText: "জনপ্রিয়",
    icon: "fas fa-rocket",
    url: "course-mentorship.html",
    thumbnail: ""
  },
  {
    id: 7,
    title: "Lumion Architecture Rendering Masterclass",
    instructor: "Al Masum Tamim",
    category: "design",
    tags: ["design", "software"],
    price: 2500,
    originalPrice: 4000,
    rating: 5.0,
    students: 550,
    duration: "28+ ঘণ্টা",
    badge: null,
    icon: "fas fa-film",
    url: "https://edu.freelancerarchitectsbd.com/s/store/courses",
    thumbnail: ""
  },
  {
    id: 8,
    title: "ফ্রিল্যান্সিং শুরু করুন — ফ্রি কোর্স",
    instructor: "Al Masum Tamim",
    category: "free",
    tags: ["freelancing", "free"],
    price: 0,
    originalPrice: null,
    rating: 5.0,
    students: 3200,
    duration: "৫+ ঘণ্টা",
    badge: "free",
    badgeText: "ফ্রি",
    icon: "fas fa-gift",
    url: "https://edu.freelancerarchitectsbd.com/s/store/courses",
    thumbnail: ""
  }
];

const categoryMap = {
  "software": "সফটওয়্যার",
  "design": "ডিজাইন",
  "freelancing": "ফ্রিল্যান্সিং",
  "free": "বিনামূল্যে"
};

// ============================
// DOM Ready
// ============================
document.addEventListener('DOMContentLoaded', () => {
  initParticles();
  initCursor();
  initNavbar();
  initHamburger();
  initCounters();
  initCourses();
  initFilters();
  initTestimonialSlider();
  initScrollAnimations();
  initBackToTop();
  initSearch();
  initHeroAnimations();
  initSearchDropdown();
});

// ============================
// Particle Canvas
// ============================
function initParticles() {
  const canvas = document.getElementById('particleCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let W = window.innerWidth;
  let H = window.innerHeight;
  canvas.width = W;
  canvas.height = H;

  const PARTICLE_COUNT = Math.min(60, Math.floor(W / 20));
  const particles = [];

  class Particle {
    constructor() { this.reset(); }
    reset() {
      this.x = Math.random() * W;
      this.y = Math.random() * H;
      this.size = Math.random() * 2 + 0.5;
      this.speedX = (Math.random() - 0.5) * 0.4;
      this.speedY = (Math.random() - 0.5) * 0.4;
      this.opacity = Math.random() * 0.5 + 0.1;
      this.color = Math.random() > 0.7 ? '#e01c1c' : '#ffffff';
    }
    update() {
      this.x += this.speedX;
      this.y += this.speedY;
      if (this.x < 0 || this.x > W || this.y < 0 || this.y > H) this.reset();
    }
    draw() {
      ctx.save();
      ctx.globalAlpha = this.opacity;
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  for (let i = 0; i < PARTICLE_COUNT; i++) particles.push(new Particle());

  function connectParticles() {
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 120) {
          ctx.save();
          ctx.globalAlpha = (1 - dist / 120) * 0.15;
          ctx.strokeStyle = '#e01c1c';
          ctx.lineWidth = 0.5;
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.stroke();
          ctx.restore();
        }
      }
    }
  }

  function animate() {
    ctx.clearRect(0, 0, W, H);
    particles.forEach(p => { p.update(); p.draw(); });
    connectParticles();
    requestAnimationFrame(animate);
  }
  animate();

  window.addEventListener('resize', () => {
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W;
    canvas.height = H;
  });
}

// ============================
// Custom Cursor
// ============================
function initCursor() {
  const dot = document.getElementById('cursorDot');
  const ring = document.getElementById('cursorRing');
  if (!dot || !ring) return;

  let mouseX = 0, mouseY = 0;
  let ringX = 0, ringY = 0;

  document.addEventListener('mousemove', e => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    dot.style.left = mouseX + 'px';
    dot.style.top = mouseY + 'px';
  });

  function animateRing() {
    ringX += (mouseX - ringX) * 0.12;
    ringY += (mouseY - ringY) * 0.12;
    ring.style.left = ringX + 'px';
    ring.style.top = ringY + 'px';
    requestAnimationFrame(animateRing);
  }
  animateRing();

  document.querySelectorAll('a, button, .course-card, .feature-card').forEach(el => {
    el.addEventListener('mouseenter', () => {
      dot.style.transform = 'translate(-50%,-50%) scale(0)';
      ring.style.width = '50px';
      ring.style.height = '50px';
      ring.style.borderColor = '#e01c1c';
    });
    el.addEventListener('mouseleave', () => {
      dot.style.transform = 'translate(-50%,-50%) scale(1)';
      ring.style.width = '36px';
      ring.style.height = '36px';
      ring.style.borderColor = 'rgba(224,28,28,0.5)';
    });
  });
}

// ============================
// Navbar
// ============================
function initNavbar() {
  const navbar = document.getElementById('navbar');
  if (!navbar) return;
  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 40);
  });
}

// ============================
// Hamburger
// ============================
function initHamburger() {
  const btn = document.getElementById('hamburger');
  const menu = document.getElementById('mobileMenu');
  if (!btn || !menu) return;
  btn.addEventListener('click', () => {
    btn.classList.toggle('active');
    menu.classList.toggle('open');
  });
  // Close on outside click
  document.addEventListener('click', e => {
    if (!btn.contains(e.target) && !menu.contains(e.target)) {
      btn.classList.remove('active');
      menu.classList.remove('open');
    }
  });
}

// ============================
// Counters
// ============================
function initCounters() {
  const counters = document.querySelectorAll('.counter, .card-num');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateCounter(entry.target);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.5 });
  counters.forEach(c => observer.observe(c));
}

function animateCounter(el) {
  const target = parseInt(el.dataset.target) || 0;
  if (!target) return;
  const duration = 2000;
  const startTime = performance.now();

  function update(now) {
    const elapsed = now - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.floor(eased * target).toLocaleString('bn-BD');
    if (progress < 1) requestAnimationFrame(update);
    else el.textContent = target.toLocaleString('bn-BD');
  }
  requestAnimationFrame(update);
}

// ============================
// Course Cards Rendering
// ============================
let activeFilter = 'all';

function initCourses() {
  renderCourses(courses);
}

function renderCourses(list) {
  const grid = document.getElementById('coursesGrid');
  if (!grid) return;

  grid.innerHTML = '';
  list.forEach((course, idx) => {
    const card = createCourseCard(course, idx);
    grid.appendChild(card);
  });
  initScrollAnimations();
}

function createCourseCard(course, idx) {
  const div = document.createElement('div');
  div.className = 'course-card fade-up-section';
  div.style.transitionDelay = `${idx * 60}ms`;
  div.setAttribute('data-category', course.category);

  const badgeHTML = course.badge
    ? `<div class="course-badge badge-${course.badge}">${course.badgeText || course.badge}</div>`
    : '';

  const thumbnailContent = course.thumbnail
    ? `<img src="${course.thumbnail}" alt="${course.title}" loading="lazy" onerror="this.parentElement.innerHTML='<div class=\\'course-thumbnail-fallback\\'><i class=\\'${course.icon}\\'></i></div>'">`
    : `<div class="course-thumbnail-fallback"><i class="${course.icon}"></i></div>`;

  const priceHTML = course.price === 0
    ? `<span class="course-price free"><i class="fas fa-gift"></i> বিনামূল্যে</span>`
    : `<span class="course-price">
        ${course.originalPrice ? `<span class="original-price">৳${course.originalPrice.toLocaleString()}</span>` : ''}
        ৳${course.price.toLocaleString()}
       </span>`;

  const stars = '★'.repeat(Math.round(course.rating)) + '☆'.repeat(5 - Math.round(course.rating));

  div.innerHTML = `
    <div class="course-thumbnail">
      ${thumbnailContent}
      ${badgeHTML}
      <div class="course-play-btn"><i class="fas fa-play"></i></div>
    </div>
    <div class="course-body">
      <div class="course-category">${categoryMap[course.category] || course.category}</div>
      <h3 class="course-title">${course.title}</h3>
      <p class="course-instructor">পরিচালক: ${course.instructor}</p>
      <div class="course-meta">
        <span class="course-rating">${stars} ${course.rating.toFixed(1)}</span>
        <span class="course-students"><i class="fas fa-users"></i> ${course.students.toLocaleString('bn-BD')}+</span>
        <span class="course-duration"><i class="fas fa-clock"></i> ${course.duration}</span>
      </div>
      <div class="course-footer">
        ${priceHTML}
        <a href="${course.url}" ${course.url.startsWith('http') ? 'target="_blank"' : ''} class="course-enroll-btn" onclick="event.stopPropagation()">
          ${course.price === 0 ? 'ফ্রি এনরোল' : 'এনরোল করুন'}
        </a>
      </div>
    </div>
  `;

  div.addEventListener('click', () => {
    if (course.url.startsWith('http')) {
      window.open(course.url, '_blank');
    } else {
      window.location.href = course.url;
    }
  });

  return div;
}

// ============================
// Filter Tabs
// ============================
function initFilters() {
  const tabs = document.querySelectorAll('.filter-btn');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      activeFilter = tab.dataset.filter;

      const filtered = activeFilter === 'all'
        ? courses
        : courses.filter(c => c.tags.includes(activeFilter));

      const grid = document.getElementById('coursesGrid');
      if (grid) {
        grid.style.opacity = '0';
        grid.style.transform = 'translateY(10px)';
        setTimeout(() => {
          renderCourses(filtered);
          grid.style.transition = 'opacity 0.4s, transform 0.4s';
          grid.style.opacity = '1';
          grid.style.transform = 'translateY(0)';
        }, 200);
      }
    });
  });
}

// ============================
// Testimonial Slider
// ============================
function initTestimonialSlider() {
  const track = document.getElementById('testimonialsTrack');
  const prevBtn = document.getElementById('testimonialPrev');
  const nextBtn = document.getElementById('testimonialNext');
  const dotsContainer = document.getElementById('sliderDots');
  if (!track) return;

  const cards = track.querySelectorAll('.testimonial-card');
  let current = 0;
  let autoSlide;
  const isMobile = () => window.innerWidth <= 768;
  const isTablet = () => window.innerWidth <= 1024;

  function getVisibleCount() {
    if (isMobile()) return 1;
    if (isTablet()) return 2;
    return 4;
  }

  function getMaxIndex() {
    return Math.max(0, cards.length - getVisibleCount());
  }

  function buildDots() {
    if (!dotsContainer) return;
    dotsContainer.innerHTML = '';
    const count = getMaxIndex() + 1;
    for (let i = 0; i < count; i++) {
      const dot = document.createElement('button');
      dot.className = 'slider-dot' + (i === current ? ' active' : '');
      dot.addEventListener('click', () => goTo(i));
      dotsContainer.appendChild(dot);
    }
  }

  function goTo(idx) {
    current = Math.max(0, Math.min(idx, getMaxIndex()));
    const cardWidth = track.children[0]?.offsetWidth + 24 || 0;
    track.style.transform = `translateX(-${current * cardWidth}px)`;
    track.style.transition = 'transform 0.5s cubic-bezier(0.4,0,0.2,1)';
    buildDots();
  }

  if (prevBtn) prevBtn.addEventListener('click', () => { clearInterval(autoSlide); goTo(current - 1); startAuto(); });
  if (nextBtn) nextBtn.addEventListener('click', () => { clearInterval(autoSlide); goTo(current + 1); startAuto(); });

  function startAuto() {
    autoSlide = setInterval(() => {
      if (current >= getMaxIndex()) goTo(0);
      else goTo(current + 1);
    }, 4000);
  }

  // Make track scrollable on mobile
  track.style.display = 'flex';
  track.style.overflow = 'visible';

  buildDots();
  startAuto();
  window.addEventListener('resize', () => { buildDots(); goTo(0); });
}

// ============================
// Scroll Animations
// ============================
function initScrollAnimations() {
  const elements = document.querySelectorAll('.fade-up-section, .feature-card, .step-card, .testimonial-card');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
  elements.forEach(el => observer.observe(el));
}

// ============================
// Back to Top
// ============================
function initBackToTop() {
  const btn = document.getElementById('backToTop');
  if (!btn) return;
  window.addEventListener('scroll', () => {
    btn.classList.toggle('visible', window.scrollY > 400);
  });
  btn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

// ============================
// Search
// ============================
function initSearch() {
  const input = document.getElementById('searchInput');
  if (!input) return;
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' && input.value.trim()) {
      window.open(`https://edu.freelancerarchitectsbd.com/s/store/courses?query=${encodeURIComponent(input.value.trim())}`, '_blank');
    }
  });
}

// ============================
// Search Dropdown
// ============================
function initSearchDropdown() {
  const input = document.getElementById('searchInput');
  const dropdown = document.getElementById('searchDropdown');
  if (!input || !dropdown) return;

  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    if (!q) { dropdown.classList.remove('show'); return; }

    const results = courses.filter(c => c.title.toLowerCase().includes(q));
    if (!results.length) { dropdown.classList.remove('show'); return; }

    dropdown.innerHTML = results.slice(0, 5).map(c => `
      <div class="search-result-item" onclick="${c.url.startsWith('http') ? `window.open('${c.url}', '_blank')` : `window.location.href='${c.url}'`}">
        <i class="${c.icon}"></i>
        <span>${c.title}</span>
      </div>
    `).join('');
    dropdown.classList.add('show');
  });

  document.addEventListener('click', e => {
    if (!input.contains(e.target) && !dropdown.contains(e.target)) {
      dropdown.classList.remove('show');
    }
  });
}

// ============================
// Hero Animations
// ============================
function initHeroAnimations() {
  // Scroll-based parallax for hero
  window.addEventListener('scroll', () => {
    const scrolled = window.scrollY;
    const hero = document.querySelector('.hero-content');
    if (hero && scrolled < window.innerHeight) {
      hero.style.transform = `translateY(${scrolled * 0.2}px)`;
      hero.style.opacity = `${1 - scrolled / (window.innerHeight * 0.8)}`;
    }
  });

  // Scroll indicator hide on scroll
  const scrollIndicator = document.getElementById('scrollIndicator');
  window.addEventListener('scroll', () => {
    if (scrollIndicator) {
      scrollIndicator.style.opacity = window.scrollY > 100 ? '0' : '1';
    }
  });

  // Tilt effect on floating cards
  const cards = document.querySelectorAll('.floating-card');
  cards.forEach(card => {
    card.addEventListener('mousemove', e => {
      const rect = card.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = (e.clientX - cx) / rect.width;
      const dy = (e.clientY - cy) / rect.height;
      card.style.transform = `
        rotateY(${dx * 12}deg)
        rotateX(${-dy * 12}deg)
        translateY(-10px)
        scale(1.05)
      `;
    });
    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
    });
  });

  // Logo hover sparkle effect
  const logo = document.querySelector('.logo-img');
  if (logo) {
    logo.addEventListener('click', () => {
      createSparkle(logo);
    });
  }
}

function createSparkle(el) {
  const rect = el.getBoundingClientRect();
  for (let i = 0; i < 8; i++) {
    const spark = document.createElement('div');
    spark.style.cssText = `
      position: fixed;
      width: 8px; height: 8px;
      background: #e01c1c;
      border-radius: 50%;
      pointer-events: none;
      z-index: 9999;
      left: ${rect.left + rect.width/2}px;
      top: ${rect.top + rect.height/2}px;
    `;
    document.body.appendChild(spark);
    const angle = (i / 8) * Math.PI * 2;
    const distance = 40 + Math.random() * 30;
    const tx = Math.cos(angle) * distance;
    const ty = Math.sin(angle) * distance;
    spark.animate([
      { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
      { transform: `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px)) scale(0)`, opacity: 0 }
    ], { duration: 600, easing: 'ease-out' }).onfinish = () => spark.remove();
  }
}

// ============================
// Page Load Progress Bar
// ============================
(function() {
  const bar = document.createElement('div');
  bar.style.cssText = `
    position: fixed; top: 0; left: 0;
    height: 3px;
    background: linear-gradient(90deg, #e01c1c, #ff6b35);
    z-index: 9999;
    transition: width 0.3s ease;
    width: 0%;
  `;
  document.body.prepend(bar);

  let width = 0;
  const timer = setInterval(() => {
    width += Math.random() * 15;
    if (width >= 90) clearInterval(timer);
    bar.style.width = Math.min(width, 90) + '%';
  }, 100);

  window.addEventListener('load', () => {
    clearInterval(timer);
    bar.style.width = '100%';
    setTimeout(() => {
      bar.style.opacity = '0';
      setTimeout(() => bar.remove(), 400);
    }, 300);
  });
})();

// ============================
// Smooth Reveal on Load
// ============================
window.addEventListener('load', () => {
  document.body.style.opacity = '0';
  document.body.style.transition = 'opacity 0.4s ease';
  setTimeout(() => {
    document.body.style.opacity = '1';
  }, 50);

  // Initialize scroll animations after DOM fully ready
  setTimeout(initScrollAnimations, 300);
});

// ============================
// Keyboard Shortcuts
// ============================
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    document.getElementById('loginModal')?.classList.remove('active');
    document.getElementById('searchDropdown')?.classList.remove('show');
  }
  if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
    e.preventDefault();
    document.getElementById('searchInput')?.focus();
  }
});

// ============================
// Performance: Lazy Load Images
// ============================
if ('IntersectionObserver' in window) {
  const lazyImages = document.querySelectorAll('img[loading="lazy"]');
  const imgObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const img = entry.target;
        if (img.dataset.src) {
          img.src = img.dataset.src;
          imgObserver.unobserve(img);
        }
      }
    });
  });
  lazyImages.forEach(img => imgObserver.observe(img));
}

console.log('%cFAB Academy 🏛️', 'color:#e01c1c;font-size:24px;font-weight:900;');
console.log('%cFreelancer Architects of Bangladesh', 'color:#9ca3af;font-size:12px');
console.log('%cDesigned with ❤️ for Architects of Bangladesh', 'color:#6b7280;font-size:11px');
