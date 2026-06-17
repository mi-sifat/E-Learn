/* =============================================
   FAB Academy — Shared Pages JavaScript
   Navbar, Footer, Particles, Back-to-Top, WhatsApp
   ============================================= */
'use strict';

const FAB_LOGO = 'assets/Fab Logo.png';
const FAB_BASE = 'https://edu.freelancerarchitectsbd.com';
const HIDE_HEADER_FOOTER = true;

/* ============ NAVBAR HTML ============ */
function highlightActiveLink(activePage) {
  const path = window.location.pathname;
  const page = path.split('/').pop() || 'index.html';

  const allLinks = document.querySelectorAll('#navLinks a, #mobileMenu a');
  allLinks.forEach(link => {
    const href = link.getAttribute('href');
    const text = link.textContent.trim();
    
    // Highlight by explicit activePage parameter or by matching the filename
    const isMatch = (activePage && (text.includes(activePage) || href === activePage)) ||
                    (page !== 'index.html' && href && href.includes(page));
                    
    if (isMatch) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });
}

async function renderNavbar(activePage) {
  if (typeof HIDE_HEADER_FOOTER !== 'undefined' && HIDE_HEADER_FOOTER) {
    return;
  }
  if (document.getElementById('navbar')) {
    highlightActiveLink(activePage);
    return;
  }

  // START_NAVBAR_RENDER
  let html = '';
  try {
    const response = await fetch('header.html');
    if (response.ok) {
      html = await response.text();
    }
  } catch (e) {
    console.warn("Dynamic header fetch failed, using fallback:", e);
  }

  if (!html) {
    const links = [
      { href: FAB_BASE + '/play.google.com/store/apps/details?id=com.almasum.learners', icon: 'fa-mobile-alt', label: 'App', ext: true, raw: 'https://play.google.com/store/apps/details?id=com.almasum.learners' },
      { href: 'certificate.html', icon: 'fa-certificate', label: 'সার্টিফিকেট' },
      { href: 'memberships.html', icon: 'fa-crown', label: 'মেম্বারশিপ' },
      { href: 'courses.html', icon: 'fa-graduation-cap', label: 'সকল কোর্স' },
    ];
    const navLinksHTML = links.map(l => `
      <li><a href="${l.raw || l.href}" class="nav-link${activePage===l.label?' active':''}" ${l.ext?'target="_blank"':''}>
        <i class="fas ${l.icon}"></i> ${l.label}
      </a></li>`).join('');

    html = `
    <nav class="navbar" id="navbar">
      <div class="nav-container">
        <a href="index.html" class="nav-logo">
          <img src="${FAB_LOGO}" alt="FAB Logo" class="logo-img" />
          <div class="logo-text">
            <span class="logo-title">FAB Academy</span>
            <span class="logo-subtitle">Freelancer Architects of Bangladesh</span>
          </div>
        </a>
        <div class="nav-search" id="navSearch">
          <i class="fas fa-search search-icon"></i>
          <input type="text" placeholder="কোর্স খুঁজুন..." id="searchInput" onkeydown="if(event.key==='Enter'&&this.value.trim())window.open('${FAB_BASE}/s/store/courses?query='+encodeURIComponent(this.value.trim()),'_blank')" />
        </div>
        <ul class="nav-links" id="navLinks">
          ${navLinksHTML}
          <li><a href="javascript:void(0)" class="nav-btn btn-login" onclick="document.getElementById('loginModal').classList.add('active')">লগইন করুন</a></li>
        </ul>
        <button class="hamburger" id="hamburger" aria-label="Menu">
          <span></span><span></span><span></span>
        </button>
      </div>
    </nav>
    <div class="mobile-menu" id="mobileMenu">
      <div class="mobile-menu-inner">
        <a href="https://play.google.com/store/apps/details?id=com.almasum.learners" target="_blank"><i class="fas fa-mobile-alt"></i> App</a>
        <a href="certificate.html"><i class="fas fa-certificate"></i> সার্টিফিকেট</a>
        <a href="memberships.html"><i class="fas fa-crown"></i> মেম্বারশিপ</a>
        <a href="courses.html"><i class="fas fa-graduation-cap"></i> সকল কোর্স</a>
        <a href="javascript:void(0)" onclick="document.getElementById('loginModal').classList.add('active')"><i class="fas fa-sign-in-alt"></i> লগইন করুন</a>
        <a href="index.html"><i class="fas fa-home"></i> হোমপেজ</a>
      </div>
    </div>`;
  }

  if (html.includes('Fab Logo.png') && FAB_LOGO !== 'Fab Logo.png') {
    html = html.replaceAll('Fab Logo.png', FAB_LOGO);
  }

  document.body.insertAdjacentHTML('afterbegin', html);
  highlightActiveLink(activePage);

  if (typeof initSearch === 'function') {
    initSearch();
  }
  if (typeof initSearchDropdown === 'function') {
    initSearchDropdown();
  }
  // END_NAVBAR_RENDER
}

/* ============ FOOTER HTML ============ */
async function renderFooter() {
  if (typeof HIDE_HEADER_FOOTER !== 'undefined' && HIDE_HEADER_FOOTER) {
    return;
  }
  if (document.querySelector('.footer')) {
    return;
  }

  // START_FOOTER_RENDER
  let html = '';
  try {
    const response = await fetch('footer.html');
    if (response.ok) {
      html = await response.text();
    }
  } catch (e) {
    console.warn("Dynamic footer fetch failed, using fallback:", e);
  }

  if (!html) {
    html = `
    <footer class="footer">
      <div class="footer-top">
        <div class="footer-brand">
          <div class="footer-logo">
            <img src="${FAB_LOGO}" alt="FAB Logo" />
            <div><strong>FAB Academy</strong><span>Freelancer Architects of Bangladesh</span></div>
          </div>
          <p class="footer-tagline">কাজ শিখা থেকে শুরু করে সফল ফ্রিল্যান্সার — FAB Academy আপনার পথপ্রদর্শক।</p>
          <div class="footer-socials">
            <a href="https://www.facebook.com/freelancerarchtsbd/" target="_blank" class="social-btn"><i class="fab fa-facebook-f"></i></a>
            <a href="https://www.youtube.com/@fab_academy/videos" target="_blank" class="social-btn"><i class="fab fa-youtube"></i></a>
            <a href="https://www.linkedin.com/company/freelancer-architects-of-bangladesh/" target="_blank" class="social-btn"><i class="fab fa-linkedin-in"></i></a>
            <a href="https://t.me/+yGIZ0se1q_o4Y2M1" target="_blank" class="social-btn"><i class="fab fa-telegram-plane"></i></a>
            <a href="https://play.google.com/store/apps/details?id=com.almasum.learners" target="_blank" class="social-btn"><i class="fab fa-google-play"></i></a>
          </div>
        </div>
        <div class="footer-links-group">
          <h4>কোর্সসমূহ</h4>
          <ul>
            <li><a href="course-revit.html">Mastering Revit BIM</a></li>
            <li><a href="course-autocad.html">AutoCAD 2D & 3D</a></li>
            <li><a href="course-sketchup.html">SketchUp 3D</a></li>
            <li><a href="course-3dsmax.html">3ds Max & V-Ray</a></li>
            <li><a href="course-d5render.html">D5 Render</a></li>
          </ul>
        </div>
        <div class="footer-links-group">
          <h4>সহায়তা</h4>
          <ul>
            <li><a href="about.html">আমাদের সম্পর্কে</a></li>
            <li><a href="faq.html">প্রশ্নোত্তর (FAQ)</a></li>
            <li><a href="contact.html">যোগাযোগ করুন</a></li>
            <li><a href="certificate.html">সার্টিফিকেট যাচাই</a></li>
            <li><a href="memberships.html">মেম্বারশিপ প্ল্যান</a></li>
          </ul>
        </div>
        <div class="footer-links-group">
          <h4>নীতিমালা</h4>
          <ul>
            <li><a href="terms.html">ব্যবহারের শর্তাবলী</a></li>
            <li><a href="privacy.html">গোপনীয়তা নীতি</a></li>
            <li><a href="refund.html">রিফান্ড নীতি</a></li>
          </ul>
          <h4 style="margin-top:1.5rem">যোগাযোগ</h4>
          <ul>
            <li><i class="fas fa-phone" style="color:var(--primary);margin-right:8px"></i>01647-843945</li>
            <li><i class="fas fa-phone" style="color:var(--primary);margin-right:8px"></i>01753-414081</li>
            <li style="font-size:0.78rem"><i class="fas fa-envelope" style="color:var(--primary);margin-right:8px"></i>edu@freelancerarchitectsbd.com</li>
          </ul>
        </div>
      </div>
      <div class="footer-bottom">
        <p>© 2024 Freelancer Architects of Bangladesh (FAB Academy). All Rights Reserved.</p>
        <p>Designed with <i class="fas fa-heart" style="color:#e74c3c"></i> for Architects of Bangladesh</p>
      </div>
    </footer>
    <a href="https://wa.me/8801647843945" target="_blank" class="whatsapp-float" aria-label="WhatsApp">
      <i class="fab fa-whatsapp"></i><span class="wa-tooltip">WhatsApp সাপোর্ট</span>
    </a>
    <button class="back-to-top" id="backToTop"><i class="fas fa-chevron-up"></i></button>`;
  }

  if (html.includes('Fab Logo.png') && FAB_LOGO !== 'Fab Logo.png') {
    html = html.replaceAll('Fab Logo.png', FAB_LOGO);
  }

  document.body.insertAdjacentHTML('beforeend', html);
  // END_FOOTER_RENDER
}

/* ============ PARTICLES ============ */
function initParticles() {
  const canvas = document.getElementById('particleCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let W = window.innerWidth, H = window.innerHeight;
  canvas.width = W; canvas.height = H;
  const COUNT = Math.min(50, Math.floor(W / 24));
  const particles = [];
  class P {
    constructor() { this.reset(); }
    reset() {
      this.x = Math.random() * W; this.y = Math.random() * H;
      this.size = Math.random() * 1.8 + 0.4;
      this.sx = (Math.random() - 0.5) * 0.35; this.sy = (Math.random() - 0.5) * 0.35;
      this.o = Math.random() * 0.4 + 0.1;
      this.c = Math.random() > 0.7 ? '#e01c1c' : '#ffffff';
    }
    update() { this.x += this.sx; this.y += this.sy; if (this.x < 0 || this.x > W || this.y < 0 || this.y > H) this.reset(); }
    draw() { ctx.save(); ctx.globalAlpha = this.o; ctx.fillStyle = this.c; ctx.beginPath(); ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
  }
  for (let i = 0; i < COUNT; i++) particles.push(new P());
  function connect() {
    for (let i = 0; i < particles.length; i++) for (let j = i + 1; j < particles.length; j++) {
      const dx = particles[i].x - particles[j].x, dy = particles[i].y - particles[j].y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < 110) { ctx.save(); ctx.globalAlpha = (1 - d/110) * 0.12; ctx.strokeStyle = '#e01c1c'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(particles[i].x, particles[i].y); ctx.lineTo(particles[j].x, particles[j].y); ctx.stroke(); ctx.restore(); }
    }
  }
  function animate() { ctx.clearRect(0, 0, W, H); particles.forEach(p => { p.update(); p.draw(); }); connect(); requestAnimationFrame(animate); }
  animate();
  window.addEventListener('resize', () => { W = window.innerWidth; H = window.innerHeight; canvas.width = W; canvas.height = H; });
}

/* ============ SHARED INIT ============ */
async function initSharedPage(activePage) {
  await renderNavbar(activePage);
  await renderFooter();

  // Navbar scroll
  window.addEventListener('scroll', () => {
    document.getElementById('navbar')?.classList.toggle('scrolled', window.scrollY > 40);
  });

  // Hamburger
  const ham = document.getElementById('hamburger');
  const mob = document.getElementById('mobileMenu');
  ham?.addEventListener('click', () => { ham.classList.toggle('active'); mob?.classList.toggle('open'); });
  document.addEventListener('click', e => { if (!ham?.contains(e.target) && !mob?.contains(e.target)) { ham?.classList.remove('active'); mob?.classList.remove('open'); } });

  // Back to top
  const btt = document.getElementById('backToTop');
  window.addEventListener('scroll', () => btt?.classList.toggle('visible', window.scrollY > 400));
  btt?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  // Scroll reveal
  const observer = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible'); observer.unobserve(e.target); } });
  }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
  document.querySelectorAll('.fade-up-section, .info-card, .pricing-card, .contact-info-card, .accordion-item, .verify-step').forEach(el => observer.observe(el));

  // Page load progress bar
  const bar = document.createElement('div');
  bar.style.cssText = 'position:fixed;top:0;left:0;height:3px;background:linear-gradient(90deg,#e01c1c,#ff6b35);z-index:9999;transition:width 0.3s;width:0%';
  document.body.prepend(bar);
  let w = 0; const t = setInterval(() => { w += Math.random()*15; if(w>=90)clearInterval(t); bar.style.width=Math.min(w,90)+'%'; }, 100);
  window.addEventListener('load', () => { clearInterval(t); bar.style.width='100%'; setTimeout(()=>{ bar.style.opacity='0'; setTimeout(()=>bar.remove(),400); },300); });

  initParticles();
}

/* ============ ACCORDION ============ */
function initAccordion() {
  document.querySelectorAll('.accordion-header').forEach(h => {
    h.addEventListener('click', () => {
      const item = h.closest('.accordion-item');
      const isOpen = item.classList.contains('open');
      document.querySelectorAll('.accordion-item.open').forEach(i => i.classList.remove('open'));
      if (!isOpen) item.classList.add('open');
    });
  });
}

/* ============ TABS ============ */
function initTabs() {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const group = btn.closest('[data-tabs]') || btn.parentElement.parentElement;
      group.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const target = btn.dataset.tab;
      group.querySelectorAll('.tab-content').forEach(c => c.classList.toggle('active', c.dataset.tabContent === target));
    });
  });
}

/* ============ FILTER PILLS ============ */
function initFilterPills(selector, itemSelector, dataAttr) {
  document.querySelectorAll(selector).forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll(selector).forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const filter = btn.dataset.filter;
      document.querySelectorAll(itemSelector).forEach(item => {
        const match = filter === 'all' || item.dataset[dataAttr] === filter || item.dataset[dataAttr]?.includes(filter);
        item.style.display = match ? '' : 'none';
      });
    });
  });
}

/* ============ COUNTER ANIMATION ============ */
function initCounters() {
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        animateCounter(e.target);
        obs.unobserve(e.target);
      }
    });
  }, { threshold: 0.5 });
  document.querySelectorAll('.counter').forEach(el => obs.observe(el));
}
function animateCounter(el) {
  const target = parseInt(el.dataset.target) || 0;
  if (!target) return;
  const dur = 2000; const start = performance.now();
  function update(now) {
    const p = Math.min((now - start) / dur, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.floor(eased * target).toLocaleString('bn-BD');
    if (p < 1) requestAnimationFrame(update);
    else el.textContent = target.toLocaleString('bn-BD');
  }
  requestAnimationFrame(update);
}

/* ============ POLICY SIDEBAR HIGHLIGHT ============ */
function initPolicySidebar() {
  const sections = document.querySelectorAll('.policy-content h2[id]');
  const links = document.querySelectorAll('.policy-nav a');
  if (!sections.length) return;
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        links.forEach(l => l.classList.toggle('active', l.getAttribute('href') === '#' + e.target.id));
      }
    });
  }, { rootMargin: '-20% 0px -70% 0px' });
  sections.forEach(s => obs.observe(s));
  links.forEach(l => l.addEventListener('click', e => {
    e.preventDefault();
    const id = l.getAttribute('href').slice(1);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));
}
