/* 시안용 작업 목록. 실제 사이트에서는 관리자 화면 데이터로 서버가 표의 행을 HTML로 그린다.
   <tbody data-works data-role="MIX" data-limit="5"> : 역할로 미리 거르고 개수를 줄일 수 있다 */
(function () {
  var works = [["Title Track","아티스트 A",2026,"MIX MST","K-Pop 댄스"],["Midnight","아티스트 B",2026,"MST","R&B"],["청춘","아티스트 C",2026,"REC MIX","발라드"],
    ["Blue Hour","아티스트 D",2026,"MIX","인디 팝"],["여름밤","아티스트 E",2026,"MST","인디 어쿠스틱"],["Neon","아티스트 G",2026,"REC","힙합 랩"],
    ["Letters","아티스트 H",2025,"REC MIX MST","발라드 OST"],["Drive","아티스트 I",2025,"MIX","시티팝"],["바다","아티스트 F",2025,"MIX MST","밴드 록"],["Gravity","아티스트 K",2025,"MST","일렉트로닉"]];
  document.querySelectorAll("tbody[data-works]").forEach(function (tb) {
    var role = tb.dataset.role, limit = +tb.dataset.limit || works.length;
    tb.innerHTML = works.filter(function (w) { return !role || w[3].split(" ").indexOf(role) > -1; }).slice(0, limit).map(function (w) {
      return '<tr class="works-index__row" data-roles="' + w[3] + '" data-artist="' + w[1] + '" data-year="' + w[2] + '" data-tags="' + w[4] + '">' +
        '<td class="works-index__title"><button aria-expanded="false">' + w[0] + '</button></td><td class="works-index__artist">' + w[1] + '</td>' +
        '<td class="works-index__role">' + w[3].split(" ").join(" · ") + '</td><td class="works-index__year">' + w[2] + '</td></tr>' +
        '<tr class="works-index__more"><td colspan="4"><div class="works-index__detail"><div><div class="works-index__detail-in">' +
        '<span>' + w[4] + '</span><span>엔지니어: <span class="ph">이름</span></span><a class="link" href="#">Melon</a><a class="link" href="#">Spotify</a><a class="link" href="#">YouTube</a>' +
        '</div></div></div></td></tr>';
    }).join("");
  });
})();
