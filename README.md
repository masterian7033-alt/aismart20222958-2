# AI SMART WORKS — 박지원 개인 포트폴리오 웹사이트

본 저장소는 한림대학교 경영학과 **박지원(PARK JIWON)**의 **AI Smart Work** 실무 프로젝트 포트폴리오 웹사이트 배포 소스코드입니다.

---

## 1. 프로젝트 개요
- **웹사이트명:** AI SMART WORKS (PARK JIWON PORTFOLIO)
- **제작 대상:** 박지원 (한림대학교 경영학과)
- **핵심 프로젝트:** 쿠팡 와우(WOW) 멤버십 고객 이탈 방지 및 수익성 개선 전략
- **기술 스택:** Semantic HTML5, Vanilla CSS3 (Dark Premium Theme), Vanilla JavaScript (ES6+)
- **디자인 콘셉트:** Dark Premium / Minimal / Editorial (블랙 & 차콜 기반, 절제된 타이포그래피)

---

## 2. 주요 기능 및 구성
1. **HOME View:**
   - Hero 섹션: 정체성(AI SMART WORKS), 이름(PARK JIWON), 소속(HALLYM UNIVERSITY / BUSINESS ADMINISTRATION)
   - 대표 프로젝트(WOW MEMBERSHIP) 핵심 메트릭스 및 개요 프리뷰
2. **PROJECTS View:**
   - 와우 멤버십 프로젝트 종합 분석 (문제 정의, 데이터 개요, SHAP 분석, CLV 기반 예산 시뮬레이션)
   - 핵심 활용 도구 (Python 3.12, Scikit-learn, SHAP, K-Means & RFM)
   - 산출물 직접 연동:
     - 최종 보고서 Full PDF (브라우저 내 팝업 뷰어 및 다운로드)
     - 3D 인터랙티브 디지털 북 (고해상도 WebP, 3D 책장 넘김 효과)
     - 인터랙티브 모션 브리프 데크 (도입/결론 애니메이션 및 음성 나레이션)
     - 원본 편집용 DOCX (17MB) 다운로드
3. **ARCHIVE View:**
   - 카테고리별 정제된 완성작 아카이브 (Reports, Digital/Web, Audio)
4. **글로벌 BGM 플레이어:**
   - 메인 트랙 `VERTIGO_V2` (최초 접속 시 자동 재생 금지, 수동 토글 재생, 싱글페이지 전환 중 연속 재생 유지)
   - 초경량 최적화 M4A(5.8MB) 우선 로드 및 원본 무손실 WAV(50MB) 폴백 지원
5. **접근성 및 성능:**
   - `prefers-reduced-motion` 모션 감쇠 미디어 쿼리 완벽 준수
   - 반응형 레이아웃 대응 (데스크톱 및 모바일 기본 열람 지원)
   - 학번 등 비공개 개인 식별 정보 원천 배제

---

## 3. 폴더 구조
```text
ai-smart-works/
├── index.html                     # 메인 애플리케이션 진입점
├── README.md                      # 프로젝트 안내서
├── projects/
│   └── wow-membership.html        # 프로젝트 직접 접근 리다이렉트
├── archive/
│   └── index.html                 # 아카이브 직접 접근 리다이렉트
├── assets/
│   ├── css/
│   │   ├── style.css              # 메인 다크 프리미엄 테마 스타일
│   │   └── responsive.css         # 반응형 미디어 쿼리
│   ├── js/
│   │   └── main.js                # 네비게이션, 오디오 플레이어, 모달 제어
│   ├── audio/
│   │   ├── VERTIGO_V2.m4a         # 최적화 배경음악
│   │   └── VERTIGO_V2.wav         # 원본 고음질 배경음악
│   ├── documents/
│   │   ├── wow_membership_strategy_report.pdf   # 19p 최종 보고서 PDF
│   │   └── wow_membership_strategy_report.docx  # 원본 워드 문서
│   └── images/
│       ├── wow_membership_cover_vertical.png    # 원본 고해상도 세로 커버
│       └── preview/               # 보고서 핵심 차트 및 섹션 프리뷰 이미지
└── embeds/
    ├── ebook/                     # 3D 인터랙티브 E-Book 전체 엔진
    ├── motion_intro.html          # 전략 브리프 도입부 인터랙티브 데크
    └── motion_conclusion.html     # 전략 브리프 결론부 인터랙티브 데크
```

---

## 4. GitHub 비공개(Private) 저장소 업로드 가이드
1. GitHub(https://github.com)에 로그인 후 우측 상단의 **[New repository]**를 클릭합니다.
2. **Repository name**에 `ai-smart-works` (또는 원하는 이름)을 입력합니다.
3. **공개 범위(Visibility)**를 반드시 **Private**으로 선택합니다.
4. 배포 폴더(또는 제공된 ZIP의 압축 해제 내용)를 Git으로 커밋하고 푸시합니다:
   ```bash
   git init
   git add .
   git commit -m "feat: complete AI SMART WORKS portfolio website"
   git branch -M main
   git remote add origin <사용자_깃허브_레포지토리_URL>
   git push -u origin main
   ```

---

## 5. Netlify 배포 연동 가이드
1. Netlify(https://www.netlify.com)에 로그인합니다.
2. **[Add new site]** → **[Import an existing project]**를 선택합니다.
3. Git 공급자로 **GitHub**을 선택하고, 앞서 생성한 Private 저장소(`ai-smart-works`)를 선택합니다.
4. 배포 설정(Build settings)을 확인합니다:
   - **Base directory:** (비워둠 - 루트 디렉터리)
   - **Build command:** (정적 사이트이므로 비워둠)
   - **Publish directory:** `.` 또는 비워둠 (루트에 `index.html` 위치)
5. **[Deploy site]** 버튼을 클릭합니다.
6. 수 초 내에 배포가 완료되며, 제공되는 무료 도메인(`https://<random-name>.netlify.app`)을 통해 즉시 전 세계에 공개 배포됩니다.
