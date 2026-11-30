/* 작업 색인: 역할 필터 + 행 펼치기 + 대표 커버 바꾸기.
   표의 행은 HTML에 미리 있어야 한다(검색엔진이 읽을 수 있게). 이 스크립트는 동작만 붙인다.

   <div data-snr="works">
     … <div class="cover" data-part="cover"></div>
       <b data-part="title"></b><span data-part="sub"></span><span data-part="roles"></span>
     … <input type="search" data-search placeholder="장르, 아티스트, 곡 제목">        (선택) 검색
       <div class="chips"><button class="chip" data-filter="ALL" aria-pressed="true">전체</button> …</div>
       <tr class="works-index__row" data-roles="MIX MST" data-artist="아티스트 A" data-year="2026" data-tags="K-Pop 댄스" data-cover="cover.jpg">
         <td class="works-index__title"><button aria-expanded="false">곡 제목</button></td> …
       </tr>
       <tr class="works-index__more"> … 펼쳤을 때 보일 내용 … </tr>
       <p data-part="empty" hidden>맞는 작업이 없을 때 보일 문장</p>
   </div>
   검색은 제목, 아티스트, data-tags(장르·분위기)를 함께 본다. 역할 필터와 같이 걸린다. */
(function () {
  var SNR = (window.SNR = window.SNR || {});
  var LABEL = { MIX: "Mix", MST: "Master", REC: "Rec" };

  // 커버 이미지가 없을 때 쓰는 자리 그림: 회색 면 + 신호선 한 줄
  function placeholderCover(i) {
    var g = [20, 38, 28, 48, 16, 34, 24, 44, 30, 40][i % 10], y = 62 + (i % 3) * 6, x = 20 + ((i * 5) % 30), top = 30 + (i % 4) * 6;
    return '<svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="커버 이미지 자리"><rect width="100" height="100" fill="hsl(0 0% ' + g / 3 + '%)"/>' +
      '<path d="M0 ' + y + " L" + x + " " + y + " L" + (x + 2) + " " + (y + 10) + " L" + (x + 7) + " " + top + " L" + (x + 10) + " " + y + " L100 " + y +
      '" stroke="hsl(0 0% ' + (60 + g) + '%)" stroke-width=".8" fill="none"/></svg>';
  }

  function Works(root) {
    var rows = Array.prototype.slice.call(root.querySelectorAll(".works-index__row"));
    var part = function (n) { return root.querySelector('[data-part="' + n + '"]'); };
    var cover = part("cover"), title = part("title"), sub = part("sub"), roles = part("roles");
    var chips = root.querySelectorAll("[data-filter]");

    function feature(row) {
      var i = rows.indexOf(row), d = row.dataset;
      if (cover) {
        if (d.cover) {
          var img = document.createElement("img");
          img.src = d.cover; img.alt = "";
          cover.replaceChildren(img);
        } else cover.innerHTML = placeholderCover(i);
      }
      if (title) title.textContent = row.querySelector(".works-index__title").textContent.trim();
      if (sub) sub.textContent = [d.artist, d.year].filter(Boolean).join(" · ");
      if (roles) roles.textContent = (d.roles || "").split(/\s+/).filter(Boolean).map(function (r) { return LABEL[r] || r; }).join(" · ");
    }

    rows.forEach(function (row) {
      var btn = row.querySelector(".works-index__title button"), more = row.nextElementSibling;
      if (!btn) return;
      if (more && more.classList.contains("works-index__more")) {
        if (!more.id) more.id = "works-more-" + Math.random().toString(36).slice(2, 8);
        btn.setAttribute("aria-controls", more.id);
      }
      btn.addEventListener("click", function () {
        var open = !row.classList.contains("is-open");
        row.classList.toggle("is-open", open);
        btn.setAttribute("aria-expanded", open);
        feature(row);
      });
    });

    var search = root.querySelector("[data-search]"), empty = part("empty"), filter = "ALL";
    var norm = function (s) { return (s || "").toLowerCase().replace(/\s+/g, ""); };

    function apply() {
      var q = norm(search && search.value), shown = 0;
      rows.forEach(function (row) {
        var d = row.dataset;
        var roleOk = filter === "ALL" || (d.roles || "").split(/\s+/).indexOf(filter) > -1;
        var hay = norm([row.querySelector(".works-index__title").textContent, d.artist, d.tags, d.year].join(" "));
        var show = roleOk && (!q || hay.indexOf(q) > -1);
        row.hidden = !show; if (show) shown++;
        var more = row.nextElementSibling;
        if (more && more.classList.contains("works-index__more")) more.hidden = !show;
      });
      if (empty) empty.hidden = shown > 0;
    }

    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        filter = chip.dataset.filter;
        chips.forEach(function (c) { c.setAttribute("aria-pressed", c === chip); });
        apply();
        // 고른 필터를 주소에 남긴다(새로고침·공유해도 같은 목록)
        if (window.history && history.replaceState) {
          var u = new URL(location.href);
          if (filter === "ALL") u.searchParams.delete("role"); else u.searchParams.set("role", filter);
          history.replaceState(null, "", u);
        }
      });
    });
    if (search) search.addEventListener("input", apply);

    // 주소의 ?role=MIX 로 들어오면 그 역할을 골라 둔다(다른 페이지의 "믹싱 작업 전체" 링크)
    var want = (location.search.match(/[?&]role=([A-Z]+)/) || [])[1];
    if (want) chips.forEach(function (c) { if (c.dataset.filter === want) c.click(); });

    if (rows[0]) feature(rows.filter(function (r) { return !r.hidden; })[0] || rows[0]);
    this.feature = feature;
    this.apply = apply;
  }

  SNR.Works = Works;
  SNR.placeholderCover = placeholderCover;

  function boot() { document.querySelectorAll('[data-snr="works"]').forEach(function (el) { el._snr = new Works(el); }); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
