const CONTACT_API_URL = 'https://yashsinghtech-contact.pages.dev/api/contact';

(function initPortfolio() {
  const header = document.getElementById('site-header');
  const menuBtn = document.getElementById('menu-toggle');
  const navLinks = document.getElementById('primary-nav');
  const prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer =
    window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // 1. Sticky header state
  const syncHeader = () => {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 24);
  };
  syncHeader();
  window.addEventListener('scroll', syncHeader, { passive: true });

  // 2. Mobile navigation toggle
  if (menuBtn && navLinks) {
    const closeMenu = () => {
      navLinks.classList.remove('is-open');
      menuBtn.setAttribute('aria-expanded', 'false');
    };

    menuBtn.addEventListener('click', () => {
      const next = !navLinks.classList.contains('is-open');
      navLinks.classList.toggle('is-open', next);
      menuBtn.setAttribute('aria-expanded', String(next));
    });

    navLinks.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMenu);
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && navLinks.classList.contains('is-open')) {
        closeMenu();
        menuBtn.focus();
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 860) closeMenu();
    });
  }

  // 3. Lightweight Neural Constellation Network Canvas (inspired by animated neural reference)
  const canvas = document.getElementById('neural-canvas');
  if (canvas && canvas.getContext) {
    const ctx = canvas.getContext('2d');
    let width = 0;
    let height = 0;
    let nodes = [];
    let rafId = 0;

    const buildNodes = () => {
      const isCompact = window.innerWidth < 768;
      const count = isCompact ? 12 : 24;
      nodes = Array.from({ length: count }, (_, idx) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.34,
        vy: (Math.random() - 0.5) * 0.34,
        r: idx % 5 === 0 ? 2.4 : 1.5,
        warm: idx % 3 === 0,
      }));
    };

    const resizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildNodes();
    };

    const renderFrame = (animate) => {
      ctx.clearRect(0, 0, width, height);
      const maxDist = window.innerWidth < 768 ? 130 : 175;

      for (let i = 0; i < nodes.length; i += 1) {
        const a = nodes[i];
        if (animate) {
          a.x += a.vx;
          a.y += a.vy;
          if (a.x < 0 || a.x > width) a.vx *= -1;
          if (a.y < 0 || a.y > height) a.vy *= -1;
        }

        for (let j = i + 1; j < nodes.length; j += 1) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist < maxDist) {
            const alpha = (1 - dist / maxDist) * 0.24;
            ctx.strokeStyle =
              a.warm || b.warm
                ? `rgba(236, 72, 153, ${alpha.toFixed(3)})`
                : `rgba(56, 189, 248, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }

        ctx.fillStyle = a.warm ? 'rgba(251, 146, 60, 0.55)' : 'rgba(125, 211, 252, 0.58)';
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas, { passive: true });

    if (prefersReduced) {
      renderFrame(false);
    } else {
      const tick = () => {
        if (!document.hidden) renderFrame(true);
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
      document.addEventListener('visibilitychange', () => {
        if (document.hidden && rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        } else if (!document.hidden && !rafId) {
          rafId = requestAnimationFrame(tick);
        }
      });
    }
  }

  // 4. Scroll-triggered reveals
  const revealNodes = Array.from(document.querySelectorAll('.reveal'));
  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -30px 0px' },
    );
    revealNodes.forEach((el) => revealObserver.observe(el));
  } else {
    revealNodes.forEach((el) => el.classList.add('is-visible'));
  }

  // 5. Active section nav highlight
  if (navLinks && 'IntersectionObserver' in window) {
    const navAnchors = Array.from(navLinks.querySelectorAll('a[href^="#"]'));
    const sections = navAnchors
      .map((a) => document.querySelector(a.getAttribute('href')))
      .filter(Boolean);

    const sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = `#${entry.target.id}`;
          navAnchors.forEach((a) => {
            a.classList.toggle('active', a.getAttribute('href') === id);
          });
        });
      },
      { rootMargin: '-35% 0px -55% 0px' },
    );
    sections.forEach((sec) => sectionObserver.observe(sec));
  }

  // 6. Lightweight 3D card perspective tilt + specular sheen (desktop pointers only)
  if (!prefersReduced && finePointer) {
    document.querySelectorAll('.card-3d').forEach((card) => {
      let rafId = 0;

      const updateTilt = (clientX, clientY) => {
        const rect = card.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const xRatio = (clientX - rect.left) / rect.width;
        const yRatio = (clientY - rect.top) / rect.height;
        const ry = (xRatio - 0.5) * 7.5;
        const rx = (0.5 - yRatio) * 7.5;
        card.style.setProperty('--mx', `${(xRatio * 100).toFixed(1)}%`);
        card.style.setProperty('--my', `${(yRatio * 100).toFixed(1)}%`);
        card.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
        card.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
      };

      card.addEventListener('mousemove', (e) => {
        if (rafId) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(() => updateTilt(e.clientX, e.clientY));
      });

      card.addEventListener('mouseleave', () => {
        if (rafId) cancelAnimationFrame(rafId);
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
      });
    });
  }

  // 7. Certificate Lightbox Modal
  const lightbox = document.getElementById('cert-lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxTitle = document.getElementById('lightbox-title');
  const lightboxClose = document.getElementById('lightbox-close');
  const lightboxPrev = document.getElementById('lightbox-prev');
  const lightboxNext = document.getElementById('lightbox-next');
  const certCards = Array.from(document.querySelectorAll('.cert-card'));
  let activeCertIdx = -1;
  let lastTriggerEl = null;

  const renderCertModal = (index) => {
    if (!certCards.length || !lightbox || !lightboxImg || !lightboxTitle) return;
    activeCertIdx = (index + certCards.length) % certCards.length;
    const card = certCards[activeCertIdx];
    const src = card.getAttribute('data-cert-src') || '';
    const title = card.getAttribute('data-cert-title') || 'Certificate';
    const issuer = card.getAttribute('data-cert-issuer') || 'Physics Wallah';
    lightboxImg.src = src;
    lightboxImg.alt = `${title} certificate issued by ${issuer} to Yash Singh`;
    lightboxTitle.textContent = `${title} — ${issuer}`;
  };

  const openLightbox = (index, trigger) => {
    if (!lightbox) return;
    lastTriggerEl = trigger || null;
    renderCertModal(index);
    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
    if (lightboxClose) lightboxClose.focus();
  };

  const closeLightbox = () => {
    if (!lightbox || lightbox.hidden) return;
    lightbox.hidden = true;
    document.body.style.overflow = '';
    if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
      lastTriggerEl.focus();
    }
  };

  certCards.forEach((card, idx) => {
    card.addEventListener('click', () => openLightbox(idx, card));
  });

  if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
  if (lightboxPrev) lightboxPrev.addEventListener('click', () => renderCertModal(activeCertIdx - 1));
  if (lightboxNext) lightboxNext.addEventListener('click', () => renderCertModal(activeCertIdx + 1));

  if (lightbox) {
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });
  }

  window.addEventListener('keydown', (e) => {
    if (!lightbox || lightbox.hidden) return;
    if (e.key === 'Escape') closeLightbox();
    else if (e.key === 'ArrowLeft') renderCertModal(activeCertIdx - 1);
    else if (e.key === 'ArrowRight') renderCertModal(activeCertIdx + 1);
  });

  // 8. Private Contact Form Submission with Explicit State Lifecycle
  const form = document.getElementById('contact-form');
  const submitBtn = document.getElementById('contact-submit');
  const statusEl = document.getElementById('contact-status');
  let lastSubmittedSignature = '';
  let formState = 'idle'; // idle | validating | sending | success | error

  const showStatus = (kind, text) => {
    if (!statusEl) return;
    statusEl.hidden = false;
    statusEl.className = `form-status form-status--${kind}`;
    statusEl.textContent = text;
  };

  if (form && submitBtn) {
    form.dataset.state = 'idle';
    form.addEventListener('input', () => {
      if (formState === 'error' || formState === 'success') {
        formState = 'idle';
        form.dataset.state = 'idle';
      }
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (formState === 'sending') return;

      formState = 'validating';
      form.dataset.state = 'validating';

      const name = (form.elements.namedItem('name')?.value || '').trim();
      const email = (form.elements.namedItem('email')?.value || '').trim();
      const subject = (form.elements.namedItem('subject')?.value || '').trim();
      const service = (form.elements.namedItem('service')?.value || '').trim();
      const message = (form.elements.namedItem('message')?.value || '').trim();
      const company = (form.elements.namedItem('company')?.value || '').trim();

      if (name.length < 2) {
        formState = 'error';
        form.dataset.state = 'error';
        showStatus('err', 'Please enter your full name (at least 2 characters).');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        formState = 'error';
        form.dataset.state = 'error';
        showStatus('err', 'Please enter a valid email address.');
        return;
      }
      if (subject.length < 2) {
        formState = 'error';
        form.dataset.state = 'error';
        showStatus('err', 'Please enter a subject (at least 2 characters).');
        return;
      }
      if (!service) {
        formState = 'error';
        form.dataset.state = 'error';
        showStatus('err', 'Please select a Service / Project Type.');
        return;
      }
      if (message.length < 10) {
        formState = 'error';
        form.dataset.state = 'error';
        showStatus('err', 'Please write a message of at least 10 characters.');
        return;
      }

      const signature = `${email.toLowerCase()}|${subject}|${message}`;
      if (signature === lastSubmittedSignature) {
        formState = 'error';
        form.dataset.state = 'error';
        showStatus('warn', 'This message was already submitted. Please edit your message before sending again.');
        return;
      }

      formState = 'sending';
      form.dataset.state = 'sending';
      submitBtn.disabled = true;
      const originalHtml = submitBtn.innerHTML;
      submitBtn.textContent = 'Sending Message...';
      showStatus('info', 'Sending your message securely...');

      try {
        const res = await fetch(CONTACT_API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, subject, service, message, company }),
        });

        let payload = {};
        try {
          payload = await res.json();
        } catch {
          payload = {};
        }

        if (res.ok && payload.ok && payload.delivered) {
          lastSubmittedSignature = signature;
          formState = 'success';
          form.dataset.state = 'success';
          form.reset();
          showStatus('ok', payload.message || 'Thank you! Your message has been delivered.');
        } else if (res.status === 503 && payload.code === 'EMAIL_PROVIDER_NOT_CONFIGURED') {
          formState = 'error';
          form.dataset.state = 'error';
          showStatus(
            'warn',
            'Unable to deliver yet: the contact service email provider still needs activation by the site owner.',
          );
        } else {
          formState = 'error';
          form.dataset.state = 'error';
          showStatus('err', payload.message || 'Unable to send your message right now. Please try again later.');
        }
      } catch {
        formState = 'error';
        form.dataset.state = 'error';
        showStatus('err', 'Unable to reach the contact service right now. Please try again shortly.');
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalHtml;
      }
    });
  }
})();
