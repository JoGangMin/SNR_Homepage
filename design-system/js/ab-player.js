/* 마스터링 전후 A/B 플레이어.
   - 전과 후 음원을 같은 위치에서 동시에 재생하고 소리 크기만 바꿔서 끊김 없이 전환한다.
   - "음량 맞춰서 듣기"가 켜져 있으면 두 파일의 평균 음량(RMS)을 같게 맞춘다.
     큰 쪽이 그냥 더 좋게 들리는 착각을 막기 위해 기본값은 켜짐.
   - 재생 중에는 실제 파형(오실로스코프), 멈추면 로고의 신호선 모양을 그린다.

   곡 버튼 하나가 곡 하나다.
     실제 파일:  <button data-before="a-before.mp3" data-after="a-after.mp3" data-meta="K-Pop · 118 BPM">Title Track</button>
                 data-after-gain-db="-2.5" 를 주면 자동 계산 대신 그 값으로 '후' 음량을 맞춘다(LUFS 차이를 직접 넣을 때).
     시안용 합성: <button data-demo-bpm="118" data-demo-root="45" data-meta="…">Title Track</button>
   B 키로 전환(입력창에 커서가 있을 때는 무시). */
(function () {
  var SNR = (window.SNR = window.SNR || {});
  var active = null;

  /* ---------- 실제 파일 엔진 ---------- */
  function FileEngine(ac, gB, gA, track) {
    this.ac = ac; this.gB = gB; this.gA = gA; this.t = track; this.offset = 0; this.dur = 1; this.srcs = null;
  }
  FileEngine.prototype.load = function () {
    var self = this, ac = this.ac, t = this.t;
    if (t.buffers) return Promise.resolve();
    var get = function (url) {
      return fetch(url).then(function (r) { if (!r.ok) throw new Error(url + " " + r.status); return r.arrayBuffer(); })
        .then(function (buf) { return ac.decodeAudioData(buf); });
    };
    return Promise.all([get(t.before), get(t.after)]).then(function (bs) {
      t.buffers = { b: bs[0], a: bs[1] };
      t.rms = { b: rms(bs[0]), a: rms(bs[1]) };
      self.dur = Math.min(bs[0].duration, bs[1].duration);
    });
  };
  FileEngine.prototype.levels = function (match) {
    if (!match) return { b: 1, a: 1 };
    if (this.t.afterGainDb != null) return { b: 1, a: Math.pow(10, this.t.afterGainDb / 20) };
    var r = this.t.rms; if (!r) return { b: 1, a: 1 };
    var target = Math.min(r.b, r.a);
    return { b: target / r.b, a: target / r.a };
  };
  FileEngine.prototype.start = function () {
    var ac = this.ac, at = ac.currentTime + 0.03, self = this, bufs = this.t.buffers;
    this.dur = Math.min(bufs.b.duration, bufs.a.duration);
    this.srcs = [[bufs.b, this.gB], [bufs.a, this.gA]].map(function (x) {
      var s = ac.createBufferSource(); s.buffer = x[0]; s.loop = true; s.loopEnd = self.dur;
      s.connect(x[1]); s.start(at, self.offset); return s;
    });
    this.t0 = at - this.offset;
  };
  FileEngine.prototype.pos = function () {
    if (!this.srcs) return this.offset / this.dur;
    var el = Math.max(0, this.ac.currentTime - this.t0);
    return (el % this.dur) / this.dur;
  };
  FileEngine.prototype.stop = function () {
    if (!this.srcs) return;
    this.offset = this.pos() * this.dur;
    this.srcs.forEach(function (s) { try { s.stop(); } catch (e) {} s.disconnect(); });
    this.srcs = null;
  };
  FileEngine.prototype.seek = function (f) {
    var was = !!this.srcs; if (was) this.stop();
    this.offset = f * this.dur; if (was) this.start();
  };

  function rms(buf) {
    var sum = 0, n = 0;
    for (var c = 0; c < buf.numberOfChannels; c++) {
      var d = buf.getChannelData(c);
      for (var i = 0; i < d.length; i += 4) { sum += d[i] * d[i]; n++; }
    }
    return Math.sqrt(sum / n) || 1e-6;
  }

  /* ---------- 시안용 합성 엔진(실제 음원이 오기 전까지) ---------- */
  var LOOP = 16, BARS = 4, PROG = [0, -4, 3, -2];
  function DemoEngine(ac, gB, gA, track) {
    this.ac = ac; this.t = track; this.step = 0; this.timer = null;
    // 전: 고음이 눌린 상태. 후: 저음·고음 보강 + 압축
    this.busB = ac.createGain();
    var lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 5200;
    this.busB.connect(lp).connect(gB);
    this.busA = ac.createGain();
    var lo = ac.createBiquadFilter(); lo.type = "lowshelf"; lo.frequency.value = 90; lo.gain.value = 3;
    var hi = ac.createBiquadFilter(); hi.type = "highshelf"; hi.frequency.value = 8000; hi.gain.value = 4;
    var c = ac.createDynamicsCompressor(); c.threshold.value = -22; c.ratio.value = 4; c.attack.value = 0.01; c.release.value = 0.15;
    this.busA.connect(lo).connect(hi).connect(c).connect(gA);
    var b = ac.createBuffer(1, ac.sampleRate * 0.3, ac.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noise = b;
  }
  DemoEngine.prototype.load = function () { return Promise.resolve(); };
  DemoEngine.prototype.levels = function (match) { return { b: 0.55, a: match ? 0.62 : 1.15 }; };
  DemoEngine.prototype.hit = function (type, t, f) {
    var ac = this.ac, nb = this.noise;
    [this.busB, this.busA].forEach(function (bus) {
      var g = ac.createGain(), o, s, fl, len, v;
      if (type === "kick") {
        o = ac.createOscillator(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
        g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35); o.connect(g).connect(bus); o.start(t); o.stop(t + 0.4);
      } else if (type === "hat" || type === "snare") {
        s = ac.createBufferSource(); s.buffer = nb; fl = ac.createBiquadFilter(); fl.type = "highpass"; fl.frequency.value = type === "hat" ? 7000 : 1500;
        len = type === "hat" ? 0.05 : 0.18; g.gain.setValueAtTime(type === "hat" ? 0.18 : 0.45, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
        s.connect(fl).connect(g).connect(bus); s.start(t); s.stop(t + len + 0.02);
      } else {
        o = ac.createOscillator(); fl = ac.createBiquadFilter(); o.type = "sawtooth"; o.frequency.value = 440 * Math.pow(2, (f - 69) / 12);
        fl.type = "lowpass"; fl.frequency.value = type === "bass" ? 600 : 2400; len = type === "bass" ? 0.22 : 1.1; v = type === "bass" ? 0.28 : 0.07;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + len);
        o.connect(fl).connect(g).connect(bus); o.start(t); o.stop(t + len + 0.05);
      }
    });
  };
  DemoEngine.prototype.sched = function () {
    var t = this.t, sp = 60 / t.bpm / 4, self = this;
    while (this.next < this.ac.currentTime + 0.12) {
      var s = this.step % LOOP, bar = Math.floor(this.step / LOOP) % BARS, r = t.root + PROG[bar], at = this.next;
      if (s % 4 === 0) this.hit("kick", at);
      if (s === 4 || s === 12) this.hit("snare", at);
      if (s % 2 === 0) this.hit("hat", at);
      if (s % 4 === 0 || s === 10) this.hit("bass", at, r);
      if (s === 0) [r + 12, r + 16, r + 19].forEach(function (n) { self.hit("pad", at, n + 12); });
      this.next += sp; this.step++;
    }
  };
  DemoEngine.prototype.start = function () {
    var self = this; this.next = this.ac.currentTime + 0.05;
    this.timer = setInterval(function () { self.sched(); }, 25);
  };
  DemoEngine.prototype.stop = function () { clearInterval(this.timer); this.timer = null; };
  DemoEngine.prototype.pos = function () { return (this.step % (LOOP * BARS)) / (LOOP * BARS); };
  DemoEngine.prototype.seek = function (f) { this.step = Math.floor(f * LOOP * BARS); };

  /* ---------- 플레이어 ---------- */
  function ABPlayer(root) {
    var q = function (n) { return root.querySelector('[data-part="' + n + '"]'); };
    var self = this;
    this.root = root;
    this.ui = { tracks: q("tracks"), meta: q("meta"), screen: q("screen"), state: q("state"), progress: q("progress"), play: q("play"), match: q("match") };
    this.canvas = this.ui.screen.querySelector("canvas");
    this.cx = this.canvas.getContext("2d");
    this.abBtns = root.querySelectorAll("[data-ab]");
    this.trackBtns = Array.prototype.slice.call(this.ui.tracks.querySelectorAll("button"));
    this.tracks = this.trackBtns.map(function (b) {
      var d = b.dataset;
      return {
        title: b.textContent.trim(), meta: d.meta || "",
        before: d.before, after: d.after,
        afterGainDb: d.afterGainDb != null ? parseFloat(d.afterGainDb) : null,
        bpm: +d.demoBpm || 110, root: +d.demoRoot || 45,
        demo: !(d.before && d.after)
      };
    });
    this.cur = 0; this.isAfter = false; this.playing = false; this.engines = [];

    this.trackBtns.forEach(function (b, k) { b.addEventListener("click", function () { active = self; self.select(k); }); });
    this.ui.play.addEventListener("click", function () { active = self; self.toggle(); });
    this.abBtns.forEach(function (b) { b.addEventListener("click", function () { active = self; self.setAB(b.dataset.ab); }); });
    this.ui.match.addEventListener("change", function () { self.mix(); });
    this.ui.screen.addEventListener("click", function (e) {
      var r = e.currentTarget.getBoundingClientRect();
      if (self.engine) { self.engine.seek((e.clientX - r.left) / r.width); self.paint(); }
    });
    if ("ResizeObserver" in window) new ResizeObserver(function () { self.paint(); }).observe(this.ui.screen);
    if (!active) active = this;
    this.select(0);
    this.paint();
  }

  ABPlayer.prototype.init = function () {
    var ac = (this.ac = new (window.AudioContext || window.webkitAudioContext)());
    this.an = ac.createAnalyser(); this.an.fftSize = 2048; this.data = new Float32Array(this.an.fftSize);
    this.an.connect(ac.destination);
    this.gB = ac.createGain(); this.gA = ac.createGain(); this.gB.gain.value = 0; this.gA.gain.value = 0;
    this.gB.connect(this.an); this.gA.connect(this.an);
  };

  ABPlayer.prototype.engineFor = function (k) {
    if (!this.engines[k]) {
      var t = this.tracks[k];
      this.engines[k] = new (t.demo ? DemoEngine : FileEngine)(this.ac, this.gB, this.gA, t);
    }
    return this.engines[k];
  };

  ABPlayer.prototype.select = function (k) {
    var was = this.playing;
    if (was) this.pause();
    this.cur = k;
    this.trackBtns.forEach(function (b, j) { b.setAttribute("aria-pressed", j === k); });
    this.ui.meta.textContent = this.tracks[k].meta;
    if (this.ac) { this.engine = this.engineFor(k); this.engine.seek(0); }
    this.paint();
    if (was) this.play();
  };

  ABPlayer.prototype.mix = function (now) {
    if (!this.ac || !this.engine) return;
    var L = this.engine.levels(this.ui.match.checked), t = this.ac.currentTime, tc = now ? 0 : 0.03;
    this.gA.gain.setTargetAtTime(this.isAfter ? L.a : 0, t, tc);
    this.gB.gain.setTargetAtTime(this.isAfter ? 0 : L.b, t, tc);
  };

  ABPlayer.prototype.play = function () {
    var self = this;
    if (!this.ac) this.init();
    this.ac.resume();
    this.engine = this.engineFor(this.cur);
    var k = this.cur, t = this.tracks[k];
    if (!t.demo && !t.buffers) this.setState("Loading");
    this.ui.play.disabled = true;
    return this.engine.load().then(function () {
      self.ui.play.disabled = false;
      if (self.cur !== k) return; // 불러오는 사이 다른 곡을 골랐으면 무시
      self.mix(true);
      self.engine.start();
      self.playing = true;
      self.ui.play.textContent = "일시정지";
      self.setState();
      self.loop();
    }).catch(function (err) {
      self.ui.play.disabled = false;
      self.setState("Error");
      console.error("[SNR ab-player]", err);
    });
  };

  ABPlayer.prototype.pause = function () {
    if (!this.playing) return;
    this.engine.stop();
    this.playing = false;
    this.ui.play.textContent = "재생";
    this.paint();
  };

  ABPlayer.prototype.toggle = function () { return this.playing ? this.pause() : this.play(); };

  ABPlayer.prototype.setAB = function (v) {
    this.isAfter = v === "after";
    this.abBtns.forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.ab === v); });
    this.setState();
    this.mix();
  };

  ABPlayer.prototype.setState = function (s) {
    this.ui.state.textContent = s || (this.isAfter ? "After" : "Before");
  };

  ABPlayer.prototype.loop = function () {
    var self = this;
    if (!this.playing) return;
    this.paint();
    requestAnimationFrame(function () { self.loop(); });
  };

  // 화면: 재생 중이면 파형, 멈추면 로고 신호선
  ABPlayer.prototype.paint = function () {
    var cv = this.canvas, cx = this.cx, dpr = window.devicePixelRatio || 1;
    var W = (cv.width = cv.clientWidth * dpr), H = (cv.height = cv.clientHeight * dpr), mid = H / 2;
    cx.clearRect(0, 0, W, H);
    cx.strokeStyle = getComputedStyle(this.root).color;
    cx.lineWidth = 1.6 * dpr;
    cx.beginPath();
    if (this.playing && this.an) {
      this.an.getFloatTimeDomainData(this.data);
      var n = this.data.length;
      for (var i = 0; i < n; i++) { var x = (i / (n - 1)) * W, y = mid - this.data[i] * H * 0.45; i ? cx.lineTo(x, y) : cx.moveTo(x, y); }
    } else {
      // 멈춰 있을 때는 로고 신호선. data-idle="frame"이면 양끝이 꺾인 로고 테두리 전체
      var frame = this.root.dataset.idle === "frame", base = frame ? H * 0.42 : mid, pk = H * (frame ? 0.3 : 0.32), s = frame ? H * 0.12 : 0;
      cx.moveTo(0, frame ? H - 1 : mid); if (frame) cx.lineTo(s, base);
      [0.38, 0.62].forEach(function (p) { var x = W * p; cx.lineTo(x - pk * 0.66, base); cx.lineTo(x - pk * 0.5, base + pk * 0.88); cx.lineTo(x, base - pk); cx.lineTo(x + pk * 0.29, base); });
      if (frame) { cx.lineTo(W, base); cx.lineTo(W - s, H - 1); } else cx.lineTo(W, mid);
    }
    cx.stroke();
    var f = this.engine ? this.engine.pos() : 0;
    this.ui.progress.style.width = (f * 100).toFixed(2) + "%";
  };

  document.addEventListener("keydown", function (e) {
    if (!active || e.metaKey || e.ctrlKey || e.altKey) return;
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.target.isContentEditable) return;
    if (e.key === "b" || e.key === "B") active.setAB(active.isAfter ? "before" : "after");
  });

  SNR.ABPlayer = ABPlayer;

  function boot() { document.querySelectorAll('[data-snr="ab-player"]').forEach(function (el) { el._snr = new ABPlayer(el); }); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
