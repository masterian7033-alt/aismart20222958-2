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

  // 3. Floating BGM Player Controller (with Volume & Mute)
  const bgmAudio = document.getElementById('bgm-audio');
  const bgmContainer = document.querySelector('.floating-bgm-player');
  const bgmToggleBtn = document.getElementById('bgm-toggle-btn');
  const bgmStatusText = document.getElementById('bgm-status-text');
  const bgmVolumeSlider = document.getElementById('bgm-volume-slider');
  const bgmMuteBtn = document.getElementById('bgm-mute-btn');

  if (bgmAudio && bgmToggleBtn) {
    let lastVolume = 0.45;
    bgmAudio.volume = lastVolume;

    function updateVolumeUI(vol) {
      if (bgmVolumeSlider) {
        bgmVolumeSlider.value = vol;
      }
      if (bgmMuteBtn) {
        if (vol === 0 || bgmAudio.muted) {
          bgmMuteBtn.textContent = '🔇';
        } else if (vol < 0.5) {
          bgmMuteBtn.textContent = '🔉';
        } else {
          bgmMuteBtn.textContent = '🔊';
        }
      }
    }

    if (bgmVolumeSlider) {
      bgmVolumeSlider.addEventListener('input', (e) => {
        const vol = parseFloat(e.target.value);
        bgmAudio.muted = false;
        bgmAudio.volume = vol;
        if (vol > 0) {
          lastVolume = vol;
        }
        updateVolumeUI(vol);
      });
    }

    if (bgmMuteBtn) {
      bgmMuteBtn.addEventListener('click', () => {
        if (bgmAudio.muted || bgmAudio.volume === 0) {
          bgmAudio.muted = false;
          bgmAudio.volume = lastVolume > 0 ? lastVolume : 0.45;
        } else {
          lastVolume = bgmAudio.volume;
          bgmAudio.muted = true;
        }
        updateVolumeUI(bgmAudio.muted ? 0 : bgmAudio.volume);
      });
    }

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

  // 4. Modal Viewer for PDF, Motion HTML, Image & 3D E-Book
  const modalOverlay = document.getElementById('modal-overlay');
  const modalFrame = document.getElementById('modal-frame');
  const modalPdfBody = document.getElementById('modal-pdf-body');
  const modalPdfObject = document.getElementById('modal-pdf-object');
  const modalPdfPages = document.getElementById('modal-pdf-pages');
  const modalPdfToggleBtn = document.getElementById('modal-pdf-toggle-view');
  const modalPdfFallbackPagesBtn = document.getElementById('modal-pdf-fallback-pages');
  const modalPdfFallbackNewtab = document.getElementById('modal-pdf-fallback-newtab');
  const modalTitle = document.getElementById('modal-title');
  const modalOpenNewtab = document.getElementById('modal-open-newtab');
  const modalDownloadLink = document.getElementById('modal-download-link');
  const modalCloseBtn = document.getElementById('modal-close-btn');

  let pdfPagesRendered = false;
  let showingPdfPages = false;

  function renderPdfPages() {
    if (!modalPdfPages || pdfPagesRendered) return;
    const fragment = document.createDocumentFragment();
    for (let i = 1; i <= 18; i++) {
      const num = String(i).padStart(3, '0');
      const img = document.createElement('img');
      img.src = `embeds/ebook/assets/pages/page-${num}.webp`;
      img.alt = `와우 멤버십 전략 보고서 ${i}페이지`;
      img.loading = i <= 3 ? 'eager' : 'lazy';
      fragment.appendChild(img);
    }
    modalPdfPages.appendChild(fragment);
    pdfPagesRendered = true;
  }

  function setPdfViewMode(usePages) {
    showingPdfPages = usePages;
    if (!modalPdfObject || !modalPdfPages || !modalPdfToggleBtn) return;
    if (usePages) {
      renderPdfPages();
      modalPdfObject.style.display = 'none';
      modalPdfPages.classList.add('active');
      modalPdfToggleBtn.textContent = 'PDF 뷰어로 전환';
    } else {
      modalPdfObject.style.display = 'block';
      modalPdfPages.classList.remove('active');
      modalPdfToggleBtn.textContent = '고해상도 페이지로 보기 (1~18p)';
    }
  }

  if (modalPdfToggleBtn) {
    modalPdfToggleBtn.addEventListener('click', () => setPdfViewMode(!showingPdfPages));
  }
  if (modalPdfFallbackPagesBtn) {
    modalPdfFallbackPagesBtn.addEventListener('click', () => setPdfViewMode(true));
  }

  function openModal(title, url, type) {
    if (!modalOverlay || !modalFrame) return;
    modalTitle.textContent = title;

    const isPdf = type === 'pdf' || url.toLowerCase().endsWith('.pdf');
    const filename = url.split('/').pop() || 'download';

    if (modalOpenNewtab) {
      modalOpenNewtab.href = url;
      modalOpenNewtab.style.display = 'inline-flex';
    }
    if (modalDownloadLink) {
      if (isPdf || /\.(png|webp|jpg|jpeg|docx|wav|m4a)$/i.test(url)) {
        modalDownloadLink.href = url;
        modalDownloadLink.setAttribute('download', filename);
        modalDownloadLink.style.display = 'inline-flex';
      } else {
        modalDownloadLink.style.display = 'none';
      }
    }

    if (isPdf && modalPdfBody && modalPdfObject) {
      modalFrame.style.display = 'none';
      modalFrame.src = 'about:blank';
      modalPdfBody.classList.add('active');
      modalPdfObject.setAttribute('data', url);
      if (modalPdfFallbackNewtab) {
        modalPdfFallbackNewtab.href = url;
      }
      // On mobile screens, default to high-res page viewer because mobile browsers rarely render inline PDF objects
      const isMobile = window.matchMedia('(max-width: 768px)').matches;
      setPdfViewMode(isMobile);
    } else {
      if (modalPdfBody) modalPdfBody.classList.remove('active');
      if (modalPdfObject) modalPdfObject.setAttribute('data', '');
      modalFrame.style.display = 'block';
      modalFrame.src = url;
    }

    modalOverlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    if (!modalOverlay || !modalFrame) return;
    modalOverlay.classList.remove('open');
    modalFrame.src = 'about:blank';
    if (modalPdfBody) modalPdfBody.classList.remove('active');
    if (modalPdfObject) modalPdfObject.setAttribute('data', '');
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
      const type = btn.getAttribute('data-modal-type') || '';
      openModal(title, url, type);
    });
  });

  // 4.5 Reliable File Download Handler (prevents browser from opening PDF/PNG/WAV inline instead of downloading)
  document.querySelectorAll('a[download]').forEach(link => {
    link.addEventListener('click', async (e) => {
      const url = link.getAttribute('href');
      if (!url || url === '#') return;

      // Local file:// protocol cannot use fetch due to browser CORS; let native download attribute work
      if (window.location.protocol === 'file:') {
        return;
      }

      e.preventDefault();
      const filename = link.getAttribute('download') || url.split('/').pop() || 'file';
      const originalText = link.innerHTML;
      link.style.pointerEvents = 'none';
      link.innerHTML = '<span>다운로드 중...</span>';

      try {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const blob = await response.blob();
        const blobUrl = URL.createObjectURL(blob);
        const tempLink = document.createElement('a');
        tempLink.href = blobUrl;
        tempLink.download = filename;
        document.body.appendChild(tempLink);
        tempLink.click();
        document.body.removeChild(tempLink);
        setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
      } catch (err) {
        console.warn('Blob download fallback:', err);
        const fallback = document.createElement('a');
        fallback.href = url;
        fallback.download = filename;
        fallback.target = '_blank';
        document.body.appendChild(fallback);
        fallback.click();
        document.body.removeChild(fallback);
      } finally {
        link.style.pointerEvents = '';
        link.innerHTML = originalText;
      }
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

  // 5.5 PPT Visual Deck Part Tabs
  const pptTabButtons = document.querySelectorAll('.ppt-tab-btn');
  const pptPartBlocks = document.querySelectorAll('.ppt-part-block');

  pptTabButtons.forEach(button => {
    button.addEventListener('click', () => {
      pptTabButtons.forEach(btn => btn.classList.remove('active'));
      button.classList.add('active');

      const targetPart = button.getAttribute('data-ppt-tab');
      pptPartBlocks.forEach(block => {
        const partId = block.getAttribute('data-ppt-part');
        if (targetPart === 'all' || partId === targetPart) {
          block.classList.remove('is-hidden');
        } else {
          block.classList.add('is-hidden');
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
