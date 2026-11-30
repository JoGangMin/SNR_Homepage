/* 신호선: 로고 테두리 모양(양끝이 비스듬히 꺾인 받침 + 중간 피크)을 SVG로 그린다.
   <svg class="signal" data-peaks=".42" data-draw aria-hidden="true"><path/></svg>
   - data-peaks: 피크 위치(0–1), 쉼표로 여러 개. 섹션마다 다르게 둔다
   - data-draw: 화면에 들어올 때 한 번 그려지는 효과
   불러오면 페이지의 .signal을 모두 그린다. 나중에 추가한 것은 SNR.signal.mount(el) */
(function () {
  var SNR = (window.SNR = window.SNR || {});

  // 피크 비율은 원본 로고(assets/logo.svg) 좌표에서 잰 값:
  // 받침선에서 살짝 아래로 꺾였다가(깊이 0.88) 위로 솟고(높이 1) 바로 받침선으로 돌아온다
  function path(w, h, peaks) {
    var base = h * 0.42, slant = h * 0.55, pk = h * 0.42;
    var d = "M0 " + h + " L" + slant * 0.22 + " " + base;
    peaks.forEach(function (p) {
      var x = w * p;
      d += " L" + (x - pk * 0.66) + " " + base + " L" + (x - pk * 0.5) + " " + (base + pk * 0.88) +
           " L" + x + " " + (base - pk) + " L" + (x + pk * 0.29) + " " + base;
    });
    // 양끝은 로고처럼 같은 방향(/)으로 기운다: 왼쪽은 아래→위, 오른쪽은 위→아래로 왼쪽을 향해
    return d + " L" + w + " " + base + " L" + (w - slant * 0.22) + " " + h;
  }

  function draw(svg) {
    var w = svg.clientWidth, h = svg.clientHeight || 64;
    if (!w) return;
    var peaks = (svg.dataset.peaks || ".5").split(",").map(Number).sort(function (a, b) { return a - b; });
    var p = svg.querySelector("path") || svg.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "path"));
    svg.setAttribute("viewBox", "0 0 " + w + " " + h);
    p.setAttribute("d", path(w, h, peaks));
    svg.style.setProperty("--len", Math.ceil(p.getTotalLength()));
  }

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ro = "ResizeObserver" in window ? new ResizeObserver(function (es) { es.forEach(function (e) { draw(e.target); }); }) : null;
  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-on"); io.unobserve(e.target); } });
  }, { threshold: 0.4 }) : null;

  function mount(svg) {
    draw(svg);
    if (ro) ro.observe(svg); else window.addEventListener("resize", function () { draw(svg); });
    if (svg.hasAttribute("data-draw")) {
      if (reduce || !io) svg.classList.add("is-on"); else io.observe(svg);
    }
  }

  SNR.signal = { draw: draw, mount: mount, path: path };

  function boot() { document.querySelectorAll(".signal").forEach(mount); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
