/* 잡음 → 신호: 이름(Signal-to-Noise Ratio)을 그대로 보여 주는 히어로 그림.
   처음에는 잡음이 섞인 선이 흔들리다가, 잡음이 걷히면서 로고 테두리 모양의 신호선만 남는다.
   컴퓨터에서 마우스를 올리면 그 근처에 잡음이 다시 일었다가 가라앉는다.
   휴대폰(터치)에서는 만지는 반응 없이 처음 한 번 걷히는 장면만 보여 준다(스크롤을 방해하지 않게).

   <section data-snr="noise-signal" data-peaks=".42,.78">        ← 히어로 전체에 단다(마우스 반응 범위)
     … <span>S/N <b data-part="db">0</b> dB</span>                  ← 숫자 표시(선택)
     … <div class="noise-signal"><canvas></canvas>                 ← 선이 그려질 자리
         <div class="noise-signal__inside"> … </div></div>         ← 테두리 안 글자(로고의 SNR Sound 자리)
   </section>
   움직임 줄이기를 켠 사용자에게는 처음부터 깨끗한 신호선만 보인다. */
(function () {
  var SNR = (window.SNR = window.SNR || {});
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function NoiseSignal(root) {
    var cv = root.querySelector("canvas"), cx = cv.getContext("2d"), db = root.querySelector('[data-part="db"]');
    var peaks = (root.dataset.peaks || ".42,.78").split(",").map(Number);
    var DUR = 1800, MAXDB = +root.dataset.db || 96, energy = [], W = 0, H = 0, dpr = 1, running = false, seed = Math.random() * 1000;

    // 로고 테두리 모양. 원본 로고에서 잰 값:
    //  - 양끝은 같은 방향(/)으로 12도 기운다(평행사변형처럼. 사다리꼴 아님)
    //  - 피크 위치 .42, .78. 받침선에서 아래로 꺾였다가(0.88) 위로 솟고(1) 돌아온다
    // 테두리 안쪽(글자 자리)의 위치는 CSS 변수 --sig-top, --sig-side로 알려 준다
    function frame() {
      // 피크 높이는 폭에 맞춘다(로고: 폭의 약 4.2%). 테두리 높이는 안의 글자가 정한다
      var pk = Math.max(W * 0.045, 20 * dpr), base = pk + 4 * dpr, s = (H - 1 - base) * Math.tan(12 * Math.PI / 180);
      var v = [[0, H - 1], [s, base]];
      peaks.forEach(function (p) { var x = s + (W - s) * p; v.push([x - pk * 0.66, base], [x - pk * 0.5, base + pk * 0.88], [x, base - pk], [x + pk * 0.29, base]); });
      v.push([W, base], [W - s, H - 1]);
      root.style.setProperty("--sig-top", Math.round((base + pk * 0.88) / dpr + 6) + "px"); // 로고처럼 꺾인 끝 바로 아래에서 글자 시작
      root.style.setProperty("--sig-side", Math.round(s / dpr) + "px");
      return v;
    }
    // data-fit 글자를 테두리 안 폭에 꼭 맞춘다(넓은 화면에서 한 줄). 좁은 화면은 CSS 크기 그대로
    var fitEl = root.querySelector("[data-fit]"), narrow = window.matchMedia("(max-width: 960px)");
    function fit() {
      if (!fitEl) return;
      if (narrow.matches) { fitEl.style.fontSize = ""; return; }
      var box = fitEl.parentNode, cs = getComputedStyle(box);
      var avail = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      var now = parseFloat(getComputedStyle(fitEl).fontSize), want = Math.floor(now * avail / fitEl.scrollWidth * 0.99);
      if (Math.abs(want - now) > 1) fitEl.style.fontSize = want + "px";
    }
    function size() {
      dpr = window.devicePixelRatio || 1;
      W = cv.width = Math.max(1, cv.clientWidth * dpr); H = cv.height = Math.max(1, cv.clientHeight * dpr);
      energy = new Float32Array(Math.ceil(W / (3 * dpr)) + 2);
    }
    function noise(i, t) { // 느린 흔들림 + 빠른 지글거림
      return Math.sin(i * 0.21 + t * 0.004 + seed) * 0.5 + Math.sin(i * 0.067 - t * 0.0023 + seed * 2) * 0.35 + (Math.random() - 0.5) * 0.9;
    }
    function draw() { var now = performance.now(); render(now, reduce || start === null ? (start === null ? 0 : 1) : Math.min(1, (now - start) / DUR), true); }
    function render(now, k, loop) {
      var ease = 1 - Math.pow(1 - k, 3);
      var amp = (1 - ease) * H * 0.14, v = frame(), step = 3 * dpr, seg = 0, live = amp > 0.5;
      cx.clearRect(0, 0, W, H);
      cx.strokeStyle = getComputedStyle(root).color; cx.lineWidth = Math.max(2 * dpr, W * 0.0042); // 로고 선 굵기(폭의 약 0.66%)보다 조금 가늘게 cx.lineJoin = "miter";
      cx.beginPath();
      // 꺾이는 점은 정확히 지나가고, 그 사이를 선의 길이를 따라 step 간격으로 흔든다.
      // 흔드는 방향은 선에 수직: 가로선은 위아래로, 기운 양끝은 옆으로 흔들린다
      // (오른쪽 끝처럼 왼쪽으로 내려가는 선도, 세로에 가까운 선도 똑같이 흔들리게)
      var arc = 0;
      for (var j = 0; j < v.length - 1; j++) {
        var a = v[j], b = v[j + 1], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.sqrt(dx * dx + dy * dy) || 1;
        var nx = -dy / len, ny = dx / len, n = Math.max(1, Math.round(len / step));
        for (var q = 0; q <= n; q++) {
          if (q === n && j < v.length - 2) continue;
          var x = a[0] + dx * q / n, y = a[1] + dy * q / n, k = Math.round((arc + len * q / n) / step);
          var e = energy[Math.round(x / step)] || 0, off = (amp + e * H * 0.22) * noise(k, now);
          if (q === 0 || q === n) off = 0; // 꺾이는 점(로고 모양)은 늘 제자리
          (j === 0 && q === 0) ? cx.moveTo(x + nx * off, y + ny * off) : cx.lineTo(x + nx * off, y + ny * off);
        }
        arc += len;
      }
      cx.stroke();
      for (var m = 0; m < energy.length; m++) { energy[m] *= 0.93; if (energy[m] > 0.01) live = true; }
      if (db) db.textContent = Math.round(MAXDB * ease);
      if (loop && live && !reduce && start !== null) requestAnimationFrame(draw); else running = false;
    }
    function run() { if (!running) { running = true; requestAnimationFrame(draw); } }
    function stir(clientX) {
      if (reduce || start === null) return;
      var r = cv.getBoundingClientRect(), c = ((clientX - r.left) * dpr) / (3 * dpr), w = 26;
      for (var i = Math.max(0, Math.floor(c - w)); i < Math.min(energy.length, c + w); i++) energy[i] = Math.max(energy[i], 1 - Math.abs(i - c) / w);
      run();
    }

    size();
    root.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse") stir(e.clientX); });
    if ("ResizeObserver" in window) new ResizeObserver(function () { size(); if (!running) render(performance.now(), start === null ? 0 : 1, false); fit(); }).observe(cv);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit); // 웹폰트가 늦게 오면 폭이 바뀐다
    var start = null;
    var go = function () { start = performance.now(); run(); };
    if ("IntersectionObserver" in window && !reduce) {
      render(performance.now(), 0, false); // 화면에 들어오기 전: 잡음이 가득한 첫 장면
      var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); go(); } }, { threshold: 0.3 });
      io.observe(root);
    } else { start = 0; render(0, 1, false); }
    this.replay = go;
  }

  SNR.NoiseSignal = NoiseSignal;
  function boot() { document.querySelectorAll('[data-snr="noise-signal"]').forEach(function (el) { el._snr = new NoiseSignal(el); }); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
