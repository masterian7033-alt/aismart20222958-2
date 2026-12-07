/**
 * 3D Page Flip Engine (Self-contained, Pure Vanilla JS & CSS 3D Transforms)
 * Features:
 * - Multi-strip nested 3D curved paper-bend flip animation (60fps rAF)
 * - Seamless underlying page reveal & zero-flicker image preloading
 * - Rapid consecutive flip safety (cleanly finalizes in-flight turn)
 * - Realistic Web Audio API paper-friction sound with organic micro-variation & WAV fallback
 */

class PaperSoundEngine {
    constructor(fallbackSrc = 'assets/audio/page-flip.wav') {
        this.enabled = false;
        this.ctx = null;
        this.noiseBuffer = null;
        this.fallbackAudio = fallbackSrc ? new Audio(fallbackSrc) : null;
        if (this.fallbackAudio) {
            this.fallbackAudio.preload = 'auto';
            this.fallbackAudio.volume = 0.32;
        }
    }

    setEnabled(enabled) {
        this.enabled = !!enabled;
        if (this.enabled) {
            this.ensureContext();
        }
    }

    ensureContext() {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        if (!this.ctx) {
            this.ctx = new AudioCtx();
            this.noiseBuffer = this.createPinkNoiseBuffer(this.ctx, 1.2);
        }
        if (this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
        }
        return this.ctx;
    }

    /**
     * Generate warm pink-tinted noise buffer for natural paper grain
     */
    createPinkNoiseBuffer(ctx, durationSec) {
        const sampleRate = ctx.sampleRate;
        const length = Math.floor(sampleRate * durationSec);
        const buffer = ctx.createBuffer(1, length, sampleRate);
        const data = buffer.getChannelData(0);

        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < length; i++) {
            const white = Math.random() * 2 - 1;
            b0 = 0.99886 * b0 + white * 0.0555179;
            b1 = 0.99332 * b1 + white * 0.0750759;
            b2 = 0.96900 * b2 + white * 0.1538520;
            b3 = 0.86650 * b3 + white * 0.3104856;
            b4 = 0.55000 * b4 + white * 0.5329522;
            b5 = -0.7616 * b5 - white * 0.0168980;
            const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
            b6 = white * 0.115926;
            data[i] = Math.max(-1, Math.min(1, pink));
        }
        return buffer;
    }

    /**
     * Play a subtle, close-up paper turn friction sound
     * @param {'forward'|'backward'} direction
     */
    play(direction = 'forward') {
        if (!this.enabled) return;

        const ctx = this.ensureContext();
        if (!ctx || !this.noiseBuffer) {
            this.playFallback();
            return;
        }

        try {
            const now = ctx.currentTime;
            // Subtle organic variation per page turn
            const dur = 0.68 + Math.random() * 0.10;
            const pitchJitter = 0.90 + Math.random() * 0.20;
            const masterVol = 0.14 + Math.random() * 0.03;

            const masterGain = ctx.createGain();
            masterGain.gain.setValueAtTime(0.0001, now);
            masterGain.gain.linearRampToValueAtTime(masterVol, now + 0.06);
            masterGain.gain.setValueAtTime(masterVol * 0.92, now + dur * 0.45);
            masterGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

            // Gentle stereo movement matching page direction
            let outNode = masterGain;
            if (typeof ctx.createStereoPanner === 'function') {
                const panner = ctx.createStereoPanner();
                const startPan = direction === 'forward' ? 0.25 : -0.25;
                const endPan = -startPan;
                panner.pan.setValueAtTime(startPan, now);
                panner.pan.linearRampToValueAtTime(endPan, now + dur);
                masterGain.connect(panner);
                panner.connect(ctx.destination);
            } else {
                outNode.connect(ctx.destination);
            }

            // Layer 1: Warm paper body friction (low-mid sweep)
            const src1 = ctx.createBufferSource();
            src1.buffer = this.noiseBuffer;
            src1.playbackRate.value = 0.95 + Math.random() * 0.10;

            const bp1 = ctx.createBiquadFilter();
            bp1.type = 'bandpass';
            bp1.Q.value = 0.85;
            bp1.frequency.setValueAtTime(520 * pitchJitter, now);
            bp1.frequency.exponentialRampToValueAtTime(1050 * pitchJitter, now + dur * 0.35);
            bp1.frequency.exponentialRampToValueAtTime(460 * pitchJitter, now + dur);

            const gain1 = ctx.createGain();
            gain1.gain.setValueAtTime(0.001, now);
            gain1.gain.linearRampToValueAtTime(0.85, now + 0.07);
            gain1.gain.exponentialRampToValueAtTime(0.15, now + dur * 0.78);
            gain1.gain.linearRampToValueAtTime(0.001, now + dur);

            src1.connect(bp1);
            bp1.connect(gain1);
            gain1.connect(masterGain);

            // Layer 2: Soft paper fiber rustle (gentle high-mid texture, rolled off > 4.2kHz)
            const src2 = ctx.createBufferSource();
            src2.buffer = this.noiseBuffer;
            src2.playbackRate.value = 1.05 + Math.random() * 0.12;

            const bp2 = ctx.createBiquadFilter();
            bp2.type = 'bandpass';
            bp2.Q.value = 1.3;
            bp2.frequency.setValueAtTime(2100 * pitchJitter, now);
            bp2.frequency.exponentialRampToValueAtTime(2900 * pitchJitter, now + dur * 0.42);
            bp2.frequency.exponentialRampToValueAtTime(1650 * pitchJitter, now + dur);

            const lp = ctx.createBiquadFilter();
            lp.type = 'lowpass';
            lp.frequency.value = 4200;

            const gain2 = ctx.createGain();
            gain2.gain.setValueAtTime(0.001, now);
            gain2.gain.linearRampToValueAtTime(0.32, now + 0.10);
            gain2.gain.exponentialRampToValueAtTime(0.08, now + dur * 0.72);
            gain2.gain.linearRampToValueAtTime(0.001, now + dur);

            src2.connect(bp2);
            bp2.connect(lp);
            lp.connect(gain2);
            gain2.connect(masterGain);

            const offset = Math.random() * 0.2;
            src1.start(now, offset, dur + 0.05);
            src2.start(now, offset * 0.5, dur + 0.05);
        } catch (err) {
            this.playFallback();
        }
    }

    playFallback() {
        if (!this.fallbackAudio) return;
        try {
            this.fallbackAudio.currentTime = 0;
            const p = this.fallbackAudio.play();
            if (p !== undefined) p.catch(() => {});
        } catch (e) {}
    }
}

class FlipBookEngine {
    constructor(container, options = {}) {
        this.container = typeof container === 'string' ? document.querySelector(container) : container;
        this.options = Object.assign({
            width: 530,
            height: 750,
            duration: 760,
            numStrips: 10,
            autoSize: true,
            onFlip: () => {},
            onStateChange: () => {},
            soundEnabled: false,
            soundSrc: 'assets/audio/page-flip.wav'
        }, options);

        this.pages = [];
        this.totalPages = 0;
        this.currentPage = 0;
        this.isAnimating = false;
        this.pendingToPage = null;
        this.rafId = null;

        this.isDragging = false;
        this.dragStartX = 0;
        this.dragStartY = 0;
        this.dragDirection = 0;

        this.soundEngine = new PaperSoundEngine(this.options.soundSrc);
        this.soundEngine.setEnabled(this.options.soundEnabled);

        this.init();
    }

    init() {
        this.container.classList.add('flipbook-viewport');
        this.bookElem = document.createElement('div');
        this.bookElem.className = 'flipbook-book';
        this.container.appendChild(this.bookElem);

        const pageNodes = Array.from(this.container.querySelectorAll('.book-page-item'));
        this.totalPages = pageNodes.length;

        pageNodes.forEach((node, index) => {
            node.remove();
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
        this.preloadAllImages();
        this.updateView();
    }

    preloadAllImages() {
        this.pages.forEach((p, idx) => {
            const img = new Image();
            img.src = p.imgSrc;
            if (idx < 6 && typeof img.decode === 'function') {
                img.decode().catch(() => {});
            }
        });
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
            <div class="flip-cast-shadow" id="flip-cast-shadow"></div>
            <div class="book-flipper-layer" id="flipper-layer"></div>
        `;

        this.slotLeft = this.bookElem.querySelector('#slot-left');
        this.slotRight = this.bookElem.querySelector('#slot-right');
        this.flipperLayer = this.bookElem.querySelector('#flipper-layer');
        this.castShadow = this.bookElem.querySelector('#flip-cast-shadow');
        this.spine = this.bookElem.querySelector('.book-spine');
        this.thickLeft = this.bookElem.querySelector('.book-thickness-left');
        this.thickRight = this.bookElem.querySelector('.book-thickness-right');
    }

    bindEvents() {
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

        this.slotLeft.addEventListener('click', () => {
            if (this.isDragging) return;
            this.flipPrev();
        });

        this.slotRight.addEventListener('click', () => {
            if (this.isDragging) return;
            this.flipNext();
        });

        this.bookElem.addEventListener('mousedown', (e) => {
            if (e.target.closest('.no-drag') || document.body.classList.contains('is-zoomed')) return;
            this.startDrag(e);
        });

        window.addEventListener('mousemove', (e) => {
            if (this.dragStartX !== null) {
                this.onDrag(e);
            }
        });

        window.addEventListener('mouseup', (e) => {
            if (this.dragStartX !== null) {
                this.endDrag(e);
            }
        });
    }

    startDrag(e) {
        this.dragStartX = e.clientX;
        this.dragStartY = e.clientY;
        this.isDragging = false;
    }

    onDrag(e) {
        if (this.dragStartX === null) return;
        const dx = e.clientX - this.dragStartX;
        if (!this.isDragging && Math.abs(dx) > 15) {
            this.isDragging = true;
            this.dragDirection = dx < 0 ? 1 : -1;
        }
    }

    endDrag(e) {
        if (this.isDragging && this.dragStartX !== null) {
            const dx = e.clientX - this.dragStartX;
            if (dx < -40) {
                this.flipNext();
            } else if (dx > 40) {
                this.flipPrev();
            }
            setTimeout(() => { this.isDragging = false; }, 50);
        }
        this.dragStartX = null;
        this.dragStartY = null;
    }

    playSound(direction = 'forward') {
        this.soundEngine.play(direction);
    }

    setSoundEnabled(enabled) {
        this.options.soundEnabled = !!enabled;
        this.soundEngine.setEnabled(this.options.soundEnabled);
    }

    getSpreadForPage(pageNum) {
        if (pageNum === 0) {
            return { mode: 'single-cover', left: null, right: 0 };
        }
        if (pageNum >= this.totalPages) {
            return { mode: 'single-back', left: this.totalPages - 1, right: null };
        }

        let leftIdx, rightIdx;
        if (pageNum % 2 === 1) {
            leftIdx = pageNum;
            rightIdx = pageNum + 1 < this.totalPages ? pageNum + 1 : null;
        } else {
            leftIdx = pageNum - 1;
            rightIdx = pageNum;
        }

        // When totalPages is even and we are on the final single left page
        if (rightIdx === null && leftIdx === this.totalPages - 1) {
            return { mode: 'single-back', left: leftIdx, right: null };
        }

        return { mode: 'spread', left: leftIdx, right: rightIdx };
    }

    getCurrentSpread() {
        return this.getSpreadForPage(this.currentPage);
    }

    updateView() {
        const spread = this.getCurrentSpread();

        this.bookElem.classList.remove('state-cover', 'state-spread', 'state-back');
        if (spread.mode === 'single-cover') {
            this.bookElem.classList.add('state-cover');
        } else if (spread.mode === 'single-back') {
            this.bookElem.classList.add('state-back');
        } else {
            this.bookElem.classList.add('state-spread');
        }

        this.renderSlot(this.slotLeft, spread.left, 'left');
        this.renderSlot(this.slotRight, spread.right, 'right');
        this.updateBookThickness(this.currentPage);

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

        const img = document.createElement('img');
        img.className = 'page-image';
        img.src = pageData.imgSrc;
        img.alt = `보고서 페이지 ${pageIndex + 1}`;
        img.loading = 'eager';

        const shadow = document.createElement('div');
        shadow.className = `page-lighting lighting-${side}`;

        const curlHint = document.createElement('div');
        curlHint.className = `corner-peel-hint peel-${side}`;

        pageDiv.appendChild(img);
        pageDiv.appendChild(shadow);
        pageDiv.appendChild(curlHint);
        slotElem.appendChild(pageDiv);
    }

    updateBookThickness(pageNum = this.currentPage) {
        const total = this.totalPages;
        const leftCount = pageNum;
        const rightCount = total - pageNum;

        const leftDepth = Math.max(2, Math.min(22, (leftCount / total) * 22));
        const rightDepth = Math.max(2, Math.min(22, (rightCount / total) * 22));

        if (this.thickLeft) this.thickLeft.style.width = `${leftDepth}px`;
        if (this.thickRight) this.thickRight.style.width = `${rightDepth}px`;
    }

    /**
     * Cleanly finalize any in-progress animation so rapid consecutive turns never collide
     */
    finishCurrentAnimation() {
        if (!this.isAnimating) return;
        if (this.rafId !== null) {
            cancelAnimationFrame(this.rafId);
            this.rafId = null;
        }
        if (this.pendingToPage !== null) {
            this.currentPage = this.pendingToPage;
            this.pendingToPage = null;
        }
        this.flipperLayer.innerHTML = '';
        if (this.castShadow) {
            this.castShadow.style.opacity = '0';
        }
        this.updateView();
        this.isAnimating = false;
    }

    flipNext() {
        if (this.isAnimating) {
            this.finishCurrentAnimation();
        }

        const currentSpread = this.getCurrentSpread();
        // If we're on the last page (single-back or right === null), close gently to cover
        if (currentSpread.mode === 'single-back' || this.currentPage >= this.totalPages - 1) {
            this.animateTurn(this.currentPage, 0, 'backward');
            return;
        }

        let targetPage;
        if (this.currentPage === 0) {
            targetPage = 1;
        } else {
            targetPage = Math.min(this.totalPages - 1, this.currentPage + 2);
        }

        this.animateTurn(this.currentPage, targetPage, 'forward');
    }

    flipPrev() {
        if (this.isAnimating) {
            this.finishCurrentAnimation();
        }
        if (this.currentPage === 0) return;

        let targetPage;
        if (this.currentPage <= 2) {
            targetPage = 0;
        } else {
            targetPage = this.currentPage - 2;
        }

        this.animateTurn(this.currentPage, targetPage, 'backward');
    }

    flipToPage(targetPage) {
        if (this.isAnimating) {
            this.finishCurrentAnimation();
        }
        targetPage = Math.max(0, Math.min(this.totalPages - 1, targetPage));
        if (targetPage === this.currentPage) return;

        // Normalize targetPage to spread anchor
        const direction = targetPage > this.currentPage ? 'forward' : 'backward';
        this.animateTurn(this.currentPage, targetPage, direction);
    }

    /**
     * Build nested hinged 3D paper strips for realistic curved page turning
     */
    buildCurvedLeaf(direction, frontImg, backImg) {
        const N = this.options.numStrips;
        const leaf = document.createElement('div');
        leaf.className = `flipper-leaf flipper-${direction}`;

        const strips = [];
        let parent = leaf;

        for (let i = 0; i < N; i++) {
            const strip = document.createElement('div');
            strip.className = `flip-strip ${i === 0 ? 'flip-strip-root' : 'flip-strip-child'}`;

            // Front face
            const faceFront = document.createElement('div');
            faceFront.className = 'strip-face face-front';
            if (frontImg) {
                const imgF = document.createElement('img');
                imgF.src = frontImg;
                imgF.className = 'strip-img';
                imgF.style.width = `${N * 100}%`;
                const offsetIdx = direction === 'forward' ? i : (N - 1 - i);
                imgF.style.left = `-${offsetIdx * 100}%`;
                faceFront.appendChild(imgF);
            } else {
                faceFront.innerHTML = '<div class="blank-page"></div>';
            }
            const shadeF = document.createElement('div');
            shadeF.className = 'strip-shading';
            faceFront.appendChild(shadeF);

            // Back face
            const faceBack = document.createElement('div');
            faceBack.className = 'strip-face face-back';
            if (backImg) {
                const imgB = document.createElement('img');
                imgB.src = backImg;
                imgB.className = 'strip-img';
                imgB.style.width = `${N * 100}%`;
                const offsetIdx = direction === 'forward' ? (N - 1 - i) : i;
                imgB.style.left = `-${offsetIdx * 100}%`;
                faceBack.appendChild(imgB);
            } else {
                faceBack.innerHTML = '<div class="blank-page"></div>';
            }
            const shadeB = document.createElement('div');
            shadeB.className = 'strip-shading';
            faceBack.appendChild(shadeB);

            strip.appendChild(faceFront);
            strip.appendChild(faceBack);
            parent.appendChild(strip);

            strips.push({ elem: strip, shadeF, shadeB });
            parent = strip;
        }

        return { leaf, strips };
    }

    animateTurn(fromPage, toPage, direction) {
        this.isAnimating = true;
        this.pendingToPage = toPage;

        const fromSpread = this.getSpreadForPage(fromPage);
        const toSpread = this.getSpreadForPage(toPage);

        // Determine images on front and back of the swinging leaf
        let frontIdx = null;
        let backIdx = null;
        if (direction === 'forward') {
            frontIdx = fromSpread.right;
            backIdx = toSpread.left;
        } else {
            frontIdx = fromSpread.left;
            backIdx = toSpread.right;
        }

        const frontImg = (frontIdx !== null && frontIdx >= 0 && frontIdx < this.totalPages) ? this.pages[frontIdx].imgSrc : '';
        const backImg = (backIdx !== null && backIdx >= 0 && backIdx < this.totalPages) ? this.pages[backIdx].imgSrc : '';

        // 1. Update book state class for smooth cover/spread centering
        this.bookElem.classList.remove('state-cover', 'state-spread', 'state-back');
        if (toSpread.mode === 'single-cover') {
            this.bookElem.classList.add('state-cover');
        } else if (toSpread.mode === 'single-back') {
            this.bookElem.classList.add('state-back');
        } else {
            this.bookElem.classList.add('state-spread');
        }

        // 2. Immediately reveal the destination page underneath the lifting side!
        if (direction === 'forward') {
            this.renderSlot(this.slotRight, toSpread.right, 'right');
            this.renderSlot(this.slotLeft, fromSpread.left, 'left');
            if (this.castShadow) {
                this.castShadow.className = 'flip-cast-shadow cast-right';
            }
        } else {
            this.renderSlot(this.slotLeft, toSpread.left, 'left');
            this.renderSlot(this.slotRight, fromSpread.right, 'right');
            if (this.castShadow) {
                this.castShadow.className = 'flip-cast-shadow cast-left';
            }
        }

        // 3. Build curved multi-strip leaf
        const { leaf, strips } = this.buildCurvedLeaf(direction, frontImg, backImg);
        this.flipperLayer.innerHTML = '';
        this.flipperLayer.appendChild(leaf);

        // 4. Trigger synchronized paper sound
        this.playSound(direction);

        // 5. Animate at 60fps with natural paper bend & shading
        const duration = this.options.duration;
        const startTime = performance.now();
        const dirSign = direction === 'forward' ? -1 : 1;
        const N = strips.length;

        const easeInOutQuart = (t) => t < 0.5
            ? 8 * t * t * t * t
            : 1 - Math.pow(-2 * t + 2, 4) / 2;

        const step = (now) => {
            const elapsed = now - startTime;
            const rawT = Math.min(1, elapsed / duration);
            const eased = easeInOutQuart(rawT);

            // Base spine rotation: 0 -> -180deg (forward) or 0 -> +180deg (backward)
            const spineAngle = dirSign * 180 * eased;

            // Paper curvature: outer strips lag behind the spine during mid-turn, then unfurl flat
            const bell = Math.sin(Math.PI * rawT);
            const curlEnvelope = bell * (1 - 0.15 * rawT);

            let accumAngle = spineAngle;
            for (let i = 0; i < N; i++) {
                let localAngle;
                if (i === 0) {
                    localAngle = spineAngle;
                } else {
                    // Counter-bend so outer edge trails naturally behind spine
                    const bendPerStrip = -dirSign * curlEnvelope * (2.6 + i * 0.45);
                    localAngle = bendPerStrip;
                    accumAngle += bendPerStrip;
                }

                strips[i].elem.style.transform = `rotateY(${localAngle.toFixed(2)}deg)`;

                // Dynamic cylindrical paper shading based on strip angle
                const rad = (accumAngle * Math.PI) / 180;
                const shadowIntensity = Math.abs(Math.sin(rad)) * 0.24;
                const spineCrease = Math.max(0, 1 - i / 4) * 0.14 * (1 - bell * 0.5);

                strips[i].shadeF.style.background = `rgba(0, 0, 0, ${(shadowIntensity + spineCrease).toFixed(3)})`;
                strips[i].shadeB.style.background = `rgba(0, 0, 0, ${(shadowIntensity + spineCrease).toFixed(3)})`;
            }

            if (this.castShadow) {
                this.castShadow.style.opacity = (bell * 0.85).toFixed(3);
            }

            if (rawT < 1) {
                this.rafId = requestAnimationFrame(step);
            } else {
                this.rafId = null;
                this.currentPage = toPage;
                this.pendingToPage = null;
                this.flipperLayer.innerHTML = '';
                if (this.castShadow) {
                    this.castShadow.style.opacity = '0';
                }
                this.updateView();
                this.isAnimating = false;
            }
        };

        this.rafId = requestAnimationFrame(step);
    }
}

window.FlipBookEngine = FlipBookEngine;
