// 고객 동선 점검 (Playwright)
//   설치: cd tools/flow-audit && npm install      (playwright-core만 받는다. 브라우저는 컴퓨터에 깔린 Chrome을 쓴다)
//   실행: node tools/flow-audit/audit.js .  > flow.json   (저장소 최상위에서)
//   - pages: 페이지마다 길이(화면 수), 첫 견적·예약 버튼 위치, 첫 가격 위치, 휴대폰에서 누르기 작은 곳(40px 미만), href="#" 링크
//   - journeys: 고객 시나리오를 실제로 눌러 가며 누른 횟수와 스크롤한 화면 수
//   - mobileMenu: 휴대폰 메뉴를 열었을 때 항목

const { chromium } = require("playwright-core");
const path = require("path");
const ROOT = "file://" + path.resolve(process.argv[2] || ".") + "/mockup/";
const PAGES = ["index", "mixing", "mastering", "recording", "works", "studio", "contact", "faq"];
const VP = { mobile: { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, desktop: { width: 1440, height: 900 } };

async function pageReport(page, vp) {
  return page.evaluate((vpName) => {
    const H = innerHeight, bar = document.querySelector(".mobile-bar");
    const barTop = bar && getComputedStyle(bar).display !== "none" ? bar.getBoundingClientRect().top : H;
    const vis = (el) => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && !el.closest("[hidden]"); };
    const inFixed = (el) => !!el.closest(".mobile-bar,.site-header");
    const docY = (el) => el.getBoundingClientRect().top + scrollY;
    const label = (el) => (el.getAttribute("aria-label") || el.textContent).replace(/\s+/g, " ").trim().slice(0, 28);
    const links = [...document.querySelectorAll("main a, main button")].filter(vis);
    const ctaRe = /견적|예약|문의|물어보기|보내기/;
    const ctas = links.filter((a) => ctaRe.test(label(a)));
    const firstCta = ctas[0];
    const price = [...document.querySelectorAll("main *")].find((el) => vis(el) && el.children.length <= 2 && /\d{2,3},\d{3}\s*원|\d+만\s*원/.test(el.textContent) && el.textContent.length < 80);
    const fold = links.filter((a) => { const r = a.getBoundingClientRect(); return r.top >= 0 && r.bottom <= barTop; }).map(label);
    const small = vpName === "mobile" ? [...document.querySelectorAll("a,button,summary,[role=button]")].filter((a) => vis(a) && !inFixed(a) || (vis(a) && a.closest(".mobile-bar"))).filter((a) => { const r = a.getBoundingClientRect(); const ps = getComputedStyle(a, "::after"); const ex = ps.position === "absolute" ? -parseFloat(ps.top) * 2 || 0 : 0; const ey = ex; a._w = Math.round(r.width + (ps.position === "absolute" ? -parseFloat(ps.left) * 2 || 0 : 0)); a._h = Math.round(r.height + ey); return a._h < 40 || a._w < 40; }).map((a) => label(a) + " " + a._w + "×" + a._h) : [];
    const dead = [...document.querySelectorAll('a[href="#"]')].map(label);
    return {
      screens: +(document.documentElement.scrollHeight / H).toFixed(1),
      h1: document.querySelector("h1") ? +(docY(document.querySelector("h1")) / H).toFixed(2) : null,
      firstCta: firstCta ? label(firstCta) + " @" + (docY(firstCta) / H).toFixed(2) + "화면" : "없음",
      ctaCount: ctas.length,
      price: price ? (docY(price) / H).toFixed(2) + "화면" : "없음",
      fold, small: [...new Set(small)].slice(0, 12), smallN: new Set(small).size, dead: [...new Set(dead)],
    };
  }, vp);
}

// 시나리오: [설명, 시작 페이지, 단계들]. 단계 = 누를 대상(텍스트 정규식 또는 선택자). 누르기 전 그 대상까지 스크롤 거리를 잰다
const JOURNEYS = [
  ["믹싱 맡기기: 홈 → 가격 확인 → 견적 → 카톡 보내기", "index", [{ sel: 'main a[href="mixing.html"]' }, { text: /견적 내기/, scope: "main" }, { text: /카카오톡으로 보내기/, noclick: true }]],
  ["녹음 예약: 홈 → 예약 버튼", "index", [{ sel: '.mobile-bar a[href*="recording"]', fixed: true }, { text: /네이버에서 예약하기/, noclick: true }]],
  ["녹음 예약(본문으로): 홈 → 녹음 → 예약", "index", [{ sel: 'main a[href="recording.html"]' }, { text: /네이버에서 예약하기/, noclick: true }]],
  ["작업 들어보기: 홈 → 작업 → 첫 곡 재생", "index", [{ text: /^작업 들어보기$/ }, { sel: "main [data-snr=works] button, main [data-snr=works] [data-play]", noclick: true }]],
  ["오시는 길: 홈 → 위치", "index", [{ sel: "a.hero__place" }, { text: /네이버 지도/, noclick: true }]],
  ["마스터링 비교 듣기: 홈 → 마스터링 → A/B", "index", [{ sel: 'main a[href="mastering.html"]' }, { sel: "[data-snr=ab-player] button", noclick: true }]],
  ["환불 규정 찾기: 홈 → FAQ", "index", [{ sel: 'main a[href="faq.html"]' }, { text: /환불/, noclick: true }]],
];

async function find(page, step) {
  const scope = step.scope ? page.locator(step.scope) : page;
  const loc = step.sel ? page.locator(step.sel) : scope.locator("a,button,summary,h2,h3").filter({ hasText: step.text });
  const n = await loc.count();
  for (let i = 0; i < n; i++) if (await loc.nth(i).isVisible()) return loc.nth(i);
  return null;
}

(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  const out = { pages: {}, journeys: {} };
  for (const [vn, vp] of Object.entries(VP)) {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: vp.isMobile, hasTouch: vp.hasTouch, deviceScaleFactor: vp.deviceScaleFactor || 1, reducedMotion: "reduce" });
    const page = await ctx.newPage();
    for (const p of PAGES) { await page.goto(ROOT + p + ".html"); await page.waitForTimeout(300); out.pages[vn + ":" + p] = await pageReport(page, vn); }
    for (const [name, start, steps] of JOURNEYS) {
      await page.goto(ROOT + start + ".html"); await page.waitForTimeout(300);
      const log = []; let taps = 0, scroll = 0, ok = true;
      for (const st of steps) {
        const el = await find(page, st);
        if (!el) { log.push("✗ 못 찾음: " + (st.sel || st.text)); ok = false; break; }
        const info = await el.evaluate((e) => ({ y: e.getBoundingClientRect().top + scrollY, sy: scrollY, H: innerHeight, t: (e.getAttribute("aria-label") || e.textContent).replace(/\s+/g, " ").trim().slice(0, 24), url: location.pathname.split("/").pop() + location.search + location.hash }));
        const need = st.fixed ? 0 : Math.max(0, info.y - info.sy - info.H * 0.7) / info.H; // 화면 아래 30%까지 들어오게 내릴 거리
        scroll += need;
        log.push(`${info.url} 에서 "${info.t}" — 스크롤 ${need.toFixed(1)}화면`);
        if (st.noclick) break;
        taps++; await el.scrollIntoViewIfNeeded(); await Promise.all([page.waitForLoadState("load"), el.click()]); await page.waitForTimeout(400);
      }
      const after = await page.evaluate(() => ({ url: location.pathname.split("/").pop() + location.search + location.hash, picked: [...document.querySelectorAll('[data-service][aria-pressed="true"]')].map((b) => b.dataset.service) }));
      out.journeys[vn + ":" + name] = { ok, taps, scroll: +scroll.toFixed(1), log, end: after };
    }
    // 휴대폰 메뉴 열기
    if (vn === "mobile") {
      await page.goto(ROOT + "index.html");
      const btn = page.locator(".site-header__menu");
      await btn.click(); await page.waitForTimeout(300);
      out.mobileMenu = await page.evaluate(() => ({ expanded: document.querySelector(".site-header__menu").getAttribute("aria-expanded"), items: [...document.querySelectorAll("#site-nav a")].filter((a) => a.getBoundingClientRect().height > 0).map((a) => a.textContent.trim() + " " + Math.round(a.getBoundingClientRect().height) + "px") }));
    }
    await ctx.close();
  }
  await browser.close();
  console.log(JSON.stringify(out, null, 1));
})();
