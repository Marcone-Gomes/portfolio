(() => {
  const TOTAL_FRAMES = 118;
  const canvas = document.getElementById('canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const loader = document.getElementById('loader');
  const loaderBar = document.getElementById('loader-bar');
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Resolve Design System background token for canvas fill
  const canvasBgColor =
    getComputedStyle(document.documentElement)
      .getPropertyValue('--bgd-noite-profunda')
      .trim() || '#080015';

  // Image cache
  const images = new Array(TOTAL_FRAMES);
  let loadedCount = 0;
  let isLoaderHidden = false;

  // Animation interpolation state
  let targetFrame = 0;
  let currentFrame = 0;
  let lastDrawnIndex = -1;
  let lastTimestamp = performance.now();

  // Frame URL pattern: Bruno/ezgif-frame-001.jpg ... Bruno/ezgif-frame-118.jpg
  function getFrameUrl(index) {
    const frameNum = String(index + 1).padStart(3, '0');
    return `Bruno/ezgif-frame-${frameNum}.jpg`;
  }

  // Adjust canvas size to match viewport with retina/High-DPI resolution
  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);

    if (lastDrawnIndex >= 0) {
      drawFrame(lastDrawnIndex, true);
    }
  }

  // Render a specific frame with responsive "cover" scaling
  function drawFrame(index, force = false) {
    if (index < 0) index = 0;
    if (index >= TOTAL_FRAMES) index = TOTAL_FRAMES - 1;
    if (index === lastDrawnIndex && !force) return;

    let img = images[index];

    // If frame is still loading during quick scrub, use the nearest loaded one
    if (!img || !img.complete || img.naturalWidth === 0) {
      img = findNearestLoadedImage(index);
      if (!img) return;
    }

    const cw = canvas.width;
    const ch = canvas.height;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    if (!cw || !ch || !iw || !ih) return;

    // Aspect-ratio cover math
    const scale = Math.max(cw / iw, ch / ih);
    const drawWidth = iw * scale;
    const drawHeight = ih * scale;
    const offsetX = (cw - drawWidth) * 0.5;
    const offsetY = (ch - drawHeight) * 0.5;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = canvasBgColor;
    ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(img, 0, 0, iw, ih, offsetX, offsetY, drawWidth, drawHeight);

    lastDrawnIndex = index;
  }

  // Fallback to nearest loaded frame for zero-flicker scrubbing
  function findNearestLoadedImage(index) {
    for (let offset = 1; offset < TOTAL_FRAMES; offset++) {
      const prev = index - offset;
      if (prev >= 0 && images[prev] && images[prev].complete && images[prev].naturalWidth > 0) {
        return images[prev];
      }
      const next = index + offset;
      if (next < TOTAL_FRAMES && images[next] && images[next].complete && images[next].naturalWidth > 0) {
        return images[next];
      }
    }
    return null;
  }

  // Calculate current scroll progress and target frame across all sections
  function updateProgress(progress) {
    const clamped = Math.min(Math.max(progress, 0), 1);
    targetFrame = clamped * (TOTAL_FRAMES - 1);
    updateActiveNav();
  }

  function onScroll() {
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
    const maxScroll = Math.max(
      (document.documentElement.scrollHeight || document.body.scrollHeight) - window.innerHeight,
      1
    );
    updateProgress(scrollTop / maxScroll);
  }

  // Update loading bar progress
  function updateLoadingProgress() {
    const pct = Math.round((loadedCount / TOTAL_FRAMES) * 100);
    if (loaderBar) {
      loaderBar.style.width = pct + '%';
    }

    if (loadedCount >= TOTAL_FRAMES && !isLoaderHidden) {
      isLoaderHidden = true;
      if (loader) {
        loader.classList.add('loaded');
      }
    }
  }

  // Preload all frames immediately with async decode warm-up
  function preloadImages() {
    const firstImg = new Image();
    firstImg.decoding = 'async';
    firstImg.src = getFrameUrl(0);
    images[0] = firstImg;

    const onFirstLoad = () => {
      loadedCount++;
      updateLoadingProgress();
      drawFrame(0, true);
    };

    if (firstImg.complete) {
      onFirstLoad();
    } else {
      firstImg.onload = onFirstLoad;
      firstImg.onerror = onFirstLoad;
    }

    for (let i = 1; i < TOTAL_FRAMES; i++) {
      const img = new Image();
      img.decoding = 'async';
      img.src = getFrameUrl(i);
      images[i] = img;

      img.onload = () => {
        loadedCount++;
        updateLoadingProgress();
        if (typeof img.decode === 'function') {
          img.decode().catch(() => {});
        }
      };
      img.onerror = () => {
        loadedCount++;
        updateLoadingProgress();
      };
    }
  }

  // Initialize Lenis smooth scrolling when available and allowed
  let lenis = null;
  if (!prefersReducedMotion && typeof window.Lenis === 'function') {
    lenis = new window.Lenis({
      lerp: 0.085,
      smoothWheel: true
    });
    window.lenis = lenis;
    lenis.on('scroll', ({ progress }) => {
      if (typeof progress === 'number' && !Number.isNaN(progress)) {
        updateProgress(progress);
      } else {
        onScroll();
      }
    });
  }

  // Smooth frame-rate-independent exponential LERP loop
  const SMOOTH_RATE = 8.5;
  function renderLoop(now) {
    const dt = Math.min(Math.max((now - lastTimestamp) / 1000, 0), 0.05);
    lastTimestamp = now;

    if (lenis) {
      lenis.raf(now);
    }

    const delta = targetFrame - currentFrame;
    if (prefersReducedMotion || Math.abs(delta) <= 0.001) {
      currentFrame = targetFrame;
    } else {
      const alpha = 1 - Math.exp(-SMOOTH_RATE * dt);
      currentFrame += delta * alpha;
    }

    const frameToDraw = Math.round(currentFrame);
    drawFrame(frameToDraw);

    requestAnimationFrame(renderLoop);
  }

  // Navigation active state tracker
  const navLinks = document.querySelectorAll('.nav-link');
  const sections = document.querySelectorAll('section[id]');
  
  function updateActiveNav() {
    const scrollPos = (window.pageYOffset || document.documentElement.scrollTop) + 200;
    
    sections.forEach(sec => {
      const top = sec.offsetTop;
      const height = sec.offsetHeight;
      const id = sec.getAttribute('id');
      
      if (scrollPos >= top && scrollPos < top + height) {
        navLinks.forEach(link => {
          if (link.getAttribute('href') === `#${id}`) {
            link.classList.add('active');
            if (!link.querySelector('.nav-dot')) {
              const dot = document.createElement('span');
              dot.className = 'nav-dot';
              link.appendChild(dot);
            }
          } else {
            link.classList.remove('active');
            const dot = link.querySelector('.nav-dot');
            if (dot) dot.remove();
          }
        });
      }
    });
  }

  // Works Lightbox Modal logic
  const lightbox = document.getElementById('works-lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxTitle = document.getElementById('lightbox-title');
  const lightboxCategory = document.getElementById('lightbox-category');
  const lightboxClose = document.querySelector('.lightbox-close');
  const lightboxOverlay = document.querySelector('.lightbox-overlay');
  const projectCards = document.querySelectorAll('.project-card');
  let lastActiveElement = null;

  function openLightbox(src, title, category, triggerElement) {
    if (!lightbox || !lightboxImg) return;
    lastActiveElement = triggerElement || document.activeElement;
    lightboxImg.src = src;
    lightboxImg.alt = title;
    if (lightboxTitle) lightboxTitle.textContent = title;
    if (lightboxCategory) lightboxCategory.textContent = category;
    lightbox.classList.add('active');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    if (lightboxClose) {
      lightboxClose.focus();
    }
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove('active');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';

    if (lastActiveElement && typeof lastActiveElement.focus === 'function') {
      lastActiveElement.focus();
    }
  }

  function openCardLightbox(card) {
    const src = card.getAttribute('data-src') || card.querySelector('img')?.getAttribute('src');
    const title = card.getAttribute('data-title') || card.querySelector('.project-title')?.textContent || '';
    const category = card.getAttribute('data-category') || card.querySelector('.project-category')?.textContent || '';
    if (src) {
      openLightbox(src, title, category, card);
    }
  }

  projectCards.forEach(card => {
    card.addEventListener('click', () => openCardLightbox(card));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openCardLightbox(card);
      }
    });
  });

  if (lightboxClose) {
    lightboxClose.addEventListener('click', closeLightbox);
  }
  if (lightboxOverlay) {
    lightboxOverlay.addEventListener('click', closeLightbox);
  }
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && lightbox && lightbox.classList.contains('active')) {
      closeLightbox();
    }
  });

  // Mobile navigation drawer toggle
  const menuBtn = document.querySelector('.menu-btn');
  const navDrawer = document.getElementById('primary-nav') || document.querySelector('.nav-links');

  function setMenuOpen(isOpen) {
    if (!menuBtn || !navDrawer) return;
    navDrawer.classList.toggle('is-open', isOpen);
    menuBtn.setAttribute('aria-expanded', String(isOpen));
  }

  if (menuBtn && navDrawer) {
    menuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = !navDrawer.classList.contains('is-open');
      setMenuOpen(willOpen);
    });

    navLinks.forEach(link => {
      link.addEventListener('click', () => setMenuOpen(false));
    });

    document.addEventListener('click', (e) => {
      if (navDrawer.classList.contains('is-open') && !navDrawer.contains(e.target) && !menuBtn.contains(e.target)) {
        setMenuOpen(false);
      }
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && navDrawer.classList.contains('is-open')) {
        setMenuOpen(false);
        menuBtn.focus();
      }
    });
  }

  // Event Listeners
  if (!lenis) {
    window.addEventListener('scroll', onScroll, { passive: true });
  } else {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
      anchor.addEventListener('click', (e) => {
        const href = anchor.getAttribute('href');
        if (!href || href === '#') return;
        const targetEl = document.querySelector(href);
        if (targetEl) {
          e.preventDefault();
          lenis.scrollTo(targetEl);
        }
      });
    });
  }

  window.addEventListener('resize', () => {
    resizeCanvas();
    if (lenis) {
      lenis.resize();
    }
    onScroll();
  }, { passive: true });

  // Initialize
  resizeCanvas();
  onScroll();
  preloadImages();
  requestAnimationFrame(renderLoop);
})();
