# SNR Sound 디자인 시스템

공식 로고(흑백, 신호선 테두리, 굵은 이탤릭)에서 뽑은 토큰과 부품입니다. 홈페이지 시안 v3(`mockup/index.html`)는 이 폴더의 파일만으로 만들어져 있습니다.

- 부품 카탈로그: `design-system/index.html` (브라우저로 열기)
- 실제 페이지 예시: `mockup/index.html`

## 구성

```
design-system/
├─ snr.css               전체 불러오기(아래 4개를 @import)
├─ tokens/
│  ├─ tokens.json        ★ 원본. 색·글자·간격·기울기·움직임 값
│  ├─ tokens.css         자동 생성(직접 고치지 않음)
│  └─ build-tokens.mjs   json → css 변환(의존성 없음)
├─ css/
│  ├─ fonts.css          웹폰트 불러오기
│  ├─ base.css           리셋, 글자, 레이아웃(.page .section .split), 작은 클래스
│  └─ components.css     버튼, 신호선, 섹션 머리, 표, 플레이어 …
├─ js/
│  ├─ signal.js          신호선 그리기
│  ├─ nav.js             모바일 메뉴 열고 닫기(모든 페이지)
│  ├─ works-index.js     작업 색인(필터, 행 펼치기, 대표 커버)
│  ├─ ab-player.js       마스터링 전후 A/B 플레이어
│  ├─ noise-signal.js    홈 히어로: 잡음이 걷히고 로고 테두리가 남는 그림(원본 로고 좌표)
│  ├─ brief.js           견적 계산 + 의뢰서(문의 글 만들어 보내기)
│  └─ faq.js             #링크로 들어오면 자주 묻는 것 항목 열기
├─ assets/               로고. logo.svg(글자색을 따라감), logo-white.svg, logo-black.svg, logo-wordmark.svg(테두리 없이 글자만), 공식 PNG 2종
└─ index.html            부품 카탈로그
```

## 쓰는 법

```html
<link rel="stylesheet" href="/design-system/snr.css">
…
<script src="/design-system/js/signal.js"></script>
<script src="/design-system/js/nav.js"></script>
<script src="/design-system/js/works-index.js"></script>   <!-- 작업 색인이 있는 페이지만 -->
<script src="/design-system/js/ab-player.js"></script>     <!-- 플레이어가 있는 페이지만 -->
<script src="/design-system/js/brief.js"></script>         <!-- 견적이 있는 페이지만 -->
<script src="/design-system/js/faq.js"></script>           <!-- 자주 묻는 것이 있는 페이지만 -->
```

스크립트는 프레임워크 없는 일반 스크립트입니다. 불러오면 `data-snr="works"`, `data-snr="ab-player"`, `data-snr="brief"`, `.signal`을 찾아 스스로 붙습니다. 나중에 화면에 추가한 요소는 `new SNR.Works(el)`, `new SNR.ABPlayer(el)`, `new SNR.Brief(el)`, `SNR.signal.mount(svg)`로 붙입니다. ES 모듈이 아니어서 파일을 더블클릭해 열어도(`file://`) 동작합니다.

## 토큰 바꾸기

1. `tokens/tokens.json`을 고칩니다.
2. `node design-system/tokens/build-tokens.mjs`를 실행합니다.
3. `tokens.css`가 다시 만들어집니다.

`tokens.json`은 W3C Design Tokens 형식이라 나중에 Tailwind 설정, Figma 변수, 다른 빌드 도구로 옮길 때 그대로 씁니다.

### 색은 역할 이름으로

컴포넌트는 `--color-gray-700` 같은 원색 이름을 직접 쓰지 않고 역할 이름만 씁니다.

| 역할 | 어두운 지면(기본) | 흰 지면(`data-theme="light"`) | 용도 |
|---|---|---|---|
| `--bg` / `--fg` | 검정 / 흰색 | 흰색 / 검정 | 바탕, 글자 |
| `--fg-2` | gray-100 | gray-700 | 본문 보조 |
| `--fg-3` | gray-300 | gray-500 | 설명, 메타 |
| `--fg-4` | gray-500 | gray-300 | 힌트, 비활성, 신호선 기본색 |
| `--line` / `--line-strong` | gray-700 / 흰색 | gray-100 / 검정 | 행 구분선 / 머리선 |
| `--surface` | gray-800 | gray-050 | 사진·커버·지도 자리 |

섹션에 `data-theme="light"`를 달면 그 안의 모든 부품이 저절로 뒤집힙니다(시안의 녹음 섹션).

## 부품 목록

| 분류 | 클래스 | 메모 |
|---|---|---|
| 레이아웃 | `.page` `.section` `.section--flush` `.split` `.split--5-7` `.split--1-1` `.mt-s/m/l/xl` | 2단은 섹션마다 비율을 바꿔 씁니다. 인라인 style은 쓰지 않습니다 |
| 페이지 머리·끝 | `.page-intro` `.cta` `.cta__title` `.cta__desc` | 하위 페이지 맨 위, 모든 페이지 맨 끝 |
| 글자 | `.caption` `.t-latin` `.t-korean` `.lede` `.muted` `.soft` `.small` | 라틴 이탤릭은 한글에 쓰지 않습니다 |
| 링크·자리 | `.link` `.ph` | `.ph`(점선)는 공개 전에 하나도 남으면 안 됩니다 |
| 버튼 | `.btn` + `--primary` `--outline` `--naver` `--kakao` `--sm`, `.actions` | 1차 버튼은 화면에 하나 |
| 선택 | `.chips` `.chip` / `.toggle` / `.tabs` | 상태는 `aria-pressed` |
| 신호선 | `.signal` + `--strong` `--tall`, `data-peaks` `data-draw` | 섹션마다 피크 위치를 다르게 |
| 섹션 머리 | `.sec-head` `__big` `__kor` `__desc` | |
| 헤더·히어로 | `.site-header` `.hero` `.session-log` | 현재 페이지 메뉴에 `aria-current="page"` |
| 홈 히어로 | `.hero--full` `.logo-live` + `data-shape="logo"`(noise-signal.js) | 첫 화면을 꽉 채우고, 잡음이 걷히며 로고가 된다 |
| 큰 글자 메뉴 | `.word-menu` `__word` `__meta` | 홈 "하는 일". 줄에 올리면 기운 흰 띠로 뒤집힘 |
| 서비스 목록 | `.service-list` `__name` `__kor` `__desc` `__price` | 홈에서 서비스 페이지로 보내는 줄 목록 |
| 작업 | `.cover` `.cover-caption` `.works-index` `.works-index__search` | 행은 서버가 HTML로 그림(검색 노출). 검색은 제목·아티스트·`data-tags` |
| 표·목록 | `.kv` `.kv__price` `.kv--plain` `.rate-table` `.notes` `.steps` `.gear` | |
| 플레이어 | `.ab-player` | 아래 참고 |
| 입력 | `.field` `.field__label` `.input` `.fields` `.checks` `.stepper` | 상자 없이 아래 선 하나 |
| 견적·의뢰서 | `.brief` `__tips` `__steps` `__step` `__sum` `__total` `__send` | 아래 참고 |
| 자주 묻는 것 | `.faq` `.faq__item`(details) `.faq__body` | JS 없이 동작 |
| 사진·지도·인물 | `.photo-grid` `.map-embed` `.people` | 사진 칸은 6개 고정 배치 |
| 후기 | `.quote` `.quote--small` `.quote-list` | 별점은 쓰지 않습니다 |
| 문의·푸터 | `.contact__title` `.channels` `.site-footer` `.mobile-bar` | |

각 부품의 HTML은 `index.html`(카탈로그)과 `mockup/index.html`에서 복사해 씁니다.

## A/B 플레이어에 실제 음원 넣기

곡 버튼 하나가 곡 하나입니다.

```html
<button data-before="/audio/t1-before.mp3" data-after="/audio/t1-after.mp3"
        data-meta="K-Pop · 118 BPM">Title Track</button>
```

- 전과 후는 같은 길이, 같은 시작점으로 잘라 둡니다. 둘을 동시에 재생하고 소리 크기만 바꾸므로, 전환할 때 위치가 그대로 이어집니다.
- "음량 맞춰서 듣기"가 켜져 있으면 두 파일의 평균 음량(RMS)을 자동으로 같게 맞춥니다. 엔지니어가 측정한 LUFS 차이를 직접 넣으려면 `data-after-gain-db="-2.5"`처럼 적습니다.
- 파일은 30초 안팎의 하이라이트 구간, MP3 192kbps 정도면 충분합니다. 원본 WAV를 그대로 올리지 마세요.
- `data-before`와 `data-after`가 없으면 시안용 합성 음원으로 재생됩니다(`data-demo-bpm`, `data-demo-root`).
- 다른 사이트에서 파일을 가져오면 그 서버가 CORS를 허용해야 합니다.

## 견적과 의뢰서

아임웹 전문가 찾기의 "견적 예상하기 → 의뢰서 작성 → 의뢰" 흐름을 스튜디오에 맞게 옮긴 부품입니다.

- 금액표는 페이지 안의 `<script type="application/json" data-part="rates">`에 둡니다. 가격이 바뀌면 이것만 고칩니다. 실제 사이트에서는 관리자 화면 값으로 서버가 채웁니다.
- 마스터링 `bulk`는 몇 곡 이상일 때 곡당 금액, 옵션의 `rate`는 믹싱·마스터링 합계에 붙는 비율(급행 등)입니다.
- 보내기는 서버 없이 세 가지입니다. 카카오톡(내용을 복사한 뒤 채널 열기), 메일(본문을 채운 mailto), 복사. 문의 폼 서버가 생기면 `data-action`을 하나 더 만들어 `text()` 결과를 보내면 됩니다.
- 다른 페이지에서는 `contact.html?service=MIX`(여럿이면 `MIX,MST`)로 보내면 그 작업이 골라진 채로 열립니다. 같은 페이지 안이면 `data-brief-preset="MIX"`.
- 작업 색인도 `works.html?role=MIX`로 들어오면 그 역할이 골라져 있습니다.
- 화면에 나오는 금액은 "부터"입니다. 확정은 엔지니어가 합니다.

## 지켜야 할 규칙

카탈로그 첫 부분 "원칙"과 같습니다. 새 부품을 만들 때 먼저 확인합니다.

1. 색은 흑백과 회색만 씁니다. 브랜드색(카카오, 네이버)은 그 채널 버튼과 표시에만 씁니다.
2. 장식은 신호선 하나만 둡니다. 아이콘 타일, 그라데이션, 그림자, 글래스 효과는 쓰지 않습니다.
3. 기울기는 12도(`--shape-slant`) 하나로 통일하고, 둥근 모서리는 쓰지 않습니다.
4. 정보는 카드 격자가 아니라 선으로 나눈 목록과 표에 둡니다.
5. 움직임은 신호선이 한 번 그려지는 것과 색 전환까지만 씁니다. `prefers-reduced-motion`을 켜 둔 사용자에게는 움직임이 꺼집니다.
6. 카피는 슬로건 대신 사실로 씁니다. "다양한", "최고의", "~을 통해"는 쓰지 않습니다.

## 로고

- `assets/logo*.svg`는 공식 로고 파일(DE SPACE, 2021, AI/PDF)의 윤곽선을 그대로 옮긴 것입니다. 모양을 고치지 않습니다.
- 어두운 지면에는 `logo-white.svg`, 흰 지면에는 `logo-black.svg`를 씁니다. 지면에 따라 색이 저절로 바뀌어야 하면 `logo.svg` 내용을 HTML에 직접 넣습니다(`fill="currentColor"`).
- 공식 PNG(`logo-white.png`, `logo-black.png`, 4000×1144)는 SNS 공유 이미지나 메일처럼 SVG를 못 쓰는 곳에만 씁니다.
- 신호선(`signal.js`)의 피크 모양과 12도 기울기는 이 로고 좌표에서 잰 값입니다.

## 남은 일

- **웹폰트 직접 호스팅**: 지금은 Google Fonts와 jsDelivr CDN에서 받습니다. 운영할 때는 쓰는 글자만 남긴 woff2 파일로 바꿉니다.
- **영문 페이지**: 영문 본문 글꼴은 SUIT의 라틴 글자를 씁니다. 영문 페이지 시안을 만들 때 다시 확인합니다.
- **기술 스택이 정해지면** `snr.css`를 번들러로 하나로 합치고, JS 세 파일을 그 프레임워크의 컴포넌트로 감쌉니다. 클래스 이름과 토큰은 그대로 둡니다.
