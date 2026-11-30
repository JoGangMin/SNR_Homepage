/* 사이트 헤더: 960px 이하에서 "메뉴" 버튼으로 메뉴를 펼치고 접는다.
   <header class="site-header"> … <nav class="site-header__nav" id="site-nav"> … <button class="site-header__menu" aria-controls="site-nav">메뉴</button>
   Esc를 누르거나 메뉴 안 링크를 누르면 닫힌다. */
(function () {
  function init(header) {
    var btn = header.querySelector(".site-header__menu"), nav = header.querySelector(".site-header__nav");
    if (!btn || !nav) return;
    if (!nav.id) nav.id = "site-nav";
    btn.setAttribute("aria-controls", nav.id);
    btn.setAttribute("aria-expanded", "false");
    function set(open) {
      header.classList.toggle("is-menu-open", open);
      btn.setAttribute("aria-expanded", open);
      btn.textContent = open ? "닫기" : "메뉴";
    }
    btn.addEventListener("click", function () { set(!header.classList.contains("is-menu-open")); });
    nav.addEventListener("click", function (e) { if (e.target.closest("a")) set(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && header.classList.contains("is-menu-open")) { set(false); btn.focus(); } });
  }
  function boot() { document.querySelectorAll(".site-header").forEach(init); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
