/* Scroll engine for the ported MORPHO page.
   Re-drives the site's CSS-variable scroll scenes (the original runtime is not included). */
(function () {
  'use strict';

  var clamp = function (v, a, b) { a = a || 0; b = b === undefined ? 1 : b; return Math.min(b, Math.max(a, v)); };
  var ss = function (a, b, x) { var t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  var vh = function () { return window.innerHeight; };

  // Write-dedup helpers: during scroll every frame() rewrites the same vars.
  // Skipping identical writes avoids invalidating style for unchanged scenes.
  function elCache(el) { return el.__sv || (el.__sv = {}); }
  function setVar(el, k, v) { if (!el) return; var c = elCache(el); if (c[k] === v) return; c[k] = v; el.style.setProperty(k, v); }
  function setOp(el, v) { if (!el) return; var c = elCache(el); if (c.__op === v) return; c.__op = v; el.style.opacity = v; }
  function setAttr(el, n, v) { if (!el) return; if (el.getAttribute(n) !== v) el.setAttribute(n, v); }

  // Scene graph cache — querySelectorAll/getElementById once instead of every
  // frame. Built lazily on the first frame (script is deferred, DOM is ready).
  var C = null;
  function buildCache() {
    C = { hero: null, terr: [], bz: null, bl: null, h2o: null, fw: null };
    var hero = document.getElementById('flow-hero');
    if (hero) {
      var hs = hero.querySelector('.flow-stage');
      C.hero = {
        el: hero, stage: hs,
        desc: hs && hs.querySelector('[data-scroll-reading]'),
        introRight: (hs && hs.querySelector('.flow-intro-right')) || hero.querySelector('.flow-intro-right'),
        mob: window.matchMedia('(max-width: 700px)')
      };
    }
    document.querySelectorAll('.territory-journey').forEach(function (section) {
      var stage = section.querySelector('.territory-stage');
      if (!stage) return;
      var panels = Array.prototype.slice.call(stage.querySelectorAll('.territory-panel')).map(function (panel) {
        return {
          el: panel,
          read: panel.querySelector('[data-scroll-reading]'),
          video: panel.querySelector('.territory-film-image')
        };
      });
      C.terr.push({ section: section, stage: stage, panels: panels });
    });
    var bzEl = document.getElementById('flow-bluezones');
    if (bzEl) {
      var bs = bzEl.querySelector('.bluezone-stage');
      if (bs) {
        var place = bs.querySelector('.bz-current-place');
        C.bz = {
          el: bzEl, stage: bs,
          pins: Array.prototype.slice.call(bs.querySelectorAll('.bz-pin')),
          lis: Array.prototype.slice.call(bs.querySelectorAll('.bz-index li')),
          target: bs.querySelector('.bz-nicoya-target'),
          num: place && place.querySelector('span'),
          nm: place && place.querySelector('strong'),
          ct: place && place.querySelector('small'),
          worldRead: bs.querySelector('.bz-world [data-scroll-reading]'),
          nicoyaRead: bs.querySelector('.bz-nicoya [data-scroll-reading]')
        };
      }
    }
    var blEl = document.getElementById('flow-essential');
    if (blEl) {
      var bls = blEl.querySelector('.bluezone-life-stage');
      if (bls) {
        var copies = Array.prototype.slice.call(bls.querySelectorAll('.blue-life-copy'));
        C.bl = {
          el: blEl, stage: bls, copies: copies, beats: bls.querySelectorAll('.blue-life-beats i'),
          shots: Array.prototype.slice.call(bls.querySelectorAll('.blue-life-shot')).map(function (shot, i) {
            var copy = copies[i];
            return {
              el: shot,
              video: shot.querySelector('video'),
              img: shot.querySelector('img'),
              copy: copy,
              read: copy && copy.querySelector('[data-scroll-reading]')
            };
          })
        };
      }
    }
    var h2oEl = document.getElementById('flow-h2o');
    if (h2oEl) {
      var hs2 = h2oEl.querySelector('.mineral-story-stage') || h2oEl.querySelector('.water-cinema-stage');
      if (hs2) {
        C.h2o = {
          el: h2oEl, stage: hs2,
          video: hs2.querySelector('.mineral-pour-film video'),
          poster: hs2.querySelector('.mineral-film-poster'),
          minerals: Array.prototype.slice.call(hs2.querySelectorAll('.mineral-property')),
          read: hs2.querySelector('.mineral-story-heading [data-scroll-reading]') || hs2.querySelector('[data-scroll-reading]')
        };
      }
    }
    var fwEl = document.getElementById('flow-water');
    if (fwEl) {
      var fs = fwEl.querySelector('.product-reveal');
      if (fs) C.fw = { el: fwEl, stage: fs, eff: fs.querySelector('.sparkling-effervescence') };
    }
  }

  // progress of a tall section whose inner stage is position:sticky;top:0;height:100svh
  function progress(section) {
    var r = section.getBoundingClientRect();
    var dist = r.height - vh();
    if (dist <= 0) return clamp((vh() - r.top) / vh());
    return clamp(-r.top / dist);
  }

  function visibleFraction(el) {
    var r = el.getBoundingClientRect();
    var vis = Math.min(r.bottom, vh()) - Math.max(r.top, 0);
    return clamp(vis / vh());
  }

  function scrub(video, t) {
    if (!video) return;
    var d = video.duration;
    if (video.readyState >= 1 && isFinite(d) && d > 0) {
      var target = clamp(t, 0, 1) * d;
      if (Math.abs(video.currentTime - target) > 0.04) video.currentTime = target;
    }
  }

  // ambient playback: play when the scene is active, pause otherwise
  function manageVideo(video, active) {
    if (!video) return;
    if (active) {
      if (video.paused) { var p = video.play(); if (p && p.catch) p.catch(function () {}); }
    } else if (!video.paused) video.pause();
  }

  // --read-progress feeds --word-on = clamp(0,(read - word-start)*40,1).
  // Every block's last word has --word-start:1.0000, so read must exceed 1
  // (needs >=1.025) or the final word — the one ending in the period — can
  // never fully highlight. Overshoot by 5%; CSS clamps word-on at 1 anyway.
  // During autoplay the scroll moves fast, so --read-progress advances at a
  // capped rate instead of snapping to the scroll position — the word-by-word
  // highlight reads at a cinematic pace. Manual scrolling is untouched.
  var autoplayActive = false;
  var readCur = new WeakMap();
  var readEls = null;
  var READ_MAX_RATE = 0.1; // progress units per second during autoplay
  function setRead(el, v) {
    if (!el) return;
    var now = performance.now();
    var st = readCur.get(el);
    if (!st) { st = { p: v, t: now, tg: v }; readCur.set(el, st); }
    st.tg = v;
    var dt = Math.min(0.1, (now - st.t) / 1000); st.t = now;
    if (autoplayActive) {
      var d = v - st.p, m = READ_MAX_RATE * dt;
      st.p += Math.max(-m, Math.min(m, d));
    } else {
      st.p = v;
    }
    // --read-progress intentionally not written: the scroll text-highlight was
    // removed site-wide (--read-rest-opacity:1), so pushing the var every frame
    // only forced style recalc across every .scroll-reading-word for nothing.
    // st.p/st.tg are still tracked so readPending() can pace autoplay.
  }

  // During autoplay, is any on-screen reading block still catching up?
  // Used to crawl the scroll so scenes never advance mid-sentence.
  function readPending() {
    if (!readEls) readEls = Array.prototype.slice.call(document.querySelectorAll('[data-scroll-reading]'));
    var vh = window.innerHeight;
    for (var i = 0; i < readEls.length; i++) {
      var el = readEls[i], r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) continue;
      var st = readCur.get(el);
      if (st && st.p < 0.99 && st.tg > st.p + 0.015) return true;
    }
    return false;
  }

  // ---------- HERO ----------
  function heroFrame(p) {
    var h = C.hero;
    if (!h) return;
    var stage = h.stage;
    setVar(stage, '--intro', (1 - ss(0.86, 0.97, p)).toFixed(4));
    setVar(stage, '--hero-light', ss(0.35, 0.85, p).toFixed(4));
    setVar(stage, '--object', (1 - ss(0.7, 0.92, p)).toFixed(4));
    setVar(stage, '--open', '0');
    setVar(stage, '--pour', '0');
    setVar(stage, '--source', '0');
    setVar(stage, '--nature-copy', '0');
    setVar(stage, '--line', (p * 100).toFixed(2) + '%');
    setVar(h.el, '--scene-exit', ss(0.92, 1, p).toFixed(4));
    setVar(h.el, '--nature-exit', '0');
    setRead(h.desc, h.mob.matches ? ss(0.02, 0.30, p) : ss(0.04, 0.52, p));
    if (h.introRight) setOp(h.introRight, (1 - ss(0.78, 0.95, p)).toFixed(3));
  }

  // ---------- TERRITORY (flow-life, flow-everyday) ----------
  function territory(t, p) {
    var stage = t.stage;
    setVar(t.section, '--territory-progress', (p * 100).toFixed(2) + '%');
    var panels = t.panels;
    var n = panels.length || 1;
    var act = 1 / n, best = 0, bestOp = -1;
    panels.forEach(function (panel, i) {
      var a0 = i * act, a1 = (i + 1) * act;
      var local = clamp((p - a0) / (a1 - a0));
      var fin = i === 0 ? 1 : ss(a0 - 0.06, a0 + 0.02, p);
      var fout = i === n - 1 ? 1 : (1 - ss(a1 - 0.02, a1 + 0.12, p));
      var op = fin * fout;
      var copy = op * ss(0.02, 0.3, local) * (i === n - 1 ? 1 : (1 - ss(0.85, 1, local)));
      var drift = clamp(local * 0.5);
      var title = ss(0.04, 0.4, local);
      var body = ss(0.15, 0.55, local);
      var el = panel.el;
      setVar(el, '--panel-opacity', op.toFixed(4));
      setVar(el, '--copy-opacity', copy.toFixed(4));
      setVar(el, '--panel-drift', drift.toFixed(4));
      setVar(el, '--ritual-progress', local.toFixed(4));
      setVar(el, '--title-reveal', title.toFixed(4));
      setVar(el, '--body-reveal', body.toFixed(4));
      setVar(el, '--copy-rise', ((1 - ss(0.05, 0.45, local)) * 28).toFixed(2) + 'px');
      setRead(panel.read, ss(0.2, 0.8, local));
      var running = op > 0.6;
      setAttr(el, 'data-running', String(running));
      setAttr(el, 'aria-hidden', String(op < 0.5));
      if (op < 0.05) el.setAttribute('inert', ''); else el.removeAttribute('inert');
      var video = panel.video;
      if (video) {
        setOp(video, op.toFixed(3));
        manageVideo(video, op > 0.1);
        setAttr(video, 'data-playback', op > 0.55 ? 'playing' : 'paused');
      }
      if (op > bestOp) { bestOp = op; best = i; }
    });
    var shot = panels[best] && panels[best].el.getAttribute('data-shot');
    if (shot && t.section.getAttribute('data-active-shot') !== shot) {
      t.section.setAttribute('data-active-shot', shot);
      t.section.setAttribute('data-surf-visible', String(shot === 'surf' && bestOp > 0.6));
      t.section.setAttribute('data-surf-playing', String(shot === 'surf' && bestOp > 0.6));
    }
    setAttr(stage, 'data-pinned', String(p > 0.001 && p < 0.999));
  }

  // ---------- BLUE ZONES journey ----------
  var bzNames = [
    ['Okinawa', 'Japan'], ['Sardinia', 'Italy'], ['Ikaria', 'Greece'],
    ['Loma Linda', 'California, USA'], ['Nicoya', 'Costa Rica']
  ];
  function bzFrame(p) {
    var b = C.bz;
    if (!b) return;
    var stage = b.stage;
    setVar(b.el, '--bz-progress', (p * 100).toFixed(2) + '%');
    setVar(b.el, '--bz-zoom', ss(0.5, 0.95, p).toFixed(4));
    var cf = Math.min(p * 5, 4.999);
    var ch = clamp(Math.floor(cf), 0, 4);
    setAttr(b.el, 'data-chapter', String(ch));
    b.pins.forEach(function (pin, i) {
      setAttr(pin, 'data-active', String(i === ch));
      // continuous crossfade: pins fade by distance to the fractional chapter position
      setOp(pin, clamp(1.15 - Math.abs(i - cf), 0, 1).toFixed(3));
    });
    if (b.target) setOp(b.target, ch === 4 ? '1' : '0');
    b.lis.forEach(function (li, i) { setAttr(li, 'data-active', String(i === ch)); });
    if (b.num) { var t1 = '0' + (ch + 1) + ' / 05'; if (b.num.textContent !== t1) b.num.textContent = t1; }
    if (b.nm) { if (b.nm.textContent !== bzNames[ch][0]) b.nm.textContent = bzNames[ch][0]; }
    if (b.ct) { if (b.ct.textContent !== bzNames[ch][1]) b.ct.textContent = bzNames[ch][1]; }
    setRead(b.worldRead, ss(0.02, 0.4, p));
    setRead(b.nicoyaRead, ss(0.4, 0.9, p));
    setAttr(stage, 'data-pinned', String(p > 0.001 && p < 0.999));
  }

  // ---------- BLUE ZONE LIFE (flow-essential) ----------
  var lastBeat = 0;
  function blFrame(p, enterVis) {
    var b = C.bl;
    if (!b) return;
    var stage = b.stage;
    setVar(stage, '--life-progress', p.toFixed(4));
    var shots = b.shots;
    var n = shots.length || 1, act = 1 / n, ch = clamp(Math.floor(p * n), 0, n - 1);
    lastBeat = ch;
    setAttr(b.el, 'data-beat', String(ch));
    Array.prototype.forEach.call(b.beats, function (bt, i) { setAttr(bt, 'data-active', String(i === ch)); });
    shots.forEach(function (shot, i) {
      var a0 = i * act, a1 = (i + 1) * act;
      var local = clamp((p - a0) / (a1 - a0));
      var fin = i === 0 ? 1 : ss(a0 - 0.04, a0 + 0.04, p);
      var fout = i === n - 1 ? 1 : (1 - ss(a1 - 0.04, a1 + 0.04, p));
      var op = fin * fout;
      setVar(shot.el, '--film-opacity', op.toFixed(4));
      if (shot.video) {
        setOp(shot.video, op.toFixed(3));
        manageVideo(shot.video, op > 0.1);
      }
      // Still frames: the shot wrapper's --film-opacity already drives the
      // crossfade (with the CSS transition on .blue-life-shot). Pinning the
      // img at opacity 1 avoids multiplying two scroll-driven opacities,
      // which dimmed both scenes mid-fade and made the fade trail the scroll.
      if (shot.img) setOp(shot.img, '1');
      var copy = shot.copy;
      if (copy) {
        // Copy opacity tracks the shot's --film-opacity exactly so text and
        // image switch together; .blue-life-copy gets the same 0.9s opacity
        // transition as .blue-life-shot in CSS so they land in sync.
        var lc = op;
        if (i === 0) lc = Math.max(lc, enterVis * (1 - ss(0, 0.12, p)) * 0.95);
        setVar(copy, '--life-copy', lc.toFixed(4));
        setVar(copy, '--life-rise', '0px');
        setRead(shot.read, ss(0.15, 0.75, local));
        setAttr(copy, 'aria-hidden', String(lc < 0.5));
        if (lc < 0.05) copy.setAttribute('inert', ''); else copy.removeAttribute('inert');
      }
    });
    setAttr(stage, 'data-pinned', String(p > 0.001 && p < 0.999));
  }

  // ---------- MINERAL / WATER CINEMA (flow-h2o) ----------
  function h2oFrame(p) {
    var h = C.h2o;
    if (!h) return;
    var stage = h.stage;
    setVar(stage, '--pour-progress', p.toFixed(4));
    setVar(stage, '--pour-finish', ss(0.72, 1, p).toFixed(4));
    setVar(h.el, '--scene-exit', ss(0.85, 1, p).toFixed(4));
    if (h.video) {
      var vin = ss(0.08, 0.5, p);
      setOp(h.video, vin.toFixed(3));
      scrub(h.video, p);
    }
    if (h.poster) setOp(h.poster, (1 - ss(0.08, 0.5, p)).toFixed(3));
    h.minerals.forEach(function (el, i) {
      setVar(el, '--mineral-reveal', ss(0.28 + i * 0.13, 0.45 + i * 0.13, p).toFixed(4));
    });
    setRead(h.read, ss(0.02, 0.25, p));
    setAttr(stage, 'data-pinned', String(p > 0.001 && p < 0.999));
  }

  // ---------- PRODUCT FINALE (flow-water) ----------
  var burstDone = false;
  function fwFrame(p) {
    var f = C.fw;
    if (!f) return;
    var stage = f.stage;
    setVar(stage, '--return-world', (1 - ss(0.04, 0.34, p)).toFixed(4));
    setVar(stage, '--return-studio', ss(0.18, 0.48, p).toFixed(4));
    setVar(stage, '--return-model', ss(0.34, 0.62, p).toFixed(4));
    setVar(stage, '--product-rise', ss(0.5, 0.85, p).toFixed(4));
    setVar(stage, '--pair-progress', ss(0.58, 0.9, p).toFixed(4));
    setVar(stage, '--final-copy', ss(0.74, 1, p).toFixed(4));
    setVar(stage, '--recap-copy', ss(0.5, 0.82, p).toFixed(4));
    if (f.eff) {
      var pair = ss(0.58, 0.9, p);
      if (pair > 0.92 && !burstDone) { f.eff.setAttribute('data-burst', 'true'); burstDone = true; }
      if (pair < 0.4) burstDone = false;
    }
    setAttr(stage, 'data-pinned', String(p > 0.001 && p < 0.999));
  }

  // ---------- HANDOFFS (crossfade between pinned stages) ----------
  var handoffStages = Array.prototype.slice.call(document.querySelectorAll('[data-handoff="true"]'));
  var handoffSmooth = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
  var handoffBusy = false;
  // Measure pass: all getBoundingClientRect/visibleFraction reads happen here,
  // before any style writes — avoids forced synchronous layout every frame.
  function measureHandoffs() {
    var blStage = C.bl && C.bl.stage;
    var vhNow = vh();
    return handoffStages.map(function (stage) {
      if (stage === blStage) {
        var br = C.bl.el.getBoundingClientRect();
        var entry = clamp((vhNow - br.top) / vhNow);
        return {
          stage: stage, bl: true, entry: entry,
          incoming: br.top > 0 && br.top < vhNow,
          pinned: br.top <= 1,
          offscreen: entry < 0.02, inert: entry < 0.03,
          target: ss(0.08, 0.92, entry)
        };
      }
      var f = visibleFraction(stage);
      var r = stage.getBoundingClientRect();
      return {
        stage: stage, bl: false, f: f,
        pinned: r.top <= 1 && r.bottom >= vhNow - 1,
        offscreen: f < 0.02, inert: f < 0.03,
        target: ss(0, 0.9, f)
      };
    });
  }
  function applyHandoffs(measured) {
    measured.forEach(function (m) {
      var stage = m.stage;
      if (m.bl) {
        // Elements stage enters from below the fold — pin it fixed during the
        // entry window so hero -> Wildamore crossfades instead of wiping
        stage.classList.toggle('is-incoming', m.incoming);
        var btarget = m.target;
        var bprev = handoffSmooth ? (handoffSmooth.get(stage) || 0) : btarget;
        var bo = bprev + (btarget - bprev) * 0.16;
        if (Math.abs(bo - btarget) > 0.002) handoffBusy = true;
        if (handoffSmooth) handoffSmooth.set(stage, bo);
        setVar(stage, '--handoff-opacity', bo.toFixed(4));
        setVar(stage, '--handoff-copy', ss(0.2, 0.75, bo).toFixed(4));
        setVar(stage, '--handoff-exit-copy', ss(0, 0.55, bo).toFixed(4));
        setAttr(stage, 'data-offscreen', String(m.offscreen));
        setAttr(stage, 'data-pinned', String(m.pinned));
        if (m.inert) stage.setAttribute('inert', ''); else stage.removeAttribute('inert');
        return;
      }
      var target = m.target;
      var prev = handoffSmooth ? (handoffSmooth.get(stage) || 0) : target;
      var o = prev + (target - prev) * 0.16;
      if (Math.abs(o - target) > 0.002) handoffBusy = true;
      if (handoffSmooth) handoffSmooth.set(stage, o);
      setVar(stage, '--handoff-opacity', o.toFixed(4));
      setVar(stage, '--handoff-copy', ss(0.2, 0.75, o).toFixed(4));
      setVar(stage, '--handoff-exit-copy', ss(0, 0.55, o).toFixed(4));
      setAttr(stage, 'data-offscreen', String(m.offscreen));
      setAttr(stage, 'data-pinned', String(m.pinned));
      if (m.inert) stage.setAttribute('inert', ''); else stage.removeAttribute('inert');
      if (stage.style.opacity !== '') stage.style.opacity = '';
    });
  }

  var M = {};
  function measure() {
    if (!C) buildCache();
    M.heroP = C.hero ? progress(C.hero.el) : 0;
    M.blP = C.bl ? progress(C.bl.el) : 0;
    M.blEnter = 0; M.blTop = -1e9; M.blBottom = 1e9;
    if (C.bl) {
      var br = C.bl.el.getBoundingClientRect();
      M.blTop = br.top; M.blBottom = br.bottom;
      var sr = C.bl.stage.getBoundingClientRect();
      M.blEnter = clamp((vh() - sr.top) / vh());
    }
    M.terr = C.terr.map(function (t) { return progress(t.section); });
    M.bzP = C.bz ? progress(C.bz.el) : 0;
    M.h2oP = C.h2o ? progress(C.h2o.el) : 0;
    M.fwP = C.fw ? progress(C.fw.el) : 0;
    M.handoffs = measureHandoffs();
  }

  function frame() {
    measure();
    if (C.hero) heroFrame(M.heroP);
    if (C.bl) {
      blFrame(M.blP, M.blEnter);
      if (M.blTop < vh() && M.blBottom > vh() * 0.65) {
        setSectionSound(SOUND_FILES[lastBeat] || 'wildamore');
      }
    }
    for (var i = 0; i < C.terr.length; i++) territory(C.terr[i], M.terr[i]);
    if (C.bz) bzFrame(M.bzP);
    if (C.h2o) h2oFrame(M.h2oP);
    if (C.fw) fwFrame(M.fwP);
    applyHandoffs(M.handoffs);
  }

  // continuous rAF loop — keeps lerped handoffs converging even after scroll stops.
  // When scroll position is unchanged and all handoff lerps have settled, skip
  // the whole frame: every frame() call does getBoundingClientRect + dozens of
  // style writes, which was burning CPU even when the page sat still.
  var lastY = -1;
  function loop() {
    var y = window.scrollY || document.documentElement.scrollTop;
    if (y !== lastY || handoffBusy) {
      lastY = y;
      handoffBusy = false;
      frame();
    }
    requestAnimationFrame(loop);
  }

  // ---------- fallback poster for the hero landscape video ----------
  function wireVideoFallbacks() {
    var land = document.querySelector('.flow-landscape');
    if (land && !land.dataset.fbWired) {
      land.dataset.fbWired = '1';
      var poster = land.getAttribute('poster');
      if (poster) {
        var img = document.createElement('img');
        img.src = poster;
        img.alt = '';
        img.setAttribute('aria-hidden', 'true');
        img.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;';
        land.parentNode.insertBefore(img, land);
        var hide = function () { img.style.display = 'none'; };
        land.addEventListener('playing', hide);
        land.addEventListener('loadeddata', hide);
        land.addEventListener('error', function () { img.style.display = 'block'; });
      }
      land.load();
    }
    // lazy-load videos: fetch each clip only when it nears the viewport.
    // preload="none" in the markup + this observer keep ~70MB of mp4s from
    // buffering all at once on page load (that spike caused post-load scroll jank).
    // play()/scrub() still work — they trigger loading on demand as a fallback.
    if (!wireVideoFallbacks._lazy && 'IntersectionObserver' in window) {
      wireVideoFallbacks._lazy = true;
      var vidIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          vidIO.unobserve(en.target);
          try { en.target.load(); } catch (e) {}
        });
      }, { rootMargin: '125% 0px' });
      document.querySelectorAll('video').forEach(function (v) {
        if (v === land) return; // hero clip loads eagerly above
        vidIO.observe(v);
      });
    } else if (!wireVideoFallbacks._lazy) {
      wireVideoFallbacks._lazy = true;
      document.querySelectorAll('video').forEach(function (v) { try { v.load(); } catch (e) {} });
    }
  }

  // ---------- size the header notch pill to fit the nav ----------
  function sizeNotch() {
    var bar = document.querySelector('.morpho-notch-bar');
    var glass = document.querySelector('.morpho-notch-glass');
    var shape = document.querySelector('.morpho-notch-shape');
    if (!bar || !glass || !shape || !bar.getClientRects().length) return;
    // pill is 44px wider than the bar and offset left:-22px (see site CSS)
    var w = Math.ceil(bar.offsetWidth + 44);
    var dFill = 'M0,0 A22,22 0 0 1 22,22 L22,44 A18,18 0 0 0 40,62 L' + (w - 40) + ',62 A18,18 0 0 0 ' + (w - 22) + ',44 L' + (w - 22) + ',22 A22,22 0 0 1 ' + w + ',0 Z';
    var dEdge = dFill.slice(0, -2);
    glass.style.width = w + 'px';
    glass.style.clipPath = 'path("M 0 0 A 22 22 0 0 1 22 22 L 22 44 A 18 18 0 0 0 40 62 L ' + (w - 40) + ' 62 A 18 18 0 0 0 ' + (w - 22) + ' 44 L ' + (w - 22) + ' 22 A 22 22 0 0 1 ' + w + ' 0 Z")';
    shape.style.width = w + 'px';
    shape.setAttribute('viewBox', '0 0 ' + w + ' 62');
    shape.querySelectorAll('path').forEach(function (p) {
      p.setAttribute('d', p.classList.contains('morpho-notch-edge') ? dEdge : dFill);
    });
  }

  // ---------- INSTAGRAM controls + mobile menu ----------
  function wireChrome() {
    var track = document.getElementById('instagram-posts');
    var controls = document.querySelector('.instagram-gallery_controls__5w4Xq');
    if (track && controls) {
      var btns = controls.querySelectorAll('button');
      var w = function () { var c = track.querySelector('.instagram-gallery_card__GllSd'); return c ? c.offsetWidth + 12 : 320; };
      var update = function () {
        var max = track.scrollWidth - track.clientWidth;
        if (btns[0]) btns[0].disabled = track.scrollLeft <= 4;
        if (btns.length > 1) btns[btns.length - 1].disabled = track.scrollLeft >= max - 4;
      };
      if (btns[0]) btns[0].addEventListener('click', function () { track.scrollBy({ left: -w(), behavior: 'smooth' }); });
      if (btns[btns.length - 1] && btns.length > 1) btns[btns.length - 1].addEventListener('click', function () { track.scrollBy({ left: w(), behavior: 'smooth' }); });
      track.addEventListener('scroll', update, { passive: true });
      update();
    }
    var wrap = document.querySelector('.finale-sparkling-wrap');
    var eff = document.querySelector('.sparkling-effervescence');
    if (wrap && eff) {
      wrap.addEventListener('click', function () {
        if (eff.getAttribute('data-burst') === 'true') {
          eff.setAttribute('data-burst', 'false');
          requestAnimationFrame(function () { requestAnimationFrame(function () { eff.setAttribute('data-burst', 'true'); }); });
        } else eff.setAttribute('data-burst', 'true');
      });
    }
    sizeNotch();
    var header = document.querySelector('.morpho-header');
    if (header) {
      header.querySelectorAll('button').forEach(function (b) {
        b.addEventListener('click', function () {
          if (b.closest('.morpho-main-nav, .flow-language, .morpho-header-actions a, .morpho-mobile-trigger')) return;
          header.setAttribute('data-open', header.getAttribute('data-open') === 'true' ? 'false' : 'true');
        });
      });
      header.querySelectorAll('.morpho-main-nav a, .morpho-main-nav button').forEach(function (el) {
        el.addEventListener('click', function () { header.setAttribute('data-open', 'false'); });
      });
      document.addEventListener('click', function (e) {
        if (header.getAttribute('data-open') === 'true' && !e.target.closest('.morpho-header')) {
          header.setAttribute('data-open', 'false');
        }
      });
    }
  }

  window.addEventListener('resize', function () { lastY = -1; });
  // ---------- ambient section audio ----------
  var SOUND_FILES = ['wildamore', 'siren', 'ember', 'horizon', 'summit', 'mirage', 'halcyon', 'astoria'];
  var soundOn = false, currentSound = null;
  var soundEls = {};
  window.__meridyanSnd = soundEls; // debug/testing hook
  function soundEl(name) {
    if (!soundEls[name]) {
      var a = new Audio('assets/user/sounds/' + name + '.mp3');
      a.loop = true; a.volume = 0; a.preload = 'auto';
      soundEls[name] = a;
    }
    return soundEls[name];
  }
  function fadeVol(a, target, dur, done) {
    var from = a.volume, t0 = performance.now();
    cancelAnimationFrame(a._fr);
    (function step(t) {
      var k = Math.min(1, (t - t0) / dur);
      a.volume = Math.max(0, Math.min(1, +(from + (target - from) * k).toFixed(3)));
      if (k < 1) a._fr = requestAnimationFrame(step);
      else if (done) done();
    })(t0);
  }
  var soundDucked = false;
  function applySoundLevels(name) {
    Object.keys(soundEls).forEach(function (k) {
      var a = soundEls[k];
      fadeVol(a, k === name ? 0.1 : 0, k === name ? 700 : 400);
    });
  }
  function setSectionSound(name) {
    if (!name) return;
    if (name === currentSound) {
      if (soundDucked) { soundDucked = false; applySoundLevels(name); }
      return;
    }
    currentSound = name;
    soundDucked = false;
    // all tracks keep playing silently — switching is a pure volume crossfade
    applySoundLevels(name);
    if (soundOn) soundEl(name).play().catch(function () {});
  }
  function duckSounds() {
    if (!soundOn || soundDucked) return;
    soundDucked = true;
    Object.keys(soundEls).forEach(function (k) { fadeVol(soundEls[k], 0, 1600); });
  }
  var sndPreload = false;
  function preloadSounds() {
    if (sndPreload) return;
    sndPreload = true;
    SOUND_FILES.forEach(function (n) { soundEl(n).load(); });
  }
  function setSoundEnabled(on) {
    soundOn = on;
    try{localStorage.setItem("meridyanSound",on?"1":"0");}catch(e){}
    if (on) {
      soundDucked = false;
      preloadSounds();
      var name = currentSound || SOUND_FILES[lastBeat] || 'wildamore';
      currentSound = name;
      SOUND_FILES.forEach(function (n) {
        var a = soundEl(n);
        a.play().catch(function () {});
        fadeVol(a, n === name ? 0.1 : 0, n === name ? 600 : 300);
      });
    } else {
      soundDucked = false;
      Object.keys(soundEls).forEach(function (k) { var a = soundEls[k]; fadeVol(a, 0, 350, function () { a.pause(); }); });
    }
  }

  // ---------- sound toggle ----------
  var VOL_X = '<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"></path><line x1="22" x2="16" y1="9" y2="15"></line><line x1="16" x2="22" y1="9" y2="15"></line>';
  var VOL_2 = '<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"></path><path d="M16 9a5 5 0 0 1 0 6"></path><path d="M19.364 18.364a9 9 0 0 0 0-12.728"></path>';
  function syncSoundBtn(btn, on) {
    btn.setAttribute('aria-pressed', String(on));
    btn.setAttribute('aria-label', on ? 'Turn sound off' : 'Turn sound on');
    var svg = btn.querySelector('svg');
    if (svg) {
      svg.innerHTML = on ? VOL_2 : VOL_X;
      svg.classList.toggle('lucide-volume-x', !on);
      svg.classList.toggle('lucide-volume-2', on);
    }
    var span = btn.querySelector('span');
    if (span) span.textContent = on ? 'Sound On' : 'Sound Off';
  }
  function wireSound() {
    var player = document.querySelector('.site-player');
    var btns = document.querySelectorAll('.site-sound-toggle');
    if (!player || !btns.length) return;
    btns.forEach(function (btn) {
      if (btn.dataset.wired) return;
      btn.dataset.wired = '1';
      btn.addEventListener('click', function () {
        var on = btn.getAttribute('aria-pressed') !== 'true';
        btns.forEach(function (b) { syncSoundBtn(b, on); });
        player.setAttribute('data-sound', on ? 'on' : 'off');
        setSoundEnabled(on);
      });
    });
  }

  // ---------- autoplay: cinematic auto-scroll through the whole page ----------
  var PLAY_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-play" aria-hidden="true"><path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"></path></svg>';
  var PAUSE_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-pause" aria-hidden="true"><rect x="14" y="3" width="5" height="18" rx="1"></rect><rect x="5" y="3" width="5" height="18" rx="1"></rect></svg>';
  var AUTO_SPEED = 190; // px per second — matches MORPHO's cinematic pace
  function wireAutoplay() {
    var btn = document.querySelector('.site-autoplay');
    var player = document.querySelector('.site-player');
    if (!btn || !player || btn.dataset.wired) return;
    btn.dataset.wired = '1';
    var playing = false, raf = 0, last = 0;
    function setState(on) {
      autoplayActive = on;
      btn.setAttribute('aria-pressed', String(on));
      btn.setAttribute('aria-label', on ? 'Pause experience' : 'Play experience');
      btn.innerHTML = (on ? PAUSE_SVG : PLAY_SVG) + '<span>' + (on ? 'Pause' : 'Play') + '</span>';
      player.setAttribute('data-autoplay', on ? 'true' : 'false');
    }
    function tick(t) {
      if (!playing) return;
      if (!last) last = t;
      var dt = (t - last) / 1000; last = t;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var y = window.scrollY || document.documentElement.scrollTop;
      if (y >= max - 2) { stop(); window.scrollTo({ top: max, behavior: 'instant' }); return; }
      var speed = readPending() ? 55 : AUTO_SPEED;
      window.scrollTo({ top: y + speed * dt, behavior: 'instant' });
      raf = requestAnimationFrame(tick);
    }
    function start() {
      if (playing) return;
      playing = true; last = 0; setState(true);
      raf = requestAnimationFrame(tick);
    }
    function stop() {
      playing = false; cancelAnimationFrame(raf); setState(false);
    }
    btn.addEventListener('click', function () {
      // aria-pressed is the visible state — trust it over the closure flag
      // so a desync can never make "Pause" restart the scroll instead.
      if (btn.getAttribute('aria-pressed') === 'true') stop(); else start();
    });
    // any manual scroll input takes over and pauses the auto-play
    ['wheel', 'touchstart', 'keydown'].forEach(function (ev) {
      window.addEventListener(ev, function () { if (playing) stop(); }, { passive: true });
    });
  }

  window.addEventListener('load', function () { wireVideoFallbacks(); wireChrome(); wireSound(); wireAutoplay(); });
  window.addEventListener('resize', sizeNotch);
  document.addEventListener('DOMContentLoaded', function () { wireVideoFallbacks(); wireChrome(); wireSound(); wireAutoplay(); });
  requestAnimationFrame(loop);
})();
