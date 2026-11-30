/* 잡음 → 신호: 이름(Signal-to-Noise Ratio)을 그대로 보여 주는 히어로 그림.
   처음에는 잡음이 섞인 선이 흔들리다가, 잡음이 걷히면서 로고 테두리 모양의 신호선만 남는다.
   컴퓨터에서 마우스를 올리면 그 근처에 잡음이 다시 일었다가 가라앉는다.
   휴대폰(터치)에서는 만지는 반응 없이 처음 한 번 걷히는 장면만 보여 준다(스크롤을 방해하지 않게).

   <div class="noise-signal" data-snr="noise-signal" data-peaks=".42,.78">
     <canvas></canvas>
     <span class="noise-signal__readout caption">S/N <b data-part="db">0</b> dB</span>
     <div class="noise-signal__inside"> … 테두리 안에 들어갈 글자 … </div>
   </div>
   움직임 줄이기를 켠 사용자에게는 처음부터 깨끗한 신호선만 보인다. */
(function () {
  var SNR = (window.SNR = window.SNR || {});
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function NoiseSignal(root) {
    var cv = root.querySelector("canvas"), cx = cv.getContext("2d"), db = root.querySelector('[data-part="db"]');
    var peaks = (root.dataset.peaks || ".42,.78").split(",").map(Number);
    var DUR = 1800, MAXDB = +root.dataset.db || 96, energy = [], W = 0, H = 0, dpr = 1, running = false, seed = Math.random() * 1000;

    // 로고 테두리를 x에 대한 꺾은선으로(signal.js와 같은 비율)
    function frame() {
      // 히어로는 테두리 안에 글자가 들어가므로 받침선을 위로 올리고 피크를 낮춘다(아래 꺾임이 글자에 닿지 않게)
      var base = H * 0.3, s = (H - 1 - base) * 0.21, pk = H * 0.2, v = [[0, H - 1], [s, base]];
      peaks.forEach(function (p) { var x = W * p; v.push([x - pk * 0.66, base], [x - pk * 0.5, base + pk * 0.88], [x, base - pk], [x + pk * 0.29, base]); });
      v.push([W - s, base], [W, H - 1]);
      return v;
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
      var amp = (1 - ease) * H * 0.28, v = frame(), step = 3 * dpr, seg = 0, live = amp > 0.5;
      cx.clearRect(0, 0, W, H);
      cx.strokeStyle = getComputedStyle(root).color; cx.lineWidth = 2 * dpr; cx.lineJoin = "miter";
      cx.beginPath();
      // 꺾이는 점은 정확히 지나가고, 그 사이를 step 간격으로 흔든다
      for (var j = 0; j < v.length - 1; j++) {
        var a = v[j], b = v[j + 1], n = Math.max(1, Math.round((b[0] - a[0]) / step));
        for (var q = 0; q <= n; q++) {
          if (q === n && j < v.length - 2) continue;
          var x = a[0] + (b[0] - a[0]) * q / n, y = a[1] + (b[1] - a[1]) * q / n, i = Math.round(x / step);
          var e = energy[i] || 0, off = (amp + e * H * 0.22) * noise(i, now);
          if (q === 0 || q === n) off = 0; // 꺾이는 점(로고 모양)은 늘 제자리
          (j === 0 && q === 0) ? cx.moveTo(x, y + off) : cx.lineTo(x, y + off);
        }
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
    if ("ResizeObserver" in window) new ResizeObserver(function () { size(); if (!running) render(performance.now(), start === null ? 0 : 1, false); }).observe(cv);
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
