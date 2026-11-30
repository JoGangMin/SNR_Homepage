# SNR Sound 홈페이지 시안

녹음·믹싱·마스터링 스튜디오 SNR Sound의 홈페이지 디자인 시안입니다.

- 최신 시안: `mockup/` (v3, 공식 로고 기반 흑백 테마). 여러 페이지로 나뉘어 있습니다.
  - 홈 `index.html`, 믹싱 `mixing.html`, 마스터링 `mastering.html`, 녹음 `recording.html`, 작업 `works.html`, 스튜디오 `studio.html`, 견적·문의 `contact.html`, 자주 묻는 질문 `faq.html`
  - 페이지는 `python3 mockup/build.py`로 만듭니다. 고칠 때는 `mockup/src/`(공통 틀 `layout.html`, 페이지 본문 `pages/`)를 고친 뒤 다시 만드세요. `mockup/*.html`을 직접 고치면 다음 빌드 때 덮어씌워집니다.
- 이전 시안: `mockup/v1.html`, `mockup/v2.html`
- 업체 기본 정보: `content/studio.json` (주소, 영업시간, 연락처, 링크. 네이버 플레이스 기준)
- 디자인 시스템: `design-system/` (토큰, CSS 부품, JS, 부품 카탈로그 `design-system/index.html`). 사용법은 `design-system/README.md`

주소·영업시간·전화·로고는 실제 정보입니다. 점선 밑줄로 표시된 숫자·이름·가격·작업 목록은 아직 자리 표시입니다.
