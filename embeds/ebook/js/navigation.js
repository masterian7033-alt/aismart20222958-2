/**
 * Navigation & Interactive Controls
 * - Table of Contents Sidebar
 * - Page Number Direct Input & Slider
 * - Zoom & Pan Engine for dense charts & tables
 * - Audio toggle & Fullscreen toggle
 */

class BookNavigation {
    constructor(bookEngine, options = {}) {
        this.book = bookEngine;
        this.options = Object.assign({
            tocData: [
                { title: '표지 (Cover)', page: 0, desc: '전략 보고서 표지' },
                { title: '경영진 요약 (Executive Summary)', page: 1, desc: '핵심 결론, Lift@10%, 예산 배분 요약' },
                { title: '목차 (Table of Contents)', page: 3, desc: '주요 장 구성 및 세부 목차' },
                { title: '1. 문제 정의 및 데이터 개요', page: 4, desc: '이해관계자 관점, 데이터 품질 검증, 분석 설계' },
                { title: '2. 고객 세분화: RFM 및 K-means', page: 7, desc: 'RFM 6개 세그먼트, K-means 군집 분석' },
                { title: '3. 해지 예측 및 SHAP 분석', page: 10, desc: '로지스틱·부스팅 비교, 상위 10% 고위험군, SHAP' },
                { title: '4. 쿠폰 및 배송 지연 분석', page: 15, desc: '쿠폰 효과 한계, 배송 지연 오즈비 1.45' },
                { title: '5. 고객 페르소나 및 유지 전략', page: 18, desc: '4대 페르소나, 3대 유지 전략, 푸시 메시지' },
                { title: '6. CLV 예산 배분 및 실행 계획', page: 21, desc: 'CLV 추정, 가상 예산 13백만원 배분, A/B 테스트' },
                { title: '7. 결론 및 분석 한계', page: 24, desc: '경영진 의사결정 표, 결론, 분석의 한계' },
                { title: '참고문헌 및 부록', page: 25, desc: 'APA 참고문헌, 주요 변수 정의, 핵심 분석 코드' }
            ]
        }, options);

        // Zoom state
        this.zoomLevel = 1.0;
        this.maxZoom = 2.4;
        this.minZoom = 1.0;
        this.panX = 0;
        this.panY = 0;
        this.isPanning = false;
        this.panStartX = 0;
        this.panStartY = 0;

        this.initUI();
        this.bindEvents();
    }

    initUI() {
        this.tocDrawer = document.getElementById('toc-drawer');
        this.tocList = document.getElementById('toc-list');
        this.currentPageLabel = document.getElementById('current-page-label');
        this.pageProgress = document.getElementById('page-progress-bar');
        this.pageInput = document.getElementById('page-number-input');
        this.soundBtn = document.getElementById('btn-sound-toggle');
        this.zoomInBtn = document.getElementById('btn-zoom-in');
        this.zoomOutBtn = document.getElementById('btn-zoom-out');
        this.zoomResetBtn = document.getElementById('btn-zoom-reset');
        this.fullscreenBtn = document.getElementById('btn-fullscreen');
        this.bookViewport = document.querySelector('.flipbook-viewport');

        this.renderTOC();
    }

    renderTOC() {
        this.tocList.innerHTML = '';
        this.options.tocData.forEach((item) => {
            const li = document.createElement('li');
            li.className = 'toc-item';
            li.dataset.page = item.page;

            li.innerHTML = `
                <div class="toc-item-header">
                    <span class="toc-title">${item.title}</span>
                    <span class="toc-badge">p.${item.page + 1}</span>
                </div>
                <div class="toc-desc">${item.desc}</div>
            `;

            li.addEventListener('click', () => {
                this.book.flipToPage(item.page);
                this.closeTOC();
            });

            this.tocList.appendChild(li);
        });
    }

    bindEvents() {
        // TOC Toggle
        const tocToggleBtn = document.getElementById('btn-toc-toggle');
        const tocCloseBtn = document.getElementById('btn-toc-close');

        if (tocToggleBtn) {
            tocToggleBtn.addEventListener('click', () => this.toggleTOC());
        }
        if (tocCloseBtn) {
            tocCloseBtn.addEventListener('click', () => this.closeTOC());
        }

        // Prev / Next bottom buttons
        document.getElementById('btn-prev').addEventListener('click', () => this.book.flipPrev());
        document.getElementById('btn-next').addEventListener('click', () => this.book.flipNext());

        // Page number direct input
        if (this.pageInput) {
            this.pageInput.addEventListener('change', (e) => {
                let target = parseInt(e.target.value, 10);
                if (!isNaN(target) && target >= 1 && target <= this.book.totalPages) {
                    this.book.flipToPage(target - 1);
                } else {
                    e.target.value = this.book.currentPage + 1;
                }
            });
        }

        // Sound toggle
        if (this.soundBtn) {
            this.soundBtn.addEventListener('click', () => {
                const nextState = !this.book.options.soundEnabled;
                this.book.setSoundEnabled(nextState);
                this.soundBtn.classList.toggle('active', nextState);
                this.soundBtn.setAttribute('title', nextState ? '효과음 켜짐 (클릭시 무음)' : '효과음 꺼짐 (클릭시 켬)');
                const label = this.soundBtn.querySelector('.btn-label');
                if (label) label.textContent = nextState ? '효과음 ON' : '효과음 OFF';
            });
        }

        // Zoom controls
        if (this.zoomInBtn) {
            this.zoomInBtn.addEventListener('click', () => this.adjustZoom(0.35));
        }
        if (this.zoomOutBtn) {
            this.zoomOutBtn.addEventListener('click', () => this.adjustZoom(-0.35));
        }
        if (this.zoomResetBtn) {
            this.zoomResetBtn.addEventListener('click', () => this.resetZoom());
        }

        // Pan with mouse when zoomed
        this.bookViewport.addEventListener('mousedown', (e) => {
            if (this.zoomLevel > 1.0) {
                this.isPanning = true;
                this.panStartX = e.clientX - this.panX;
                this.panStartY = e.clientY - this.panY;
                this.bookViewport.style.cursor = 'grabbing';
            }
        });

        window.addEventListener('mousemove', (e) => {
            if (this.isPanning && this.zoomLevel > 1.0) {
                this.panX = e.clientX - this.panStartX;
                this.panY = e.clientY - this.panStartY;
                this.applyZoomTransform();
            }
        });

        window.addEventListener('mouseup', () => {
            if (this.isPanning) {
                this.isPanning = false;
                this.bookViewport.style.cursor = this.zoomLevel > 1.0 ? 'grab' : 'default';
            }
        });

        // Fullscreen Toggle
        if (this.fullscreenBtn) {
            this.fullscreenBtn.addEventListener('click', () => {
                if (!document.fullscreenElement) {
                    document.documentElement.requestFullscreen().catch(() => {});
                    this.fullscreenBtn.querySelector('.btn-label').textContent = '화면 복귀';
                } else {
                    document.exitFullscreen().catch(() => {});
                    this.fullscreenBtn.querySelector('.btn-label').textContent = '전체 화면';
                }
            });
        }
    }

    toggleTOC() {
        if (this.tocDrawer) {
            this.tocDrawer.classList.toggle('open');
        }
    }

    closeTOC() {
        if (this.tocDrawer) {
            this.tocDrawer.classList.remove('open');
        }
    }

    adjustZoom(delta) {
        let newZoom = this.zoomLevel + delta;
        newZoom = Math.max(this.minZoom, Math.min(this.maxZoom, newZoom));
        this.zoomLevel = Math.round(newZoom * 100) / 100;

        if (this.zoomLevel === 1.0) {
            this.panX = 0;
            this.panY = 0;
            document.body.classList.remove('is-zoomed');
            this.bookViewport.style.cursor = 'default';
        } else {
            document.body.classList.add('is-zoomed');
            this.bookViewport.style.cursor = 'grab';
        }

        this.applyZoomTransform();
    }

    resetZoom() {
        this.zoomLevel = 1.0;
        this.panX = 0;
        this.panY = 0;
        document.body.classList.remove('is-zoomed');
        this.bookViewport.style.cursor = 'default';
        this.applyZoomTransform();
    }

    applyZoomTransform() {
        const bookElem = this.book.bookElem;
        if (!bookElem) return;

        if (this.zoomLevel === 1.0) {
            bookElem.style.transform = '';
        } else {
            bookElem.style.transform = `translate(${this.panX}px, ${this.panY}px) scale(${this.zoomLevel})`;
        }

        // Update zoom indicator label if present
        const zoomLabel = document.getElementById('zoom-level-text');
        if (zoomLabel) {
            zoomLabel.textContent = `${Math.round(this.zoomLevel * 100)}%`;
        }
    }

    /**
     * Called whenever page turns
     */
    onPageUpdate(data) {
        const current = data.currentPage;
        const total = data.totalPages;

        // Reset zoom on page turn for readability
        if (this.zoomLevel > 1.0) {
            this.resetZoom();
        }

        // Format label
        let displayStr = '';
        if (current === 0) {
            displayStr = `표지 (1 / ${total})`;
        } else if (current >= total) {
            displayStr = `뒷표지 (${total} / ${total})`;
        } else {
            const spread = data.spread;
            if (spread.left !== null && spread.right !== null) {
                displayStr = `p. ${spread.left + 1} - ${spread.right + 1} / ${total}`;
            } else if (spread.right !== null) {
                displayStr = `p. ${spread.right + 1} / ${total}`;
            } else {
                displayStr = `p. ${spread.left + 1} / ${total}`;
            }
        }

        if (this.currentPageLabel) {
            this.currentPageLabel.textContent = displayStr;
        }

        // Progress bar
        const progressPct = total > 1 ? ((current) / (total - 1)) * 100 : 0;
        if (this.pageProgress) {
            this.pageProgress.style.width = `${Math.min(100, Math.max(0, progressPct))}%`;
        }

        // Input sync
        if (this.pageInput) {
            this.pageInput.value = current + 1;
        }

        // Highlight TOC active item
        const tocItems = document.querySelectorAll('.toc-item');
        let activeIdx = 0;
        this.options.tocData.forEach((item, idx) => {
            if (current >= item.page) {
                activeIdx = idx;
            }
        });

        tocItems.forEach((li, idx) => {
            li.classList.toggle('active', idx === activeIdx);
        });
    }
}

window.BookNavigation = BookNavigation;
