/**
 * Main Application Entry Point
 * Orchestrates Book Engine, Navigation, and Lifecycle
 */

document.addEventListener('DOMContentLoaded', () => {
    // 1. Initialize FlipBook Engine
    const bookContainer = document.getElementById('book-viewport');
    
    const bookEngine = new window.FlipBookEngine(bookContainer, {
        width: 530,
        height: 750,
        duration: 800,
        soundEnabled: false, // Default is muted as requested
        soundSrc: 'assets/audio/page-flip.wav',
        onFlip: (data) => {
            if (window.appNavigation) {
                window.appNavigation.onPageUpdate(data);
            }
        }
    });

    // 2. Initialize Navigation System
    window.appNavigation = new window.BookNavigation(bookEngine);

    // Initial update
    window.appNavigation.onPageUpdate({
        currentPage: bookEngine.currentPage,
        totalPages: bookEngine.totalPages,
        spread: bookEngine.getCurrentSpread()
    });

    // 3. Intro Splash Interaction
    const introOverlay = document.getElementById('intro-overlay');
    const startReadingBtn = document.getElementById('btn-start-reading');

    if (startReadingBtn && introOverlay) {
        startReadingBtn.addEventListener('click', () => {
            introOverlay.classList.add('dismissed');
            // Auto open cover to first spread gently
            setTimeout(() => {
                bookEngine.flipNext();
            }, 300);
        });
    }

    // Direct click on cover to start
    const coverSlot = document.querySelector('.right-slot');
    if (coverSlot) {
        coverSlot.addEventListener('click', () => {
            if (introOverlay && !introOverlay.classList.contains('dismissed')) {
                introOverlay.classList.add('dismissed');
            }
        });
    }

    console.log("WOW Membership Strategy Report 3D E-Book Initialized Successfully!");
});
