/**
 * AI SMART WORKS — Client Controller
 * Single Page Navigation, Audio Player, Modal Viewer, and Interactions
 */

document.addEventListener('DOMContentLoaded', () => {
  // 1. Initial Loader Dismissal
  const loader = document.getElementById('initial-loader');
  if (loader) {
    // Dismiss as soon as DOM is ready, gracefully
    setTimeout(() => {
      loader.classList.add('fade-out');
    }, 400);
  }

  // 2. Navigation Routing System (HOME, PROJECTS, ARCHIVE)
  const navLinks = document.querySelectorAll('.nav-link');
  const pageViews = document.querySelectorAll('.page-view');

  function navigateTo(targetId) {
    if (!targetId) targetId = 'home';
    targetId = targetId.replace('#', '');

    // Normalize
    const validViews = ['home', 'projects', 'archive'];
    if (!validViews.includes(targetId)) {
      targetId = 'home';
    }

    // Update views
    pageViews.forEach(view => {
      if (view.id === `view-${targetId}`) {
        view.classList.add('active');
      } else {
        view.classList.remove('active');
      }
    });

    // Update nav active classes
    navLinks.forEach(link => {
      const href = link.getAttribute('href');
      if (href === `#${targetId}`) {
        link.classList.add('active');
      } else {
        link.classList.remove('active');
      }
    });

    // Scroll to top cleanly
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Update URL hash without reload
    history.replaceState(null, '', `#${targetId}`);
  }

  // Setup click listeners for internal nav links
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', (e) => {
      const href = anchor.getAttribute('href');
      if (href && href.startsWith('#')) {
        e.preventDefault();
        navigateTo(href);
      }
    });
  });

  // Listen to hash changes (back/forward)
  window.addEventListener('hashchange', () => {
    navigateTo(window.location.hash);
  });

  // Initial routing
  if (window.location.hash) {
    navigateTo(window.location.hash);
  } else {
    navigateTo('home');
  }

  // 3. Floating BGM Player Controller
  const bgmAudio = document.getElementById('bgm-audio');
  const bgmContainer = document.querySelector('.floating-bgm-player');
  const bgmToggleBtn = document.getElementById('bgm-toggle-btn');
  const bgmStatusText = document.getElementById('bgm-status-text');

  if (bgmAudio && bgmToggleBtn) {
    // Volume level
    bgmAudio.volume = 0.45;

    let isPlaying = false;

    function toggleAudio() {
      if (isPlaying) {
        bgmAudio.pause();
      } else {
        bgmAudio.play().then(() => {
          // Playback succeeded
        }).catch(err => {
          console.warn('Audio playback blocked or error:', err);
        });
      }
    }

    bgmAudio.addEventListener('play', () => {
      isPlaying = true;
      bgmContainer.classList.add('playing');
      bgmToggleBtn.innerHTML = '❚❚';
      bgmToggleBtn.setAttribute('aria-label', 'Pause BGM');
      if (bgmStatusText) bgmStatusText.textContent = 'PLAYING';
    });

    bgmAudio.addEventListener('pause', () => {
      isPlaying = false;
      bgmContainer.classList.remove('playing');
      bgmToggleBtn.innerHTML = '▶';
      bgmToggleBtn.setAttribute('aria-label', 'Play BGM');
      if (bgmStatusText) bgmStatusText.textContent = 'PAUSED';
    });

    bgmAudio.addEventListener('ended', () => {
      // Loop seamlessly
      bgmAudio.currentTime = 0;
      bgmAudio.play().catch(() => {});
    });

    bgmToggleBtn.addEventListener('click', toggleAudio);
  }

  // 4. Modal Viewer for PDF, Motion HTML & 3D E-Book
  const modalOverlay = document.getElementById('modal-overlay');
  const modalFrame = document.getElementById('modal-frame');
  const modalTitle = document.getElementById('modal-title');
  const modalCloseBtn = document.getElementById('modal-close-btn');

  function openModal(title, url) {
    if (!modalOverlay || !modalFrame) return;
    modalTitle.textContent = title;
    modalFrame.src = url;
    modalOverlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    if (!modalOverlay || !modalFrame) return;
    modalOverlay.classList.remove('open');
    modalFrame.src = 'about:blank';
    document.body.style.overflow = '';
  }

  if (modalCloseBtn) {
    modalCloseBtn.addEventListener('click', closeModal);
  }

  if (modalOverlay) {
    modalOverlay.addEventListener('click', (e) => {
      if (e.target === modalOverlay) {
        closeModal();
      }
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalOverlay && modalOverlay.classList.contains('open')) {
      closeModal();
    }
  });

  // Attach modal trigger buttons
  document.querySelectorAll('[data-modal-target]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const title = btn.getAttribute('data-modal-title') || 'Preview';
      const url = btn.getAttribute('data-modal-target');
      openModal(title, url);
    });
  });

  // 5. Archive Category Filtering
  const filterButtons = document.querySelectorAll('.archive-filter-btn');
  const archiveRows = document.querySelectorAll('.archive-table tbody tr');

  filterButtons.forEach(button => {
    button.addEventListener('click', () => {
      filterButtons.forEach(btn => btn.classList.remove('active'));
      button.classList.add('active');

      const filter = button.getAttribute('data-filter');

      archiveRows.forEach(row => {
        const category = row.getAttribute('data-category');
        if (filter === 'all' || category === filter) {
          row.style.display = '';
        } else {
          row.style.display = 'none';
        }
      });
    });
  });

  // 6. Subtle Scroll Reveal Animations using IntersectionObserver
  const revealElements = document.querySelectorAll('.reveal-on-scroll');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          observer.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.1,
      rootMargin: '0px 0px -40px 0px'
    });

    revealElements.forEach(el => observer.observe(el));
  } else {
    revealElements.forEach(el => el.classList.add('is-revealed'));
  }
});
