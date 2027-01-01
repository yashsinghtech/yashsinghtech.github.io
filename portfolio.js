const CONTACT_API_URL = 'https://yashsinghtech-contact.pages.dev/api/contact';

(function initPortfolio() {
  const header = document.getElementById('site-header');
  const menuBtn = document.getElementById('menu-toggle');
  const navLinks = document.getElementById('primary-nav');

  // Sticky header elevation
  const syncHeader = () => {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 24);
  };
  syncHeader();
  window.addEventListener('scroll', syncHeader, { passive: true });

  // Mobile navigation toggle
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

  // Scroll-triggered reveal animations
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
      { threshold: 0.08, rootMargin: '0px 0px -32px 0px' },
    );
    revealNodes.forEach((el) => revealObserver.observe(el));
  } else {
    revealNodes.forEach((el) => el.classList.add('is-visible'));
  }

  // Active nav highlighting on scroll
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

  // Lightweight interactive 3D card tilt + specular highlight on pointer devices
  const prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer =
    window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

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

  // Certificate lightbox modal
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

  // Private Contact Form Submission
  const form = document.getElementById('contact-form');
  const submitBtn = document.getElementById('contact-submit');
  const statusEl = document.getElementById('contact-status');
  let lastSubmittedSignature = '';
  let inFlight = false;

  const showStatus = (kind, text) => {
    if (!statusEl) return;
    statusEl.hidden = false;
    statusEl.className = `form-status form-status--${kind}`;
    statusEl.textContent = text;
  };

  if (form && submitBtn) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (inFlight) return;

      const name = (form.elements.namedItem('name')?.value || '').trim();
      const email = (form.elements.namedItem('email')?.value || '').trim();
      const subject = (form.elements.namedItem('subject')?.value || '').trim();
      const service = (form.elements.namedItem('service')?.value || '').trim();
      const message = (form.elements.namedItem('message')?.value || '').trim();
      const company = (form.elements.namedItem('company')?.value || '').trim();

      if (name.length < 2) {
        showStatus('err', 'Please enter your full name (at least 2 characters).');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        showStatus('err', 'Please enter a valid email address.');
        return;
      }
      if (subject.length < 2) {
        showStatus('err', 'Please enter a subject (at least 2 characters).');
        return;
      }
      if (!service) {
        showStatus('err', 'Please select a Service / Project Type.');
        return;
      }
      if (message.length < 10) {
        showStatus('err', 'Please write a message of at least 10 characters.');
        return;
      }

      const signature = `${email.toLowerCase()}|${subject}|${message}`;
      if (signature === lastSubmittedSignature) {
        showStatus('warn', 'This message was already submitted. Please edit your message before sending again.');
        return;
      }

      inFlight = true;
      submitBtn.disabled = true;
      const originalHtml = submitBtn.innerHTML;
      submitBtn.textContent = 'Sending Message...';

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
          form.reset();
          showStatus('ok', payload.message || 'Thank you! Your message has been sent successfully.');
        } else if (res.status === 503 && payload.code === 'EMAIL_PROVIDER_NOT_CONFIGURED') {
          showStatus(
            'warn',
            'Your message could not be delivered yet because server email delivery has not been activated.',
          );
        } else {
          showStatus('err', payload.message || 'Unable to send your message right now. Please try again later.');
        }
      } catch {
        showStatus('err', 'Unable to reach the contact service right now. Please try again shortly.');
      } finally {
        inFlight = false;
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalHtml;
      }
    });
  }
})();
