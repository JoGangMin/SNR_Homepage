/* 자주 묻는 것: <details class="faq__item" id="faq-files">를 쓰므로 JS 없이도 열고 닫힌다.
   이 스크립트는 다른 곳의 링크(href="#faq-files")를 눌렀을 때, 또는 주소에 그 #이 붙어 들어왔을 때 해당 항목을 열어 준다. */
(function () {
  function openFor(hash) {
    if (!hash || hash.length < 2) return;
    var el = document.getElementById(decodeURIComponent(hash.slice(1)));
    if (el && el.tagName === "DETAILS") el.open = true;
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest('a[href^="#"]'); if (a) openFor(a.getAttribute("href"));
  });
  window.addEventListener("hashchange", function () { openFor(location.hash); });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { openFor(location.hash); }); else openFor(location.hash);
})();
