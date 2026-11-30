/* 견적·의뢰서: 작업을 고르면 예상 금액이 바로 나오고, 고른 내용을 문의 글로 만들어 보낸다.
   서버 없이 동작한다(복사, 메일, 카카오톡으로 넘김). 서버가 생기면 send()만 바꾼다.

   <form class="brief" data-snr="brief">
     <script type="application/json" data-part="rates">{ … 아래 RATES 형식 … }</script>
     <button class="chip" data-service="MIX" aria-pressed="false">믹싱</button> …
     <div class="stepper" data-part="songs"><button type="button" data-step="-1">−</button><input type="number" value="1" min="1" max="30"><button type="button" data-step="1">+</button></div>
     <div data-show-if="REC"> … data-part="sessions" 스테퍼 … </div>
     <label><input type="checkbox" data-option="tune"> 보컬 튠</label>
     <input name="ref"> <input name="date"> <input name="name"> <input name="contact"> <textarea name="memo"></textarea>
     <dl data-part="lines"></dl> <b data-part="total"></b> <p data-part="status" aria-live="polite"></p>
     <button data-action="copy">  <a data-action="mail" data-mail="…">  <a data-action="kakao" href="채널 주소">
   </form>

   다른 곳의 링크에 data-brief-preset="MIX"를 달면 그 작업이 골라진 채로 견적으로 넘어온다. */
(function () {
  var SNR = (window.SNR = window.SNR || {});
  var won = function (n) { return Math.round(n).toLocaleString("ko-KR"); };

  function Brief(root) {
    var rates = JSON.parse((root.querySelector('[data-part="rates"]') || {}).textContent || "{}");
    var S = rates.services || {}, O = rates.options || {};
    var $ = function (s) { return root.querySelector(s); };
    var $$ = function (s) { return Array.prototype.slice.call(root.querySelectorAll(s)); };
    var services = $$("[data-service]"), options = $$("[data-option]");
    var songs = $('[data-part="songs"] input'), sessions = $('[data-part="sessions"] input');
    var lines = $('[data-part="lines"]'), total = $('[data-part="total"]'), status = $('[data-part="status"]'), barTotal = $('[data-part="bar-total"]');
    var field = function (n) { var el = root.querySelector('[name="' + n + '"]'); return el ? el.value.trim() : ""; };

    function picked() { return services.filter(function (b) { return b.getAttribute("aria-pressed") === "true"; }).map(function (b) { return b.dataset.service; }); }
    function num(input) { var v = parseInt(input && input.value, 10); return isNaN(v) ? 1 : v; }

    // 계산: 항목 목록과 합계. 화면 표시와 문의 글이 같은 결과를 쓴다
    function quote() {
      var sel = picked(), n = num(songs), rows = [], sum = 0, base = 0;
      sel.forEach(function (k) {
        var s = S[k]; if (!s) return;
        var count = k === "REC" ? num(sessions) : n;
        var unit = s.bulk && count >= s.bulk.min ? s.bulk.price : s.price;
        rows.push({ label: s.label + " " + count + s.unit, detail: won(unit) + " × " + count, amount: unit * count });
        sum += unit * count; if (k !== "REC") base += unit * count;
      });
      options.forEach(function (box) {
        var o = O[box.dataset.option]; if (!o || !box.checked || !sel.length) return;
        if (o.rate) { if (base) { rows.push({ label: o.label, detail: "+" + Math.round(o.rate * 100) + "%", amount: base * o.rate }); sum += base * o.rate; } }
        else { rows.push({ label: o.label + " " + n + "곡", detail: won(o.price) + " × " + n, amount: o.price * n }); sum += o.price * n; }
      });
      return { services: sel, rows: rows, sum: sum };
    }

    function render() {
      var q = quote();
      $$("[data-show-if]").forEach(function (el) { el.hidden = q.services.indexOf(el.dataset.showIf) < 0; });
      lines.replaceChildren();
      if (!q.rows.length) {
        var empty = document.createElement("p"); empty.className = "brief__empty"; empty.textContent = "작업을 고르면 금액이 나옵니다.";
        lines.appendChild(empty);
      }
      q.rows.forEach(function (r) {
        var row = document.createElement("div"), dt = document.createElement("dt"), dd = document.createElement("dd"), sm = document.createElement("small");
        dt.textContent = r.label; sm.textContent = r.detail; dd.textContent = won(r.amount); dd.appendChild(sm);
        row.append(dt, dd); lines.appendChild(row);
      });
      total.textContent = q.sum ? won(q.sum) : "—";
      if (barTotal) barTotal.textContent = q.sum ? won(q.sum) + "원부터" : "작업을 골라 주세요"; // 휴대폰 하단 바에도 같은 금액
      return q;
    }

    // 문의 글: 엔지니어가 바로 견적을 확정할 수 있게 필요한 것만
    function text() {
      var q = quote(), out = ["[SNR Sound 작업 문의]"];
      out.push("작업: " + (q.rows.length ? q.rows.map(function (r) { return r.label; }).join(", ") : "아직 정하지 않음"));
      [["ref", "레퍼런스"], ["tracks", "트랙 수"], ["date", "희망 일정"], ["memo", "메모"], ["name", "이름"], ["contact", "연락처"]].forEach(function (f) {
        var v = field(f[0]); if (v) out.push(f[1] + ": " + v);
      });
      if (q.sum) out.push("예상 금액: " + won(q.sum) + (rates.currency || "원") + "부터 (홈페이지 계산)");
      return out.join("\n");
    }

    function say(msg) { if (status) status.textContent = msg; }
    function copy() {
      var t = text();
      if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t).then(function () { return true; }, function () { return fallback(t); });
      return Promise.resolve(fallback(t));
    }
    function fallback(t) {
      var ta = document.createElement("textarea"); ta.value = t; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select(); var ok = false; try { ok = document.execCommand("copy"); } catch (e) {}
      ta.remove(); return ok;
    }
    function invalid() {
      if (picked().length) return false;
      say("먼저 맡기실 작업을 하나 이상 골라 주세요."); services[0] && services[0].focus(); return true;
    }

    services.forEach(function (b) {
      b.type = "button";
      b.addEventListener("click", function () { b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") !== "true"); render(); });
    });
    $$("[data-step]").forEach(function (b) {
      b.type = "button";
      b.addEventListener("click", function () {
        var input = b.parentNode.querySelector("input"), min = +input.min || 1, max = +input.max || 99;
        input.value = Math.min(max, Math.max(min, num(input) + +b.dataset.step)); render();
      });
    });
    root.addEventListener("input", render);
    root.addEventListener("submit", function (e) { e.preventDefault(); });

    root.addEventListener("click", function (e) {
      var a = e.target.closest("[data-action]"); if (!a || !root.contains(a)) return;
      var act = a.dataset.action;
      if (act !== "copy" && act !== "mail" && act !== "kakao") return;
      if (invalid()) { e.preventDefault(); return; }
      if (act === "copy") { e.preventDefault(); copy().then(function (ok) { say(ok ? "복사했습니다. 원하는 곳에 붙여 넣어 보내 주세요." : "복사하지 못했습니다. 아래 메일로 보내기를 써 주세요."); }); }
      if (act === "mail") a.href = "mailto:" + (a.dataset.mail || "") + "?subject=" + encodeURIComponent("작업 문의") + "&body=" + encodeURIComponent(text());
      if (act === "kakao") copy().then(function (ok) { say(ok ? "문의 내용을 복사했습니다. 카카오톡 대화창에 붙여 넣어 주세요." : "카카오톡 대화창에 작업 내용을 적어 주세요."); });
    });

    this.preset = function (key) {
      services.forEach(function (b) { if (b.dataset.service === key) b.setAttribute("aria-pressed", "true"); });
      render();
    };
    this.quote = quote; this.text = text;
    // 주소의 ?service=MIX,MST 로 들어오면 그 작업을 골라 둔다(서비스 페이지의 "견적 내기" 버튼)
    var want = (location.search.match(/[?&]service=([A-Z,]+)/) || [])[1];
    if (want) want.split(",").forEach(this.preset);
    render();
  }

  SNR.Brief = Brief;

  function boot() {
    document.querySelectorAll('[data-snr="brief"]').forEach(function (el) { el._snr = new Brief(el); });
    // 다른 섹션의 "견적 받기" 링크: 해당 작업을 골라 둔 채로 넘어온다
    document.addEventListener("click", function (e) {
      var a = e.target.closest("[data-brief-preset]"); if (!a) return;
      var target = document.querySelector(a.getAttribute("href")) || document.querySelector('[data-snr="brief"]');
      var form = target && (target.matches('[data-snr="brief"]') ? target : target.querySelector('[data-snr="brief"]'));
      if (form && form._snr) form._snr.preset(a.dataset.briefPreset);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
