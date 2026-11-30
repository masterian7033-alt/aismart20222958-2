/**
 * 3D Page Flip Engine (Self-contained, Pure Vanilla JS & CSS 3D Transforms)
 * Designed for High-End Interactive Business E-Books
 * Supports:
 * - Single-page Cover & Table of Contents mode
 * - Realistic 3D dual-page spread (양면 펼침) mode
 * - 3D spine curvature, page thickness, paper shadows, specular lighting
 * - Mouse drag-to-flip, edge peel preview, click to turn
 * - Keyboard navigation (Left/Right arrows)
 * - State management & debounced animations
 */

class FlipBookEngine {
    constructor(container, options = {}) {
        this.container = typeof container === 'string' ? document.querySelector(container) : container;
        this.options = Object.assign({
            width: 595,
            height: 842,
            duration: 850, // slow, luxurious turning speed
            autoSize: true,
            onFlip: () => {},
            onStateChange: () => {},
            soundEnabled: false,
            soundSrc: 'assets/audio/page-flip.wav'
        }, options);

        this.pages = [];
        this.totalPages = 0;
        this.currentPage = 0; // 0 = closed cover, 1 = Page 1 (alone or with TOC), etc.
        this.isAnimating = false;
        this.isDragging = false;
        this.dragStartX = 0;
        this.dragStartY = 0;
        this.dragCurrentX = 0;
        this.dragTargetPage = null;
        this.dragDirection = 0; // +1 = forward, -1 = backward

        // Audio setup
        this.audio = null;
        if (this.options.soundSrc) {
            this.audio = new Audio(this.options.soundSrc);
            this.audio.preload = 'auto';
        }

        this.init();
    }

    init() {
        this.container.classList.add('flipbook-viewport');
        this.bookElem = document.createElement('div');
        this.bookElem.className = 'flipbook-book';
        this.container.appendChild(this.bookElem);

        // Scan page elements
        const pageNodes = Array.from(this.container.querySelectorAll('.book-page-item'));
        this.totalPages = pageNodes.length;

        pageNodes.forEach((node, index) => {
            node.remove(); // detach from original container
            this.pages.push({
                index: index,
                elem: node,
                imgSrc: node.dataset.image,
                isCover: index === 0,
                isBackCover: index === this.totalPages - 1
            });
        });

        this.renderStructure();
        this.bindEvents();
        this.updateView(true);
    }

    renderStructure() {
        this.bookElem.innerHTML = `
            <div class="book-spine"></div>
            <div class="book-thickness-left"></div>
            <div class="book-thickness-right"></div>
            <div class="book-spread">
                <div class="book-page-slot left-slot" id="slot-left"></div>
                <div class="book-page-slot right-slot" id="slot-right"></div>
            </div>
            <div class="book-flipper-layer" id="flipper-layer"></div>
        `;

        this.slotLeft = this.bookElem.querySelector('#slot-left');
        this.slotRight = this.bookElem.querySelector('#slot-right');
        this.flipperLayer = this.bookElem.querySelector('#flipper-layer');
        this.spine = this.bookElem.querySelector('.book-spine');
        this.thickLeft = this.bookElem.querySelector('.book-thickness-left');
        this.thickRight = this.bookElem.querySelector('.book-thickness-right');
    }

    bindEvents() {
        // Keyboard navigation
        window.addEventListener('keydown', (e) => {
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
            if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') {
                e.preventDefault();
                this.flipNext();
            } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
                e.preventDefault();
                this.flipPrev();
            } else if (e.key === 'Home') {
                e.preventDefault();
                this.flipToPage(0);
            } else if (e.key === 'End') {
                e.preventDefault();
                this.flipToPage(this.totalPages - 1);
            }
        });

        // Click to turn on page halves
        this.slotLeft.addEventListener('click', (e) => {
            if (this.isDragging || this.isAnimating) return;
            this.flipPrev();
        });

        this.slotRight.addEventListener('click', (e) => {
            if (this.isDragging || this.isAnimating) return;
            this.flipNext();
        });

        // Mouse drag handling on the book
        this.bookElem.addEventListener('mousedown', (e) => {
            if (this.isAnimating) return;
            // Prevent drag when clicking controls or zooming
            if (e.target.closest('.no-drag') || document.body.classList.contains('is-zoomed')) return;
            this.startDrag(e);
        });

        window.addEventListener('mousemove', (e) => {
            if (this.isDragging) {
                this.onDrag(e);
            }
        });

        window.addEventListener('mouseup', (e) => {
            if (this.isDragging) {
                this.endDrag(e);
            }
        });
    }

    startDrag(e) {
        this.dragStartX = e.clientX;
        this.dragStartY = e.clientY;
        this.isDragging = false; // will become true if moved past threshold
    }

    onDrag(e) {
        const dx = e.clientX - this.dragStartX;
        const dy = e.clientY - this.dragStartY;

        if (!this.isDragging && Math.abs(dx) > 15) {
            this.isDragging = true;
            this.dragDirection = dx < 0 ? 1 : -1; // dx < 0 means dragging left -> flip next
        }
    }

    endDrag(e) {
        if (this.isDragging) {
            const dx = e.clientX - this.dragStartX;
            if (dx < -40) {
                this.flipNext();
            } else if (dx > 40) {
                this.flipPrev();
            }
            setTimeout(() => { this.isDragging = false; }, 50);
        }
    }

    playSound() {
        if (!this.options.soundEnabled || !this.audio) return;
        try {
            this.audio.currentTime = 0;
            const playPromise = this.audio.play();
            if (playPromise !== undefined) {
                playPromise.catch(() => {});
            }
        } catch (err) {}
    }

    setSoundEnabled(enabled) {
        this.options.soundEnabled = !!enabled;
    }

    /**
     * Page Layout Logic:
     * - Page 0 (Index 0): Closed Cover (Single page right side, centered)
     * - Spread 1: Left = Page 1 (Cover back/blank), Right = Page 2 (Executive Summary)
     * - Spread 2: Left = Page 2, Right = Page 3 (TOC)  [or standard facing pages]
     * In standard publication:
     * - Index 0 (Cover): Single right
     * - Index 1 (Exec Summary): Left
     * - Index 2 (TOC): Right
     * - Index 3 (Page 4): Left
     * - Index 4 (Page 5): Right ...
     * - Even Index i: Right page (or Left depending on spread pairing)
     */
    getCurrentSpread() {
        if (this.currentPage === 0) {
            return { mode: 'single-cover', left: null, right: 0 };
        }
        if (this.currentPage >= this.totalPages) {
            // Closed back cover
            return { mode: 'single-back', left: this.totalPages - 1, right: null };
        }

        // For pages 1..18, pair them as facing pages:
        // Page 1 is Left, Page 2 is Right (or 0-based: index 1 and index 2)
        let leftIdx, rightIdx;
        if (this.currentPage % 2 === 1) {
            leftIdx = this.currentPage;
            rightIdx = this.currentPage + 1 < this.totalPages ? this.currentPage + 1 : null;
        } else {
            leftIdx = this.currentPage - 1;
            rightIdx = this.currentPage;
        }

        return { mode: 'spread', left: leftIdx, right: rightIdx };
    }

    updateView(immediate = false) {
        const spread = this.getCurrentSpread();

        // Update classes on book element for styling
        this.bookElem.classList.remove('state-cover', 'state-spread', 'state-back');
        if (spread.mode === 'single-cover') {
            this.bookElem.classList.add('state-cover');
        } else if (spread.mode === 'single-back') {
            this.bookElem.classList.add('state-back');
        } else {
            this.bookElem.classList.add('state-spread');
        }

        // Render left slot
        this.renderSlot(this.slotLeft, spread.left, 'left');
        // Render right slot
        this.renderSlot(this.slotRight, spread.right, 'right');

        // Update physical edge thickness based on pages left & right
        this.updateBookThickness();

        // Trigger callback
        this.options.onFlip({
            currentPage: this.currentPage,
            totalPages: this.totalPages,
            spread: spread
        });
    }

    renderSlot(slotElem, pageIndex, side) {
        slotElem.innerHTML = '';
        if (pageIndex === null || pageIndex < 0 || pageIndex >= this.totalPages) {
            slotElem.style.display = 'none';
            return;
        }
        slotElem.style.display = 'block';

        const pageData = this.pages[pageIndex];
        const pageDiv = document.createElement('div');
        pageDiv.className = `page-surface page-${side} ${pageData.isCover ? 'is-cover' : ''}`;
        
        // Lazy/Optimized image rendering
        const img = document.createElement('img');
        img.className = 'page-image';
        img.src = pageData.imgSrc;
        img.alt = `보고서 페이지 ${pageIndex + 1}`;
        img.loading = 'eager';

        // Paper shadow / gradient overlay for realistic spine lighting
        const shadow = document.createElement('div');
        shadow.className = `page-lighting lighting-${side}`;

        // Page curl hint on corner
        const curlHint = document.createElement('div');
        curlHint.className = `corner-peel-hint peel-${side}`;

        pageDiv.appendChild(img);
        pageDiv.appendChild(shadow);
        pageDiv.appendChild(curlHint);
        slotElem.appendChild(pageDiv);
    }

    updateBookThickness() {
        const total = this.totalPages;
        const current = this.currentPage;

        const leftCount = current;
        const rightCount = total - current;

        // Dynamic 3D depth in pixels
        const leftDepth = Math.max(2, Math.min(22, (leftCount / total) * 22));
        const rightDepth = Math.max(2, Math.min(22, (rightCount / total) * 22));

        if (this.thickLeft) this.thickLeft.style.width = `${leftDepth}px`;
        if (this.thickRight) this.thickRight.style.width = `${rightDepth}px`;
    }

    /**
     * 3D Animated Flip
     */
    flipNext() {
        if (this.isAnimating) return;

        let targetPage;
        if (this.currentPage === 0) {
            targetPage = 1; // Open cover to first spread
        } else {
            targetPage = this.currentPage + 2;
            if (targetPage >= this.totalPages) {
                targetPage = this.totalPages; // Close to back cover or loop
            }
        }

        if (this.currentPage >= this.totalPages) {
            // Already at the end: gentle closing animation back to cover
            this.animateCloseToFront();
            return;
        }

        this.animateTurn(this.currentPage, targetPage, 'forward');
    }

    flipPrev() {
        if (this.isAnimating) return;
        if (this.currentPage === 0) return; // already at cover

        let targetPage;
        if (this.currentPage <= 2) {
            targetPage = 0; // Close to cover
        } else {
            targetPage = this.currentPage - 2;
        }

        this.animateTurn(this.currentPage, targetPage, 'backward');
    }

    flipToPage(targetPage) {
        if (this.isAnimating) return;
        targetPage = Math.max(0, Math.min(this.totalPages, targetPage));
        if (targetPage === this.currentPage) return;

        const direction = targetPage > this.currentPage ? 'forward' : 'backward';
        this.animateTurn(this.currentPage, targetPage, direction);
    }

    animateTurn(fromPage, toPage, direction) {
        this.isAnimating = true;
        this.playSound();

        const flipper = document.createElement('div');
        flipper.className = `flipper-leaf flipper-${direction}`;

        // Get front & back page indices for the swinging leaf
        let frontIdx, backIdx;
        if (direction === 'forward') {
            // Turning from right to left:
            // Front of leaf is current right page; Back of leaf is the new left page
            frontIdx = fromPage === 0 ? 0 : (fromPage % 2 === 1 ? fromPage + 1 : fromPage);
            backIdx = toPage === this.totalPages ? null : (toPage % 2 === 1 ? toPage : toPage - 1);
        } else {
            // Turning from left to right:
            // Front of leaf is the new right page; Back of leaf is current left page
            backIdx = fromPage % 2 === 1 ? fromPage : fromPage - 1;
            frontIdx = toPage === 0 ? 0 : (toPage % 2 === 1 ? toPage + 1 : toPage);
        }

        const frontImg = (frontIdx !== null && frontIdx >= 0 && frontIdx < this.totalPages) ? this.pages[frontIdx].imgSrc : '';
        const backImg = (backIdx !== null && backIdx >= 0 && backIdx < this.totalPages) ? this.pages[backIdx].imgSrc : '';

        flipper.innerHTML = `
            <div class="flipper-face face-front">
                ${frontImg ? `<img src="${frontImg}" class="page-image">` : '<div class="blank-page"></div>'}
                <div class="flipper-shading shade-front"></div>
            </div>
            <div class="flipper-face face-back">
                ${backImg ? `<img src="${backImg}" class="page-image">` : '<div class="blank-page"></div>'}
                <div class="flipper-shading shade-back"></div>
            </div>
        `;

        this.flipperLayer.innerHTML = '';
        this.flipperLayer.appendChild(flipper);

        // Advance underlying page logic slightly before animation ends for seamless spread
        requestAnimationFrame(() => {
            flipper.classList.add('turn-active');
        });

        setTimeout(() => {
            this.currentPage = toPage;
            this.updateView();
            this.flipperLayer.innerHTML = '';
            this.isAnimating = false;
        }, this.options.duration);
    }

    animateCloseToFront() {
        this.isAnimating = true;
        this.playSound();
        this.bookElem.classList.add('animating-close');

        setTimeout(() => {
            this.currentPage = 0;
            this.updateView();
            this.bookElem.classList.remove('animating-close');
            this.isAnimating = false;
        }, 900);
    }
}

window.FlipBookEngine = FlipBookEngine;
