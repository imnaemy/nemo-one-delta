(() => {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const idNumber = new Intl.NumberFormat('id-ID');

  /* ========================================================================
     1. THEME TOGGLE (Light / Dark)
     ======================================================================== */
  const rootEl = document.documentElement;
  const savedTheme = localStorage.getItem('nemo-theme');
  if (savedTheme === 'dark' || savedTheme === 'light') {
    rootEl.setAttribute('data-theme', savedTheme);
  }

  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = rootEl.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      rootEl.setAttribute('data-theme', next);
      localStorage.setItem('nemo-theme', next);
    });
  });

  /* ========================================================================
     2. ANNOUNCEMENT BAR & SCROLL-AWARE FLOATING NAV
     ======================================================================== */
  const announcementBar = document.getElementById('announcement-bar');
  const closeAnnouncementBtn = document.getElementById('close-announcement');
  if (closeAnnouncementBtn && announcementBar) {
    closeAnnouncementBtn.addEventListener('click', () => {
      announcementBar.hidden = true;
    });
  }

  const floatingNav = document.getElementById('floating-nav');
  const floatingHelpdesk = document.getElementById('floating-helpdesk');
  const scrollProgress = document.getElementById('scroll-progress');
  const heroBgImg = document.querySelector('.hero-sky-bg');
  const parallaxEls = document.querySelectorAll('[data-parallax]');
  const parallaxImgs = document.querySelectorAll('[data-parallax-img]');
  const navSectionLinks = document.querySelectorAll('.nav-links a[href^="#"]');
  const trackedSections = Array.from(navSectionLinks)
    .map((a) => document.querySelector(a.getAttribute('href')))
    .filter(Boolean);
  let scrollTicking = false;

  const updateScrollEffects = () => {
    const y = window.scrollY;
    const vh = window.innerHeight;
    const show = y > 380;
    if (floatingNav) floatingNav.classList.toggle('is-visible', show);
    if (floatingHelpdesk) floatingHelpdesk.classList.toggle('is-visible', show);

    if (scrollProgress) {
      const docHeight = document.documentElement.scrollHeight - vh;
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, (y / docHeight) * 100)) : 0;
      scrollProgress.style.transform = `scaleX(${pct / 100})`;
    }

    // Active Section Scrollspy
    let activeId = '';
    for (const sec of trackedSections) {
      const top = sec.getBoundingClientRect().top;
      if (top <= vh * 0.36) activeId = `#${sec.id}`;
    }
    navSectionLinks.forEach((a) => {
      a.classList.toggle('is-current', a.getAttribute('href') === activeId);
    });

    // Multi-Layer Continuous Parallax (Desktop & Tablet > 740px, GPU `translate` property — zero conflict with `transform`!)
    const enableParallax = !prefersReducedMotion && window.innerWidth > 740;
    if (heroBgImg) {
      heroBgImg.style.translate = enableParallax && y < 1100 ? `0px ${Math.round(y * 0.18)}px` : '0px 0px';
    }

    parallaxEls.forEach((el) => {
      if (!enableParallax) {
        el.style.translate = '';
        return;
      }
      const rect = el.getBoundingClientRect();
      if (rect.bottom < -120 || rect.top > vh + 120) return;
      const speed = parseFloat(el.dataset.parallax || '0');
      const centerDelta = (rect.top + rect.height / 2) - vh / 2;
      const offset = Math.max(-56, Math.min(56, centerDelta * speed));
      el.style.translate = `0px ${offset.toFixed(1)}px`;
    });

    parallaxImgs.forEach((img) => {
      if (!enableParallax) {
        img.style.translate = '';
        return;
      }
      const parent = img.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      if (rect.bottom < -100 || rect.top > vh + 100) return;
      const speed = parseFloat(img.dataset.parallaxImg || '0.14');
      const progress = ((rect.top + rect.height / 2) - vh / 2) / vh;
      const offset = Math.max(-36, Math.min(36, progress * rect.height * speed));
      img.style.translate = `0px ${offset.toFixed(1)}px`;
    });

    scrollTicking = false;
  };

  window.addEventListener(
    'scroll',
    () => {
      if (!scrollTicking) {
        scrollTicking = true;
        requestAnimationFrame(updateScrollEffects);
      }
    },
    { passive: true }
  );
  window.addEventListener('resize', () => requestAnimationFrame(updateScrollEffects), { passive: true });
  updateScrollEffects();

  /* ========================================================================
     2B. STAGGERED SCROLL REVEAL CHOREOGRAPHY (IntersectionObserver)
     ======================================================================== */
  const revealSingles = document.querySelectorAll('[data-reveal]');
  const revealGroups = document.querySelectorAll('[data-reveal-group]');

  if (!prefersReducedMotion && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('has-reveal');

    const singleObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-revealed');
          obs.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    revealSingles.forEach((el) => singleObserver.observe(el));

    const groupObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const items = entry.target.querySelectorAll('[data-reveal-item]');
          items.forEach((item, idx) => {
            item.style.transitionDelay = `${idx * 90}ms`;
            item.classList.add('is-revealed');
          });
          obs.unobserve(entry.target);
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -30px 0px' }
    );
    revealGroups.forEach((group) => groupObserver.observe(group));
  }

  const triggerSwapAnim = (el) => {
    if (!el || prefersReducedMotion) return;
    el.classList.remove('is-swapping');
    void el.offsetWidth;
    el.classList.add('is-swapping');
  };

  /* ========================================================================
     2C. SUBTLE 3D MAGNETIC POINTER TILT ON DESKTOP CARDS ([data-tilt])
     ======================================================================== */
  if (!prefersReducedMotion && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.querySelectorAll('[data-tilt]').forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        const rotX = (-y * 5.5).toFixed(2);
        const rotY = (x * 5.5).toFixed(2);
        card.style.transform = `perspective(900px) rotateX(${rotX}deg) rotateY(${rotY}deg) translateY(-4px)`;
      });
      card.addEventListener('mouseleave', () => {
        card.style.transform = '';
      });
    });

    // Cursor-Tracking Radial Sky Spotlight on Feature Bento Cards
    document.querySelectorAll('[data-spotlight]').forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${(e.clientX - rect.left).toFixed(1)}px`);
        card.style.setProperty('--my', `${(e.clientY - rect.top).toFixed(1)}px`);
      });
    });
  }

  /* ========================================================================
     2D. FRAMER-STYLE SLIDING ACTIVE PILL FOR TAB GROUPS
     ======================================================================== */
  const positionTabSlider = (group) => {
    const slider = group.querySelector('.tab-slider');
    const active = group.querySelector('.is-active');
    if (!slider || !active || window.innerWidth <= 740) return;
    group.classList.add('has-slider');
    slider.style.width = `${active.offsetWidth}px`;
    slider.style.height = `${active.offsetHeight}px`;
    slider.style.transform = `translate3d(${active.offsetLeft}px, ${active.offsetTop}px, 0)`;
    slider.style.opacity = '1';
  };

  const slidingTabGroups = document.querySelectorAll('[data-sliding-tabs]');
  const refreshAllSliders = () => slidingTabGroups.forEach(positionTabSlider);
  window.addEventListener('load', refreshAllSliders);
  window.addEventListener('resize', refreshAllSliders, { passive: true });
  requestAnimationFrame(refreshAllSliders);

  /* ========================================================================
     3. MOBILE / TABLET DRAWER (<1024px)
     ======================================================================== */
  const drawer = document.getElementById('mobile-drawer');
  const menuToggles = document.querySelectorAll('[data-menu-toggle]');
  const menuClosers = document.querySelectorAll('[data-menu-close]');

  const setDrawerOpen = (open) => {
    if (!drawer) return;
    drawer.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
    menuToggles.forEach((btn) => btn.setAttribute('aria-expanded', String(open)));
  };

  menuToggles.forEach((btn) => btn.addEventListener('click', () => setDrawerOpen(drawer.hidden)));
  menuClosers.forEach((el) => el.addEventListener('click', () => setDrawerOpen(false)));
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer && !drawer.hidden) setDrawerOpen(false);
  });

  /* ========================================================================
     4. ANIMATED QUANTIFIED COUNTERS (IntersectionObserver)
     ======================================================================== */
  const counters = document.querySelectorAll('[data-count-target]');
  const formatCounter = (val, decimals, suffix) => {
    const formatted = decimals > 0
      ? val.toFixed(decimals).replace('.', ',')
      : idNumber.format(Math.round(val));
    return `${formatted}${suffix}`;
  };

  if (counters.length > 0 && !prefersReducedMotion && 'IntersectionObserver' in window) {
    const counterObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          const target = parseFloat(el.dataset.countTarget || '0');
          const decimals = parseInt(el.dataset.countDecimals || '0', 10);
          const suffix = el.dataset.countSuffix || '';
          const duration = 950;
          const start = performance.now();

          const step = (now) => {
            const progress = Math.min((now - start) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            el.textContent = formatCounter(target * eased, decimals, suffix);
            if (progress < 1) requestAnimationFrame(step);
            else el.textContent = formatCounter(target, decimals, suffix);
          };
          requestAnimationFrame(step);
          obs.unobserve(el);
        });
      },
      { threshold: 0.25 }
    );
    counters.forEach((el) => counterObserver.observe(el));
  }

  /* ========================================================================
     5. INTERACTIVE INDONESIA NETWORK MAP
     ======================================================================== */
  const REGION_DATA = {
    jabar: {
      badge: 'HUB NASIONAL · ERLANGGA CENTER',
      title: 'DKI Jakarta & Jawa Barat',
      cities: 'Jakarta · Depok · Bandung · Bogor · Bekasi · Cirebon',
      kampus: 58,
      profesor: 182,
      penulis: 890,
      jurnal: 640,
      lisensi: 52400,
      lisensiShort: '52,4K Lisensi',
      share: 36,
      disciplines: ['Teknik & Informatika', 'Ekonomi & Bisnis', 'Kedokteran', 'Hukum & Sosial'],
    },
    jatim: {
      badge: 'KORIDOR PENDIDIKAN JAWA TENGAH & TIMUR',
      title: 'Jawa Tengah, DIY & Jawa Timur',
      cities: 'Yogyakarta · Semarang · Surabaya · Malang · Surakarta · Jember',
      kampus: 49,
      profesor: 146,
      penulis: 720,
      jurnal: 510,
      lisensi: 41200,
      lisensiShort: '41,2K Lisensi',
      share: 28,
      disciplines: ['Pendidikan & Keguruan', 'Sains & Teknik', 'Kesehatan', 'Vokasi Industri'],
    },
    sumatera: {
      badge: 'KORIDOR SUMATERA',
      title: 'Sumatera (Aceh – Lampung)',
      cities: 'Medan · Banda Aceh · Padang · Pekanbaru · Palembang · Bandar Lampung',
      kampus: 31,
      profesor: 64,
      penulis: 380,
      jurnal: 290,
      lisensi: 22600,
      lisensiShort: '22,6K Lisensi',
      share: 16,
      disciplines: ['Pertanian & Agro', 'Ekonomi Syariah', 'Teknik Sipil', 'Ilmu Pendidikan'],
    },
    kalimantan: {
      badge: 'KORIDOR KALIMANTAN & IKN',
      title: 'Kalimantan & Koridor IKN',
      cities: 'Balikpapan · Samarinda · Banjarmasin · Pontianak · Palangka Raya',
      kampus: 18,
      profesor: 34,
      penulis: 195,
      jurnal: 165,
      lisensi: 12800,
      lisensiShort: '12,8K Lisensi',
      share: 9,
      disciplines: ['Energi & Pertambangan', 'Kehutanan', 'Manajemen', 'Teknologi Informasi'],
    },
    sulawesi: {
      badge: 'KORIDOR SULAWESI',
      title: 'Sulawesi (Utara – Selatan)',
      cities: 'Makassar · Manado · Palu · Kendari · Gorontalo',
      kampus: 16,
      profesor: 32,
      penulis: 160,
      jurnal: 150,
      lisensi: 10900,
      lisensiShort: '10,9K Lisensi',
      share: 7,
      disciplines: ['Kelautan & Perikanan', 'Kedokteran & Farmasi', 'Hukum', 'Akuntansi'],
    },
    timur: {
      badge: 'KORIDOR INDONESIA TIMUR',
      title: 'Bali, Nusa Tenggara, Maluku & Papua',
      cities: 'Denpasar · Mataram · Kupang · Ambon · Jayapura · Sorong',
      kampus: 13,
      profesor: 22,
      penulis: 105,
      jurnal: 95,
      lisensi: 5900,
      lisensiShort: '5,9K Lisensi',
      share: 4,
      disciplines: ['Pariwisata & Hospitalitas', 'Kesehatan Masyarakat', 'Pendidikan', 'Sains Lingkungan'],
    },
  };

  let activeRegion = 'jabar';
  let activeLayer = 'all';

  const regionNodes = document.querySelectorAll('[data-region-node]');
  const regionShapes = document.querySelectorAll('[data-region-shape]');
  const regionTabs = document.querySelectorAll('[data-region-select]');
  const mapLayerBtns = document.querySelectorAll('[data-map-layer]');

  const updateMapInspector = (regionKey) => {
    const data = REGION_DATA[regionKey];
    if (!data) return;
    activeRegion = regionKey;

    regionNodes.forEach((n) => n.classList.toggle('is-active', n.dataset.regionNode === regionKey));
    regionShapes.forEach((s) => s.classList.toggle('is-selected', s.dataset.regionShape === regionKey));
    regionTabs.forEach((t) => {
      const selected = t.dataset.regionSelect === regionKey;
      t.classList.toggle('is-active', selected);
      t.setAttribute('aria-selected', String(selected));
    });

    const setText = (id, value) => {
      const el = document.getElementById(id);
      if (el) el.textContent = value;
    };

    const animateValue = (id, endVal, suffix = '') => {
      const el = document.getElementById(id);
      if (!el) return;
      if (prefersReducedMotion) {
        el.textContent = `${idNumber.format(endVal)}${suffix}`;
        return;
      }
      const startVal = parseInt((el.textContent || '0').replace(/[^\d]/g, ''), 10) || 0;
      const duration = 420;
      const startTime = performance.now();
      const tick = (now) => {
        const p = Math.min((now - startTime) / duration, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        const cur = Math.round(startVal + (endVal - startVal) * eased);
        el.textContent = `${idNumber.format(cur)}${suffix}`;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    setText('region-badge', data.badge);
    setText('region-title', data.title);
    setText('region-cities', data.cities);
    animateValue('rm-kampus', data.kampus);
    animateValue('rm-profesor', data.profesor);
    animateValue('rm-penulis', data.penulis);
    animateValue('rm-jurnal', data.jurnal);
    animateValue('rm-lisensi', data.lisensi, ' Lisensi');
    setText('rm-share-note', `${data.share}% dari total 145.800+ lisensi nasional NEMO`);

    const bar = document.getElementById('rm-share-bar');
    if (bar) bar.style.width = `${Math.max(data.share, 12)}%`;

    const discWrap = document.getElementById('rm-disciplines');
    if (discWrap) {
      discWrap.innerHTML = data.disciplines.map((d) => `<span>${d}</span>`).join('');
    }
    triggerSwapAnim(document.querySelector('.region-detail-card'));
  };

  const updateMapNodeLabels = (layer) => {
    activeLayer = layer;
    mapLayerBtns.forEach((btn) => btn.classList.toggle('is-active', btn.dataset.mapLayer === layer));

    Object.entries(REGION_DATA).forEach(([key, data]) => {
      const labelEl = document.querySelector(`[data-node-metric="${key}"]`);
      if (!labelEl) return;
      if (layer === 'kontributor') {
        labelEl.textContent = `${idNumber.format(data.profesor + data.penulis)} Kontrib.`;
      } else if (layer === 'lisensi') {
        labelEl.textContent = data.lisensiShort;
      } else {
        labelEl.textContent = `${data.kampus} Kampus`;
      }
    });
  };

  regionNodes.forEach((node) => {
    node.addEventListener('click', () => updateMapInspector(node.dataset.regionNode));
    node.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        updateMapInspector(node.dataset.regionNode);
      }
    });
  });

  const mapWrap = document.getElementById('map-svg-wrap');
  const mapTooltip = document.getElementById('map-tooltip');

  regionShapes.forEach((shape) => {
    shape.addEventListener('click', () => updateMapInspector(shape.dataset.regionShape));
    if (mapWrap && mapTooltip) {
      shape.addEventListener('mouseenter', () => {
        const d = REGION_DATA[shape.dataset.regionShape];
        if (!d) return;
        mapTooltip.innerHTML = `<strong>${d.title}</strong><span>${d.kampus} Kampus · ${idNumber.format(d.profesor + d.penulis)} Kontributor · ${d.lisensiShort}</span>`;
        mapTooltip.hidden = false;
      });
      shape.addEventListener('mousemove', (e) => {
        const rect = mapWrap.getBoundingClientRect();
        const x = Math.max(96, Math.min(rect.width - 96, e.clientX - rect.left));
        const y = Math.max(46, e.clientY - rect.top);
        mapTooltip.style.left = `${x}px`;
        mapTooltip.style.top = `${y}px`;
      });
      shape.addEventListener('mouseleave', () => {
        mapTooltip.hidden = true;
      });
    }
  });

  regionTabs.forEach((tab) => {
    tab.addEventListener('click', () => updateMapInspector(tab.dataset.regionSelect));
  });

  mapLayerBtns.forEach((btn) => {
    btn.addEventListener('click', () => updateMapNodeLabels(btn.dataset.mapLayer));
  });

  /* ========================================================================
     6. KOTAK IKLAN & PROMO CAROUSEL
     ======================================================================== */
  const adCarousel = document.getElementById('ad-carousel');
  const adSlides = document.querySelectorAll('[data-ad-slide]');
  const adDots = document.querySelectorAll('[data-ad-goto]');
  const adPrev = document.getElementById('ad-prev');
  const adNext = document.getElementById('ad-next');
  const adProgressFill = document.getElementById('ad-progress-fill');
  let adIndex = 0;
  let adTimer = null;

  const restartAdProgress = () => {
    if (!adProgressFill || prefersReducedMotion) return;
    adProgressFill.classList.remove('is-running');
    void adProgressFill.offsetWidth;
    adProgressFill.classList.add('is-running');
  };

  const showAdSlide = (idx) => {
    if (!adSlides.length) return;
    adIndex = (idx + adSlides.length) % adSlides.length;
    adSlides.forEach((slide, i) => {
      const active = i === adIndex;
      slide.hidden = !active;
      slide.classList.toggle('is-active', active);
    });
    adDots.forEach((dot, i) => {
      const active = i === adIndex;
      dot.classList.toggle('is-active', active);
      dot.setAttribute('aria-selected', String(active));
    });
    restartAdProgress();
  };

  const startAdAuto = () => {
    if (prefersReducedMotion || adSlides.length < 2) return;
    clearInterval(adTimer);
    restartAdProgress();
    adTimer = setInterval(() => showAdSlide(adIndex + 1), 6500);
  };

  if (adPrev) adPrev.addEventListener('click', () => { showAdSlide(adIndex - 1); startAdAuto(); });
  if (adNext) adNext.addEventListener('click', () => { showAdSlide(adIndex + 1); startAdAuto(); });
  adDots.forEach((dot) => {
    dot.addEventListener('click', () => {
      showAdSlide(parseInt(dot.dataset.adGoto || '0', 10));
      startAdAuto();
    });
  });

  if (adCarousel) {
    adCarousel.addEventListener('mouseenter', () => clearInterval(adTimer));
    adCarousel.addEventListener('mouseleave', startAdAuto);
    startAdAuto();
  }

  /* ========================================================================
     7. INTERACTIVE 5-ROLE TABS + LIVE UI MOCKUP PREVIEW
     ======================================================================== */
  const ROLE_DATA = {
    mahasiswa: {
      badge: 'PESERTA DIDIK · FOKUS BELAJAR & CAPAIAN',
      title: 'Pengalaman Belajar Terarah, Interaktif & Terukur',
      desc: 'Mahasiswa bergabung ke mata kuliah dengan kunci enrollment instan, menyelesaikan pretest penempatan, membaca pustaka resmi Erlangga, hingga melacak capaian XP dan peringkat kelas.',
      checklist: [
        'Akses materi, slide, video & modul tersusun rapi per pekan pertemuan',
        'Kumpulkan tugas berkas/teks dan kerjakan kuis dengan timer otomatis',
        'Pantau perolehan XP, kenaikan level & lencana prestasi kelas',
        'Baca 3.240+ koleksi Pustaka Digital Erlangga tanpa berpindah aplikasi',
      ],
      url: 'nemo.erlanggainstitute.id/mahasiswa',
      mockup: `
        <div class="mock-header-row">
          <div><small class="mock-eyebrow">Semester Genap 2025/2026</small><h4 class="mock-h4">Dashboard Capaian Mahasiswa</h4></div>
          <span class="mock-xp-badge"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg><span>2.840 XP · Level 5</span></span>
        </div>
        <div class="mock-kpi-row">
          <div class="mock-stat"><span>Mata Kuliah Aktif</span><strong>6 Kelas</strong></div>
          <div class="mock-stat"><span>Progres Modul</span><strong>88%</strong></div>
          <div class="mock-stat"><span>Peringkat Kelas</span><strong>#3</strong></div>
        </div>
        <div class="mock-list">
          <div class="mock-list-item"><div><strong>Jaringan Komputer — Praktikum VLSM</strong><small>Lab Subnetting Interaktif · Nilai 92/100</small></div><span class="mock-status mock-status--done">Lulus</span></div>
          <div class="mock-list-item"><div><strong>Pustaka Erlangga: Arsitektur Sistem Digital</strong><small>Bab 6 dibaca · 14 catatan tersimpan</small></div><span class="mock-status mock-status--active">Lanjut Baca</span></div>
        </div>`,
    },
    dosen: {
      badge: 'TENAGA PENGAJAR · EFISIENSI PENGAJARAN',
      title: 'Susun RPS, Bank Soal & Umpan Balik Tanpa Administrasi Berulang',
      desc: 'Dosen mengelola seluruh mata kuliah, membagikan kunci kelas unik, menyusun soal melalui Question Builder, dan memberikan penilaian terstruktur secara efisien.',
      checklist: [
        'Kelola mata kuliah, RPS, dan modul perkuliahan lintas kelas paralel',
        'Susun soal objektif & esai melalui Question Builder berbasis CPMK',
        'Bagikan kunci enrollment kelas secara aman ke mahasiswa terdaftar',
        'Koreksi otomatis untuk kuis dan berikan catatan feedback langsung pada tugas',
      ],
      url: 'nemo.erlanggainstitute.id/dosen',
      mockup: `
        <div class="mock-header-row">
          <div><small class="mock-eyebrow">Panel Pengajaran · Prodi Informatika</small><h4 class="mock-h4">Manajemen Kelas &amp; Penilaian</h4></div>
          <span class="mock-xp-badge"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/></svg><span>Kunci: JARKOM-26B</span></span>
        </div>
        <div class="mock-kpi-row">
          <div class="mock-stat"><span>Kelas Diampu</span><strong>4 Kelas</strong></div>
          <div class="mock-stat"><span>Submission Masuk</span><strong>148 / 152</strong></div>
          <div class="mock-stat"><span>Rata-rata Kuis</span><strong>84,6</strong></div>
        </div>
        <div class="mock-list">
          <div class="mock-list-item"><div><strong>Question Builder — UTS Basis Data</strong><small>40 butir soal tervalidasi · Penilaian otomatis aktif</small></div><span class="mock-status mock-status--done">Terbit</span></div>
          <div class="mock-list-item"><div><strong>Review Tugas Studi Kasus Pekan 9</strong><small>12 berkas menunggu catatan umpan balik dosen</small></div><span class="mock-status mock-status--active">Nilai Sekarang</span></div>
        </div>`,
    },
    operator: {
      badge: 'TATA KELOLA KAMPUS · KEPATUHAN ADMINISTRASI',
      title: 'Kendali Terpusat Master Data Fakultas, Prodi & Kemitraan',
      desc: 'Operator kampus mengelola struktur fakultas, program studi, tahun ajaran aktif, manajemen akun sivitas, serta pemantauan serapan lisensi institusi.',
      checklist: [
        'Kelola master data fakultas, prodi, dan kalender tahun ajaran aktif',
        'Impor massal akun mahasiswa & dosen dengan pemetaan hak akses otomatis',
        'Pantau utilitas lisensi kursi dan status adopsi paket materi per fakultas',
        'Ekspor laporan aktivitas akademik untuk kebutuhan audit mutu & akreditasi',
      ],
      url: 'nemo.erlanggainstitute.id/operator-kampus',
      mockup: `
        <div class="mock-header-row">
          <div><small class="mock-eyebrow">Universitas Mitra · Tenant Aktif</small><h4 class="mock-h4">Tata Kelola Akademik Kampus</h4></div>
          <span class="mock-xp-badge"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg><span>Sinkron PDDIKTI</span></span>
        </div>
        <div class="mock-kpi-row">
          <div class="mock-stat"><span>Fakultas / Prodi</span><strong>8 / 34</strong></div>
          <div class="mock-stat"><span>Lisensi Terpakai</span><strong>4.620 / 5.000</strong></div>
          <div class="mock-stat"><span>Kelas Aktif</span><strong>312</strong></div>
        </div>
        <div class="mock-list">
          <div class="mock-list-item"><div><strong>Tahun Ajaran Genap 2025/2026</strong><small>100% mata kuliah wajib terhubung ke paket Pustaka</small></div><span class="mock-status mock-status--done">Aktif</span></div>
          <div class="mock-list-item"><div><strong>Laporan Kepatuhan LAM &amp; Audit Mutu</strong><small>Rekap kehadiran, nilai &amp; CPMK siap unduh</small></div><span class="mock-status mock-status--active">Ekspor PDF</span></div>
        </div>`,
    },
    penerbit: {
      badge: 'PENERBIT ERLANGGA · INTEGRITAS KURIKULUM',
      title: 'Distribusi Paket Pembelajaran & Katalog Pustaka Resmi',
      desc: 'Tim editorial Penerbit Erlangga menerbitkan paket perkuliahan terkurasi, mengelola versi & arsip naskah, serta memantau adopsi materi lintas perguruan tinggi.',
      checklist: [
        'Terbitkan paket buku teks, e-modul, dan bank soal terkurasi guru besar',
        'Kelola kontrol versi, revisi edisi, serta pengarsipan materi resmi',
        'Pantau metrik adopsi paket pembelajaran dan royalti penulis secara transparan',
        'Kelola hak akses katalog Pustaka Digital Erlangga untuk 185+ kampus',
      ],
      url: 'nemo.erlanggainstitute.id/penerbit',
      mockup: `
        <div class="mock-header-row">
          <div><small class="mock-eyebrow">Editorial Studio · Penerbit Erlangga</small><h4 class="mock-h4">Distribusi Paket &amp; Pustaka</h4></div>
          <span class="mock-xp-badge"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg><span>3.240+ Judul</span></span>
        </div>
        <div class="mock-kpi-row">
          <div class="mock-stat"><span>Paket Terbit</span><strong>412</strong></div>
          <div class="mock-stat"><span>Kampus Pengadopsi</span><strong>185+</strong></div>
          <div class="mock-stat"><span>Kontributor Aktif</span><strong>2.930+</strong></div>
        </div>
        <div class="mock-list">
          <div class="mock-list-item"><div><strong>Paket Pengantar AI &amp; Sains Data Edisi 2026</strong><small>v2.4 · Diadopsi oleh 46 prodi Informatika</small></div><span class="mock-status mock-status--done">Published</span></div>
          <div class="mock-list-item"><div><strong>Kurasi Naskah Dewan Guru Besar Q4</strong><small>18 modul baru dalam tahap uji kelayakan</small></div><span class="mock-status mock-status--active">Review</span></div>
        </div>`,
    },
    superadmin: {
      badge: 'PUSAT SISTEM · TATA KELOLA MULTI-TENANT',
      title: 'Provisioning Tenant Kampus, Alokasi Lisensi & Audit Global',
      desc: 'Superadmin mengorkestrasi provisioning kampus baru, alokasi kuota lisensi nasional, keamanan multi-tenant, serta telemetri performa lintas institusi.',
      checklist: [
        'Provisioning lingkungan tenant perguruan tinggi baru dalam hitungan menit',
        'Kelola akun operator kampus serta kebijakan keamanan dan SLA sistem',
        'Kontrol alokasi kursi lisensi global & masa berlaku kontrak kemitraan',
        'Audit log lintas kampus dengan visibilitas penuh dan kepatuhan privasi',
      ],
      url: 'nemo.erlanggainstitute.id/superadmin',
      mockup: `
        <div class="mock-header-row">
          <div><small class="mock-eyebrow">Pusat Kendali Nasional · Multi-Tenant</small><h4 class="mock-h4">Provisioning &amp; Lisensi Global</h4></div>
          <span class="mock-xp-badge"><span class="live-dot-green" aria-hidden="true"></span><span>Uptime 99,96%</span></span>
        </div>
        <div class="mock-kpi-row">
          <div class="mock-stat"><span>Tenant Aktif</span><strong>185 Kampus</strong></div>
          <div class="mock-stat"><span>Lisensi Global</span><strong>145.800+</strong></div>
          <div class="mock-stat"><span>Provinsi</span><strong>34</strong></div>
        </div>
        <div class="mock-list">
          <div class="mock-list-item"><div><strong>Onboarding Tenant — Universitas Nusantara</strong><small>Alokasi 3.500 kursi · SSO &amp; domain siap</small></div><span class="mock-status mock-status--done">Provisioned</span></div>
          <div class="mock-list-item"><div><strong>Audit Keamanan &amp; Enkripsi Lintas Tenant</strong><small>Zero anomali pada pemindaian 24 jam terakhir</small></div><span class="mock-status mock-status--active">Terverifikasi</span></div>
        </div>`,
    },
  };

  const roleTabBtns = document.querySelectorAll('[data-role-tab]');
  roleTabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.roleTab;
      const role = ROLE_DATA[key];
      if (!role) return;

      roleTabBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });

      document.getElementById('role-badge').textContent = role.badge;
      document.getElementById('role-title').textContent = role.title;
      document.getElementById('role-desc').textContent = role.desc;
      document.getElementById('role-checklist').innerHTML = role.checklist.map((item) => `<li>${item}</li>`).join('');
      document.getElementById('mockup-url').textContent = role.url;
      document.getElementById('mockup-body').innerHTML = role.mockup;
      triggerSwapAnim(document.getElementById('role-stage'));
      const parentGroup = btn.closest('[data-sliding-tabs]');
      if (parentGroup) positionTabSlider(parentGroup);
    });
  });

  /* ========================================================================
     8. BERITA, AGENDA & LAPORAN TABS (Astra + Bakrie Pattern)
     ======================================================================== */
  const NEWS_DATA = {
    berita: {
      featured: {
        tag: 'KOLABORASI NASIONAL',
        title: 'Erlangga Institute Perluas Jaringan NEMO ke 185+ Perguruan Tinggi di 34 Provinsi',
        excerpt: 'Inisiatif akselerasi pustaka digital dan bank soal tervalidasi guru besar kini melayani lebih dari 145.800 lisensi aktif mahasiswa dan dosen.',
        date: '28 November 2026',
      },
      rows: [
        { tag: 'INOVASI PRODUK', title: 'Integrasi Pembaca Jurnal & 28 Modul Virtual Lab Terbaru di NEMO v4.2', date: '21 November 2026 · 4 menit baca' },
        { tag: 'GURU BESAR', title: '480+ Profesor Bergabung dalam Dewan Kurasi Kurikulum Berbasis OBE', date: '14 November 2026 · 5 menit baca' },
        { tag: 'KEPATUHAN DATA', title: 'Panduan Sinkronisasi Kelas & Pelaporan Akademik Kampus 2026/2027', date: '05 November 2026 · Dokumen PDF' },
      ],
    },
    agenda: {
      featured: {
        tag: 'SIMPOSIUM NASIONAL · HYBRID',
        title: 'Forum Rektor & Dekan 2026: Transformasi LMS & Strategi Akreditasi Unggul',
        excerpt: 'Diselenggarakan 18 Desember 2026 di Jakarta & live interaktif via NEMO bersama 12 pimpinan universitas mitra dan tim editorial Erlangga.',
        date: '18 Desember 2026 · 09.00 WIB',
      },
      rows: [
        { tag: 'WORKSHOP DOSEN', title: 'Pelatihan Question Builder & Pretest Penempatan Berbasis CPMK', date: '09 Desember 2026 · Daring Gratis' },
        { tag: 'ROADSHOW KAMPUS', title: 'Kunjungan Ekosistem Digital Erlangga — Koridor Surabaya & Malang', date: '12–14 Desember 2026 · Jawa Timur' },
        { tag: 'CALL FOR AUTHORS', title: 'Sesi Klinik Penulisan Buku Ajar Digital & Pengajuan ISBN 2027', date: '22 Desember 2026 · Kuota 300 Dosen' },
      ],
    },
    laporan: {
      featured: {
        tag: 'LAPORAN EKOSISTEM 2026',
        title: 'Laporan Dampak Pembelajaran Digital Perguruan Tinggi Indonesia 2026',
        excerpt: 'Analisis berbasis data dari 12.400+ kelas aktif: bagaimana pretest adaptif dan gamifikasi meningkatkan ketuntasan belajar hingga 96,4%.',
        date: 'Publikasi Resmi · PDF 48 Halaman',
      },
      rows: [
        { tag: 'BROSUR INSTITUSI', title: 'Profil Platform NEMO & Skema Lisensi Multi-Fakultas 2026/2027', date: 'PDF · 4,2 MB · Siap Unduh' },
        { tag: 'KATALOG PUSTAKA', title: 'Indeks 3.240+ Buku Teks & 1.850+ Jurnal Ilmiah Mitra Erlangga', date: 'Edisi Q4 2026 · 14 Rumpun Ilmu' },
        { tag: 'MEDIA KIT', title: 'Panduan Penempatan Kotak Iklan & Sponsorship Event Akademik NEMO', date: 'Media & Kemitraan · PDF 2,1 MB' },
      ],
    },
  };

  const newsTabs = document.querySelectorAll('[data-news-tab]');
  newsTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const cat = NEWS_DATA[tab.dataset.newsTab];
      if (!cat) return;

      newsTabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });

      document.getElementById('nf-tag').textContent = cat.featured.tag;
      document.getElementById('nf-title').textContent = cat.featured.title;
      document.getElementById('nf-excerpt').textContent = cat.featured.excerpt;
      document.getElementById('nf-date').textContent = cat.featured.date;

      document.getElementById('news-stack').innerHTML = cat.rows
        .map(
          (r) => `
          <article class="news-row">
            <span class="news-row-tag">${r.tag}</span>
            <h4>${r.title}</h4>
            <span class="news-row-date">${r.date}</span>
          </article>`
        )
        .join('');
      triggerSwapAnim(document.getElementById('news-grid'));
      const parentGroup = tab.closest('[data-sliding-tabs]');
      if (parentGroup) positionTabSlider(parentGroup);
    });
  });

  /* ========================================================================
     8B. SILKY ANIMATED EXCLUSIVE FAQ ACCORDION (Smooth Height + Spring Chevron)
     ======================================================================== */
  const faqAccordion = document.getElementById('faq-accordion');
  if (faqAccordion) {
    const faqItems = Array.from(faqAccordion.querySelectorAll('.faq-item'));

    const closeFaq = (item) => {
      if (!item.open) return;
      const answer = item.querySelector('.faq-answer');
      item.classList.remove('is-open');
      if (!answer || prefersReducedMotion) {
        item.open = false;
        return;
      }
      answer.style.height = `${answer.scrollHeight}px`;
      answer.style.opacity = '1';
      void answer.offsetHeight;
      answer.style.height = '0px';
      answer.style.opacity = '0';
      const onEnd = () => {
        if (!item.classList.contains('is-open')) {
          item.open = false;
          answer.style.height = '';
          answer.style.opacity = '';
        }
        answer.removeEventListener('transitionend', onEnd);
      };
      answer.addEventListener('transitionend', onEnd);
    };

    const openFaq = (item) => {
      const answer = item.querySelector('.faq-answer');
      item.open = true;
      item.classList.add('is-open');
      if (!answer || prefersReducedMotion) return;
      answer.style.height = '0px';
      answer.style.opacity = '0';
      void answer.offsetHeight;
      const targetH = answer.scrollHeight;
      answer.style.height = `${targetH}px`;
      answer.style.opacity = '1';
      const onEnd = () => {
        if (item.classList.contains('is-open')) {
          answer.style.height = 'auto';
        }
        answer.removeEventListener('transitionend', onEnd);
      };
      answer.addEventListener('transitionend', onEnd);
    };

    faqItems.forEach((item) => {
      const summary = item.querySelector('summary');
      if (!summary) return;
      summary.addEventListener('click', (e) => {
        e.preventDefault();
        const isCurrentlyOpen = item.classList.contains('is-open');
        faqItems.forEach((other) => {
          if (other !== item && (other.open || other.classList.contains('is-open'))) {
            closeFaq(other);
          }
        });
        if (isCurrentlyOpen) closeFaq(item);
        else openFaq(item);
      });
    });
  }

  /* ========================================================================
     9. NATIVE ACCESSIBLE <dialog> MODAL (Login / Demo / Kontributor / Iklan)
     ======================================================================== */
  const dialog = document.getElementById('nemo-dialog');
  const dialogClose = document.getElementById('dialog-close');
  const dialogEyebrow = document.getElementById('dialog-eyebrow');
  const dialogTitle = document.getElementById('dialog-title');
  const dialogBody = document.getElementById('dialog-body');

  const MODAL_TEMPLATES = {
    login: {
      eyebrow: 'PORTAL AKSES NEMO',
      title: 'Masuk ke Platform Erlangga Institute',
      html: `
        <form class="dialog-form" data-modal-form="login">
          <div class="form-field">
            <label for="login-email">Email Institusi / NIM / NIDN</label>
            <input id="login-email" type="email" required placeholder="nama@kampus.ac.id" autocomplete="username" />
          </div>
          <div class="form-field">
            <label for="login-role">Pilih Peran Akses</label>
            <select id="login-role">
              <option>Mahasiswa</option>
              <option>Dosen</option>
              <option>Operator Kampus</option>
              <option>Penerbit Erlangga</option>
              <option>Superadmin</option>
            </select>
          </div>
          <button type="submit" class="dialog-submit">Lanjutkan ke Portal Login →</button>
          <p class="dialog-note">Atau buka langsung staging portal: <a href="https://fe-lms-campus-staging-181929713274.asia-southeast2.run.app/login" target="_blank" rel="noopener noreferrer" style="text-decoration:underline;font-weight:700;">fe-lms-campus-staging /login ↗</a></p>
        </form>`,
    },
    demo: {
      eyebrow: 'KEMITRAAN PERGURUAN TINGGI',
      title: 'Jadwalkan Demo & Klaim Promo Kampus',
      html: `
        <form class="dialog-form" data-modal-form="demo">
          <div class="form-field">
            <label for="demo-campus">Nama Perguruan Tinggi / Institusi</label>
            <input id="demo-campus" type="text" required placeholder="Contoh: Universitas Nusantara" />
          </div>
          <div class="form-field">
            <label for="demo-pic">Nama PIC &amp; Jabatan</label>
            <input id="demo-pic" type="text" required placeholder="Contoh: Dr. Budi Santoso (Wakil Rektor I)" />
          </div>
          <div class="form-field">
            <label for="demo-email">Email / WhatsApp Aktif</label>
            <input id="demo-email" type="text" required placeholder="budi@kampus.ac.id / 0812-xxxx-xxxx" />
          </div>
          <div class="form-field">
            <label for="demo-seats">Estimasi Kebutuhan Lisensi</label>
            <select id="demo-seats">
              <option>500 – 2.000 Kursi</option>
              <option>2.000 – 10.000 Kursi</option>
              <option>&gt; 10.000 Kursi (Enterprise Kampus)</option>
            </select>
          </div>
          <button type="submit" class="dialog-submit">Kirim Permintaan Demo Kampus ↗</button>
        </form>`,
    },
    contributor: {
      eyebrow: 'CALL FOR CONTRIBUTORS · ERLANGGA',
      title: 'Daftar Jaringan Penulis & Kontributor Materi',
      html: `
        <form class="dialog-form" data-modal-form="contributor">
          <div class="form-field">
            <label for="con-name">Nama Lengkap &amp; Gelar Akademik</label>
            <input id="con-name" type="text" required placeholder="Prof. Dr. / Dr. Nama Lengkap" />
          </div>
          <div class="form-field">
            <label for="con-inst">Afiliasi Perguruan Tinggi</label>
            <input id="con-inst" type="text" required placeholder="Universitas / Politeknik asal" />
          </div>
          <div class="form-field">
            <label for="con-type">Bentuk Kontribusi</label>
            <select id="con-type">
              <option>Buku Ajar Digital &amp; Cetak (ISBN)</option>
              <option>Paket E-Modul &amp; Bank Soal LMS</option>
              <option>Dewan Reviewer / Kurator Guru Besar</option>
              <option>Integrasi Jurnal Ilmiah Kampus</option>
            </select>
          </div>
          <button type="submit" class="dialog-submit">Ajukan Pendaftaran Kontributor →</button>
        </form>`,
    },
    ad: {
      eyebrow: 'MEDIA & SPONSORSHIP · KOTAK IKLAN NEMO',
      title: 'Pasang Iklan & Unduh Media Kit 2026',
      html: `
        <form class="dialog-form" data-modal-form="ad">
          <div class="form-field">
            <label for="ad-org">Nama Brand / Institusi / Penyelenggara</label>
            <input id="ad-org" type="text" required placeholder="Perusahaan, Kampus, atau Asosiasi" />
          </div>
          <div class="form-field">
            <label for="ad-slot">Pilihan Penempatan Slot Iklan</label>
            <select id="ad-slot">
              <option>Spotlight Banner Utama (Rotator 16:9)</option>
              <option>Kotak Iklan Mitra (Rectangle 1:1)</option>
              <option>Sponsor Event / Simposium Nasional</option>
              <option>Paket Bundling Kampanye Semester</option>
            </select>
          </div>
          <div class="form-field">
            <label for="ad-contact">Email Bisnis / Kontak PIC</label>
            <input id="ad-contact" type="email" required placeholder="marketing@institusi.co.id" />
          </div>
          <button type="submit" class="dialog-submit">Minta Rate Card &amp; Media Kit ↗</button>
        </form>`,
    },
    privacy: {
      eyebrow: 'KEPATUHAN & PRIVASI DATA',
      title: 'Kebijakan Privasi NEMO — Erlangga Institute',
      html: `
        <div class="dialog-form">
          <p style="margin:0;font-size:14px;color:var(--text-secondary);">NEMO menerapkan isolasi data multi-tenant berbasis perguruan tinggi. Seluruh data akademik, nilai, berkas tugas, serta akun sivitas tetap menjadi kepemilikan penuh masing-masing kampus mitra sesuai UU Pelindungan Data Pribadi (UU PDP).</p>
          <p style="margin:0;font-size:14px;color:var(--text-secondary);">Data statistik ekosistem yang tampil di halaman publik disajikan secara teragregasi dan anonim tanpa mengekspos data pribadi mahasiswa maupun dosen.</p>
        </div>`,
    },
    terms: {
      eyebrow: 'KETENTUAN PENGGUNAAN',
      title: 'Syarat Layanan Ekosistem NEMO',
      html: `
        <div class="dialog-form">
          <p style="margin:0;font-size:14px;color:var(--text-secondary);">Akses platform LMS, Pustaka Digital Erlangga, Virtual Lab, dan fitur distribusi materi diatur berdasarkan perjanjian lisensi institusi antara perguruan tinggi mitra dan Penerbit Erlangga Group.</p>
          <p style="margin:0;font-size:14px;color:var(--text-secondary);">Seluruh hak kekayaan intelektual buku teks, jurnal, dan modul digital dilindungi serta didistribusikan melalui mekanisme lisensi resmi dan royalti kontributor.</p>
        </div>`,
    },
  };

  const openModal = (type) => {
    if (!dialog || !MODAL_TEMPLATES[type]) return;
    const tpl = MODAL_TEMPLATES[type];
    dialogEyebrow.textContent = tpl.eyebrow;
    dialogTitle.textContent = tpl.title;
    dialogBody.innerHTML = tpl.html;

    const form = dialogBody.querySelector('[data-modal-form]');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const kind = form.dataset.modalForm;
        const msg =
          kind === 'login'
            ? 'Sesi simulasi portal berhasil divalidasi. Pada lingkungan produksi, pengguna akan langsung diarahkan ke dashboard peran NEMO.'
            : 'Terima kasih! Permintaan Anda telah tercatat. Tim Kemitraan Erlangga Institute akan menghubungi Anda dalam 1×24 jam kerja.';
        dialogBody.innerHTML = `<div class="dialog-success"><div class="dialog-success-head"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg><strong>Permintaan Diproses</strong></div><p style="margin:8px 0 0;">${msg}</p></div>`;
      });
    }

    dialog.showModal();
  };

  document.querySelectorAll('[data-open-modal]').forEach((trigger) => {
    trigger.addEventListener('click', () => openModal(trigger.dataset.openModal));
  });

  if (dialogClose && dialog) {
    dialogClose.addEventListener('click', () => dialog.close());
    // Native light-dismiss when clicking backdrop outside dialog-card
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) dialog.close();
    });
  }
})();
