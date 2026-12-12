/* Copied from the en2 Starling workbench player (2026-11-17) with three Living Textbook hooks (LAB_DIRECT, LAB_ON_DONE, window.WB).
   Workbench player: a hands-on workshop on a working model, in chapters.
   load.js supplies window.WORKBENCH ({lang: lesson}), window.WORKBENCH_LANGS,
   window.STORY_FILES (signed links to the voice files) and the figure, whose
   script sets window.FIG (views, anchors and op(name) for every change the
   lesson asks for). Progress lives for one visit only. */
(function () {
  "use strict";
  var LESSONS = window.WORKBENCH;
  var LANGS = window.WORKBENCH_LANGS || [{ code: "en", name: "English" }];
  var FIG = window.FIG;
  var FILES = window.STORY_FILES.files;
  var L, UI;
  var $ = function (id) { return document.getElementById(id); };
  var body = document.body;
  var svg = FIG.svg;
  var stage = $("stage"), focus = $("focus");
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- voice ---------- */
  var audio = new Audio();
  // "Hear again" lights up while Ravi speaks, so a tap on it shows a result
  ["playing", "pause", "ended", "emptied", "error"].forEach(function (type) {
    audio.addEventListener(type, function () { $("replay").classList.toggle("speaking", type === "playing"); });
  });
  audio.preload = "auto";
  var muted = false;
  // file name: FNV-1a of the line, the same function the voice script uses
  function hashOf(text) {
    var h = 0x811c9dc5;
    for (var i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return ("0000000" + h.toString(16)).slice(-8);
  }
  function voiceOf(text) { return FILES["say/" + hashOf(text) + ".mp3"]; }
  var voiceToken = 0;
  // speak(text, then): `then` runs when the line ends, never when it is cut off or muted
  function speak(text, then) {
    voiceToken++;
    var token = voiceToken;
    audio.pause();
    audio.onended = null;
    if (!text || muted) return;
    var src = voiceOf(text);
    if (!src) { if (then) then(); return; }   // Living Textbook: a line without a voice file is skipped, not waited for
    audio.src = src;
    audio.onended = function () { if (token === voiceToken && then) then(); };
    audio.play().catch(function () {});
  }
  function speakAll(texts, each, then) {
    if (!texts.length) { if (then) then(); return; }
    if (each) each(0);
    speak(texts[0], function () {
      speakAll(texts.slice(1), each && function (i) { each(i + 1); }, then);
    });
  }
  // what "Hear again" plays: the current line, or the question with its answers
  var replay = function () {};
  function say(text) {
    replay = function () { speak(text); };
    speak(text);
  }
  // a short rising chime for a finished chapter, made here so it costs no download
  function chime() {
    if (muted || !window.AudioContext) return;
    var ctx = new AudioContext();
    [523.25, 659.25, 783.99].forEach(function (f, i) {
      var o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * 0.14;
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.18, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.65);
    });
    setTimeout(function () { ctx.close(); }, 1500);
  }
  function setMuted(on) {
    muted = on;
    if (on) { voiceToken++; audio.pause(); }
    ["mute", "m_mute"].forEach(function (id) {
      var b = $(id);
      b.setAttribute("aria-pressed", on ? "true" : "false");
      b.querySelector("use").setAttribute("href", on ? "#i-muted" : "#i-sound");
      b.querySelector("span").textContent = on ? UI.sound : UI.mute;
    });
  }
  // prefetch a chapter's lines so a slow connection does not leave Ravi silent mid-job
  function prefetch(chapter) {
    var out = [chapter.intro, chapter.done, L.end.heading];
    chapter.steps.forEach(function (s) {
      s.tasks.forEach(function (t) {
        out.push(t.say);
        if (t.ok) out.push(t.ok.say);
        Object.keys(t.wrong || {}).forEach(function (k) { out.push(t.wrong[k].say); });
        (t.choices || []).forEach(function (c) {
          out.push(c.text, c.say);
          if (FILES[c.pic]) new Image().src = FILES[c.pic];
        });
      });
    });
    out.filter(Boolean).forEach(function (text) {
      var l = document.createElement("link");
      l.rel = "prefetch";
      if (!voiceOf(text)) return;
      l.href = voiceOf(text);
      document.head.appendChild(l);
    });
  }

  /* ---------- camera ---------- */
  var cam = FIG.views.all.slice();
  var camFrom = null, camTo = null, camT0 = 0, camDur = 900, camRaf = 0;
  // the model fills the screen; a view is framed inside #focus, the part the top bar and the card leave free
  function fitAspect(r) {
    var box = stage.getBoundingClientRect(), f = focus.getBoundingClientRect();
    var fw = Math.max(1, f.width), fh = Math.max(1, f.height);
    var x = r[0], y = r[1], w = r[2], h = r[3];
    if (w / h < fw / fh) { var nw = h * fw / fh; x -= (nw - w) / 2; w = nw; }
    else { var nh = w * fh / fw; y -= (nh - h) / 2; h = nh; }
    var unit = w / fw;
    return [x - (f.left - box.left) * unit, y - (f.top - box.top) * unit, box.width * unit, box.height * unit];
  }
  function applyCam(r) {
    cam = r;
    svg.setAttribute("viewBox", r.map(function (v) { return v.toFixed(1); }).join(" "));
    placeChips();
    placePointer();
    placeDrop();
  }
  var viewName = "all";
  function view(name, instant) {
    viewName = name || viewName;
    var target = fitAspect(FIG.views[viewName] || FIG.views.all);
    cancelAnimationFrame(camRaf);
    if (instant || reduced) { applyCam(target); return; }
    camFrom = cam.slice();
    camTo = target;
    camT0 = performance.now();
    var tick = function (now) {
      var t = Math.min(1, (now - camT0) / camDur);
      var e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      applyCam(camFrom.map(function (v, i) { return v + (camTo[i] - v) * e; }));
      if (t < 1) camRaf = requestAnimationFrame(tick);
    };
    camRaf = requestAnimationFrame(tick);
  }
  window.addEventListener("resize", function () { view(viewName, true); });

  /* ---------- chips pinned to parts ---------- */
  var chipLayer = $("chips");
  var chips = [];
  function setChips(list) {
    chipLayer.textContent = "";
    chips = (list || []).map(function (c) {
      var el = document.createElement("span");
      el.className = "chip-tag" + (c.side ? " " + c.side : "") + (c.gold ? " gold" : "");
      el.textContent = c.text;
      chipLayer.appendChild(el);
      return { el: el, at: c.at, point: c.point, side: c.side, gold: c.gold };
    });
    placeChips();
  }
  function toScreen(p) {
    var m = svg.getScreenCTM();
    if (!m) return null;
    var host = stage.getBoundingClientRect();
    return [m.a * p[0] + m.c * p[1] + m.e - host.left, m.b * p[0] + m.d * p[1] + m.f - host.top];
  }
  function placeChips() {
    var host = stage.getBoundingClientRect(), f = focus.getBoundingClientRect();
    chips.forEach(function (c) {
      var p = c.point || FIG.anchors[c.at];
      var s = p && toScreen(p);
      // a part the camera has left behind, or one under the card, keeps no label
      if (!s || s[0] < f.left - host.left || s[1] < f.top - host.top || s[0] > f.right - host.left || s[1] > f.bottom - host.top) { c.el.hidden = true; return; }
      c.el.hidden = false;
      c.el.style.transform = "translate(" + s[0].toFixed(1) + "px," + s[1].toFixed(1) + "px)";
      // a side label that would run off the stage goes on the other side of its part
      if (!c.side) return;
      c.el.className = "chip-tag " + c.side + (c.gold ? " gold" : "");
      var r = c.el.getBoundingClientRect();
      if (c.side === "left" ? r.left < host.left : r.right > host.right) c.el.className = "chip-tag " + (c.side === "left" ? "right" : "left") + (c.gold ? " gold" : "");
    });
  }

  /* ---------- the pointer: a hand on the part to tap ---------- */
  var pointerAt = null;
  function pointAt(id) {
    pointerAt = id;
    $("pointer").hidden = !id;
    placePointer();
  }
  function placePointer() {
    if (!pointerAt) return;
    var anchor = FIG.anchors[pointerAt] || FIG.anchors["db-" + pointerAt];
    var host = stage.getBoundingClientRect();
    var spot = anchor && toScreen(anchor);
    if (!spot) {
      var rects = visibleRects(pointerAt);
      if (!rects.length) { $("pointer").hidden = true; return; }
      var l = Math.min.apply(null, rects.map(function (r) { return r.left; }));
      var t = Math.min.apply(null, rects.map(function (r) { return r.top; }));
      var rr = Math.max.apply(null, rects.map(function (r) { return r.right; }));
      var b = Math.max.apply(null, rects.map(function (r) { return r.bottom; }));
      spot = [(l + rr) / 2 - host.left, (t + b) / 2 - host.top];
    }
    $("pointer").hidden = false;
    // `translate`, not `transform`: the ring's `scale` animation must not scale the position
    $("pointer").style.translate = spot[0].toFixed(0) + "px " + spot[1].toFixed(0) + "px";
  }

  /* ---------- Living Textbook: drag and drop ----------
     Cards (and the red flag / OFF tag) are dragged onto a lit target on the bench. A wrong drop snaps back and
     says why; the tap logic below is unchanged and is reached through the same succeed()/miss() paths.
     window.LAB_DRAG = false in index.html switches the lab back to tapping. */
  var DRAG = window.LAB_DRAG !== false;
  var dropEl = document.createElement("div");
  dropEl.className = "droprg"; dropEl.hidden = true;
  dropEl.innerHTML = "<span></span>";
  stage.appendChild(dropEl);
  var dropAt = null, dropG = null;   // dropG: when set, the slot hugs that sign instead of a round ring
  function setDrop(at, label) {
    dropAt = at;
    dropG = null; dropEl.classList.remove("slot"); dropEl.style.width = dropEl.style.height = dropEl.style.margin = "";
    dropEl.hidden = !at;
    dropEl.classList.remove("over", "good", "quiet");
    dropEl.querySelector("span").textContent = label || "";
    placeDrop();
  }
  function placeDrop() {
    if (!dropAt) return;
    if (dropG) {   // a slot shaped to the sign: the whole board sign with a little room
      var sr = dropG.getBoundingClientRect(), pr = stage.getBoundingClientRect(), pad = 6;
      if (!sr.width) { dropEl.hidden = true; return; }
      dropEl.hidden = false; dropEl.classList.add("slot");
      dropEl.style.width = (sr.width + pad * 2) + "px"; dropEl.style.height = (sr.height + pad * 2) + "px"; dropEl.style.margin = "0";
      dropEl.style.translate = (sr.left - pr.left - pad).toFixed(0) + "px " + (sr.top - pr.top - pad).toFixed(0) + "px";
      return;
    }
    var s = FIG.anchors[dropAt] && toScreen(FIG.anchors[dropAt]);
    if (!s) { dropEl.hidden = true; return; }
    dropEl.hidden = false;
    dropEl.style.translate = s[0].toFixed(0) + "px " + s[1].toFixed(0) + "px";
  }
  function inDrop(x, y) {
    if (!dropAt || dropEl.hidden) return false;
    var r = dropEl.getBoundingClientRect();
    if (dropEl.classList.contains("slot")) return x >= r.left - 16 && x <= r.right + 16 && y >= r.top - 16 && y <= r.bottom + 16;
    var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    return Math.hypot(x - cx, y - cy) <= r.width / 2 + 14;
  }
  // makeDraggable(el, canDrag, over(x,y), drop(x,y) -> "ok" | "no" | "none", tapHint)
  // a card must never stay stuck to the pointer or dimmed: anything left over from a lost drag is cleared
  var dragActive = 0;
  function clearDragStuck() {
    if (dragActive > 0) return;
    [].forEach.call(document.querySelectorAll(".dragghost"), function (e) { e.remove(); });
    [].forEach.call(document.querySelectorAll(".dragsrc"), function (e) { e.classList.remove("dragsrc"); });
  }
  function makeDraggable(el, canDrag, over, drop, tapHint, mkGhost, srcEl) {
    var st = null;
    el.addEventListener("contextmenu", function (ev) { ev.preventDefault(); });
    el.addEventListener("pointerdown", function (ev) {
      if (ev.button > 0 || !canDrag()) return;
      if (st && st.g) { st.g.remove(); (srcEl || el).classList.remove("dragsrc"); dragActive = Math.max(0, dragActive - 1); }
      st = null; clearDragStuck();
      ev.preventDefault();
      try { el.setPointerCapture(ev.pointerId); } catch (e) {}
      var r = (srcEl || el).getBoundingClientRect();
      st = { id: ev.pointerId, x0: ev.clientX, y0: ev.clientY, dx: ev.clientX - r.left, dy: ev.clientY - r.top, w: r.width, h: r.height, l0: r.left, t0: r.top, g: null };
    });
    el.addEventListener("pointermove", function (ev) {
      if (!st || ev.pointerId !== st.id) return;
      if (ev.pointerType === "mouse" && ev.buttons === 0) { end(ev); return; }   // the button was let go outside the page
      if (!st.g) {
        if (Math.hypot(ev.clientX - st.x0, ev.clientY - st.y0) < 6) return;
        var g = mkGhost ? mkGhost() : el.cloneNode(true);
        g.classList.add("dragghost");
        g.style.cssText = "position:fixed;left:0;top:0;width:" + st.w + "px;height:" + st.h + "px;margin:0;z-index:60;pointer-events:none;";
        document.body.appendChild(g);
        if (g.classList.contains("dragcard")) { g.style.width = "9.5rem"; g.style.height = "auto"; st.dx = 76; st.dy = 70; }   // compact piece, held by its middle
        st.g = g; dragActive++; (srcEl || el).classList.add("dragsrc");
      }
      st.g.style.translate = (ev.clientX - st.dx) + "px " + (ev.clientY - st.dy) + "px";
      over(ev.clientX, ev.clientY);
    });
    function end(ev) {
      if (!st || ev.pointerId !== st.id) return;
      var s0 = st; st = null;
      if (!s0.g) { if (ev.type === "pointerup") setFeedback("miss", tapHint); return; }   // a tap, not a drag
      dragActive = Math.max(0, dragActive - 1);
      var res = "none", g = s0.g;
      try { over(-9999, -9999); res = drop(ev.clientX, ev.clientY); } catch (e) { res = "none"; }
      (srcEl || el).classList.remove("dragsrc");
      setTimeout(clearDragStuck, 1200);
      if (res === "ok") {
        var rr = dropEl && !dropEl.hidden ? dropEl.getBoundingClientRect() : null;
        if (rr && rr.width) {   // like a puzzle piece: it settles into the slot, then the real sign shows
          var gb = g.getBoundingClientRect();
          g.style.transition = "translate .22s var(--ease, ease)";
          g.style.translate = (rr.left + rr.width / 2 - gb.width / 2) + "px " + (rr.top + rr.height / 2 - gb.height / 2) + "px";
          setTimeout(function () { g.style.transition = "opacity .3s, scale .3s"; g.style.opacity = "0"; g.style.scale = ".85"; }, 260);
          setTimeout(function () { g.remove(); }, 600);
        } else {
          g.style.transition = "opacity .35s, scale .35s"; g.style.opacity = "0"; g.style.scale = ".6";
          setTimeout(function () { g.remove(); }, 400);
        }
      } else {
        g.style.transition = "translate .28s var(--ease, ease)";
        g.style.translate = s0.l0 + "px " + s0.t0 + "px";
        setTimeout(function () { g.remove(); }, 320);
      }
    }
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
    el.addEventListener("lostpointercapture", end);
  }

  /* ---------- tapping the model ---------- */
  var want = null; // { ids: {id: kind}, onHit }
  function visibleRects(id) {
    var out = [];
    svg.querySelectorAll('[data-hit="' + id + '"]').forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) out.push(r);
    });
    return out;
  }
  function distTo(r, x, y) {
    var dx = Math.max(r.left - x, 0, x - r.right);
    var dy = Math.max(r.top - y, 0, y - r.bottom);
    return Math.sqrt(dx * dx + dy * dy);
  }
  function glow(ids) {
    svg.querySelectorAll("[data-glow]").forEach(function (el) { el.removeAttribute("data-glow"); });
    (ids || []).forEach(function (id) {
      svg.querySelectorAll('[data-hit="' + id + '"]').forEach(function (el) { el.setAttribute("data-glow", ""); });
    });
  }
  svg.addEventListener("click", function (ev) {
    if (!want) return;
    if (DRAG && want.drag) { setFeedback("miss", want.dragHint); return; }   // drag tasks are not answered by a tap
    var under = ev.target.closest && ev.target.closest("[data-hit]");
    if (under && want.ids[under.getAttribute("data-hit")]) return want.onHit(under.getAttribute("data-hit"));
    var best = null, bestD = 26;
    Object.keys(want.ids).forEach(function (id) {
      visibleRects(id).forEach(function (r) {
        var d = distTo(r, ev.clientX, ev.clientY);
        if (d < bestD) { bestD = d; best = id; }
      });
    });
    if (!best) {
      if (under) want.onHit(null);
      return;
    }
    want.onHit(best);
  });

  /* ---------- panel ---------- */
  var chapterIndex = -1, stepIndex = -1, taskIndex = 0, mistakes = [], done = {};
  function chapter() { return L.chapters[chapterIndex]; }
  function fill(text, values) {
    return text.replace(/\{(\w+)\}/g, function (m, k) { return values[k] != null ? values[k] : m; });
  }
  function paintProgress() {
    var ol = $("progress");
    ol.textContent = "";
    var steps = chapter().steps;
    steps.forEach(function (s, i) {
      var li = document.createElement("li");
      li.title = s.title;
      if (i < stepIndex) li.className = "done";
      else if (i === stepIndex) li.className = "now";
      ol.appendChild(li);
    });
    $("stepno").textContent = stepIndex < 0
      ? fill(UI.chapter, { n: chapterIndex + 1 }) + " · " + chapter().kind
      : fill(UI.step, { chapter: chapterIndex + 1, n: stepIndex + 1, total: steps.length });
  }
  function setBubble(text) {
    $("bubble").textContent = text || "";
    $("ravi").hidden = !text;
  }
  // on a phone the job card is a short sheet: bring new feedback and buttons into view
  function revealEnd() {
    var panel = $("panel");
    requestAnimationFrame(function () { panel.scrollTo({ top: panel.scrollHeight, behavior: reduced ? "auto" : "smooth" }); });
  }
  function setFeedback(kind, text) {
    var f = $("feedback");
    f.className = "feedback" + (kind ? " " + kind : "");
    f.querySelector("span").textContent = text || "";
    f.hidden = !text;
    if (kind) {
      f.classList.remove("pop");
      void f.offsetWidth;
      f.classList.add("pop");
      revealEnd();
    }
  }
  var idleTimer = 0;
  function clearTask() {
    clearTimeout(idleTimer);
    clearDragStuck();
    want = null;
    glow([]);
    $("hint").hidden = true;
    $("choices").textContent = "";
    $("choices").hidden = true;
    $("actions").textContent = "";
    $("showme").hidden = true;
    pointAt(null);
    setDrop(null);
    [].forEach.call(svg.querySelectorAll(".sg.sil"), function (g) { g.classList.remove("sil"); });
    $("hint").querySelectorAll(".dragchip").forEach(function (c) { c.remove(); });
    setFeedback(null, "");
  }
  function button(label, onClick, ghost) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "btn" + (ghost ? " ghost" : "");
    b.innerHTML = '<span></span><svg><use href="#i-arrow"/></svg>';
    b.querySelector("span").textContent = label;
    b.addEventListener("click", onClick);
    $("actions").appendChild(b);
    revealEnd();
    return b;
  }
  function paintReadout() {
    var sign = $("readout");
    if (!sign) return;
    var key = FIG.readout();
    sign.dataset.state = key === "off" ? "off" : "on";
    sign.querySelector("use").setAttribute("href", key === "off" ? "#i-off" : "#i-sign");
    sign.querySelector("span").textContent = UI.readout[key] || "";
  }
  // "cam:<view>" moves the camera (Living Textbook: a wrong choice zooms to where its consequence shows)
  function run(ops, instant) { (ops || []).forEach(function (op) { if (op.indexOf("cam:") === 0) view(op.slice(4), instant); else FIG.op(op, instant); }); paintReadout(); }
  function logMistake(remember) {
    if (remember && mistakes.indexOf(remember) < 0) mistakes.push(remember);
  }

  // the board as every chapter before this one leaves it
  function setUpBoard(index) {
    FIG.reset();
    L.chapters.slice(0, index).forEach(function (c) {
      c.steps.forEach(function (s) {
        run(s.setup, true);
        s.tasks.forEach(function (t) {
          if (t.ok) { run(t.ok.do, true); run(t.ok.then, true); }
          run(t.after, true);
        });
      });
    });
    paintReadout();
  }

  function openChapter(index) {
    flushUndo();
    chapterIndex = index;
    stepIndex = -1;
    mistakes = [];
    showScreen("work");
    setUpBoard(index);
    prefetch(chapter());
    $("steptitle").textContent = chapter().title;
    paintProgress();
    clearTask();
    setChips([]);
    view(chapter().steps[0].view);
    setBubble(chapter().intro);
    say(chapter().intro);
    button(UI.begin, function () { startStep(0); });
  }
  function startStep(i) {
    stepIndex = i;
    taskIndex = 0;
    var s = chapter().steps[i];
    $("steptitle").textContent = s.title;
    paintProgress();
    run(s.setup);
    view(s.view);
    setChips(s.chips);
    runTask();
  }
  function nextTask() {
    var s = chapter().steps[stepIndex];
    taskIndex++;
    if (taskIndex < s.tasks.length) runTask();
    else if (stepIndex + 1 < chapter().steps.length) startStep(stepIndex + 1);
    else finishChapter();
  }
  // a wrong answer's undo waits so the learner sees the mistake; moving on runs it at once
  var pendingUndo = null;
  function undoLater(ops) {
    flushUndo();
    pendingUndo = { ops: ops, timer: setTimeout(flushUndo, 2600) };
  }
  function flushUndo() {
    if (!pendingUndo) return;
    clearTimeout(pendingUndo.timer);
    var ops = pendingUndo.ops;
    pendingUndo = null;
    run(ops);
  }
  function succeed(task, ok, extraSay) {
    clearTimeout(idleTimer);
    flushUndo();
    want = null;
    glow([]);
    pointAt(null);
    $("showme").hidden = true;
    $("hint").hidden = true;
    ok = ok || {};
    run(ok.do);
    if (ok.view) view(ok.view);
    var line = ok.say || extraSay;
    if (ok.then) setTimeout(function () { run(ok.then); }, 900);
    var steps = chapter().steps;
    var last = stepIndex === steps.length - 1 && taskIndex === steps[stepIndex].tasks.length - 1;
    if (line) {
      setFeedback("good", line);
      var nb = button(last ? UI.finish : UI.next, nextTask);
      if (last) { say(line); }
      else {   // LMS: a right answer moves on by itself once its line is read; Next stays as a skip
        var at2 = stepIndex + ":" + taskIndex, moved = false;
        var go = function () { if (moved || at2 !== stepIndex + ":" + taskIndex) return; moved = true; nextTask(); };
        nb.addEventListener("click", function () { moved = true; });
        var wait = Math.max(1600, line.length * 55);
        if (!muted && voiceOf(line)) { speak(line, function () { setTimeout(go, 500); }); setTimeout(go, line.length * 110 + 2500); } else speak(line);
        replay = function () { speak(line); };
        if (muted || !voiceOf(line)) setTimeout(go, wait);
      }
    } else {
      setTimeout(nextTask, 650);
    }
  }
  function miss(w) {
    run(w.do);
    setFeedback("miss", w.say);
    say(w.say);
    logMistake(w.remember);
    if (w.undo) undoLater(w.undo);
  }

  function runTask() {
    clearTask();
    $("panel").scrollTop = 0;
    var s = chapter().steps[stepIndex];
    var task = s.tasks[taskIndex];
    if (task.view) view(task.view);
    if (task.chips) setChips(task.chips);
    else if (taskIndex === 0) setChips(s.chips);
    setBubble(task.say);
    if (task.do) run(task.do);   // Ep2: a task may set the board when it opens
    if (task.sort) return askSort(task);
    if (task.choices) return askChoices(task);
    if (task.auto && !muted && !task.tap && !task.toggles) {   // Ep2: a spoken line moves on by itself when it ends (Next stays as a skip)
      var at = stepIndex + ":" + taskIndex;
      replay = function () { speak(task.say); };
      speak(task.say, function () { setTimeout(function () { if (at === stepIndex + ":" + taskIndex) nextTask(); }, 450); });
    } else say(task.say);
    if (task.toggles) return phoneToggles(task);
    if (task.tap) return askTap(task);
    button(UI.next, nextTask);
  }

  function subst(ok, id) {   // Ep2: "{id}" in an op becomes the part that was tapped (any of several patches)
    if (!ok || !ok.do) return ok;
    var c = Object.assign({}, ok);
    c.do = ok.do.map(function (o) { return o.replace("{id}", id); });
    return c;
  }
  function askTap(task) {
    $("hint").hidden = false;
    $("hintText").textContent = "";   // Living Textbook: no hint and no marker until the learner presses Hint
    $("showme").hidden = false;
    var ids = {};
    ids[task.tap] = "ok";
    (task.alsoOk || []).forEach(function (id) { ids[id] = "ok"; });
    Object.keys(task.wrong || {}).forEach(function (id) { ids[id] = "wrong"; });
        var misses = 0;
    // Living Textbook: the pointing hand lands after 6 idle seconds, after a wrong tap, or on Show me
    clearTimeout(idleTimer);
    var tagText = String(task.tap).indexOf("sw-") === 0 ? "OFF" : "Unsafe";
    var dragHint = false ? (tagText === "OFF" ? "Drag the red OFF tag onto the switch." : "Drag the red flag onto the part.") : null;
    if (false) {   // drag is only used on the signs step
      $("hintText").textContent = (tagText === "OFF" ? "Drag the red OFF tag onto the switch for the drilling area" : "Drag the red flag onto: " + task.hint.replace(/^Tap (the )?/, "the "));
      var chip = document.createElement("span");
      chip.className = "dragchip " + (tagText === "OFF" ? "off" : "flag");
      chip.textContent = tagText === "OFF" ? "\u23FB OFF" : "\u2691 Unsafe";
      $("hint").insertBefore(chip, $("showme"));
      var dropAtPoint = function (x, y) {
        var hits = document.elementsFromPoint(x, y), id = null;
        for (var i = 0; i < hits.length && !id; i++) {
          var h = hits[i].closest && hits[i].closest("[data-hit]");
          if (h && ids[h.getAttribute("data-hit")]) id = h.getAttribute("data-hit");
        }
        if (!id) {
          var bestD = 40;
          Object.keys(ids).forEach(function (k) {
            visibleRects(k).forEach(function (r) { var d = distTo(r, x, y); if (d < bestD) { bestD = d; id = k; } });
          });
        }
        return id;
      };
      makeDraggable(chip, function () { return !!want; },
        function () {},
        function (x, y) {
          var id = dropAtPoint(x, y);
          if (!id) { setFeedback("miss", fill(UI.notThat, { hint: "" })); return "none"; }
          if (ids[id] === "ok") { succeed(task, task.ok); return "ok"; }
          want.onHit(id);
          return "no";
        }, dragHint);
    }
    want = {
      drag: false, dragHint: dragHint,
      ids: ids,
      onHit: function (id) {
        if (id && ids[id] === "ok") return succeed(task, subst(task.ok, id));
        misses++;
        if (id && task.wrong && task.wrong[id]) return miss(task.wrong[id]);
        if (task.miss) { setFeedback("miss", task.miss.say); say(task.miss.say); return; }
        setFeedback("miss", fill(UI.notThat, { hint: "" }));
      },
    };
  }

  var hintSort = function () {};
  /* ---------- Living Textbook: drag each word onto the coloured sign it names (words only, no pictures) ---------- */
  function askSort(task) {
    var box = $("choices");
    box.hidden = false; box.classList.remove("pics", "phone");
    var tip = document.createElement("p");
    tip.className = "dragtip";
    tip.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>' + (task.dragTip || "Drag each word onto the sign it names") + '</span>';
    box.appendChild(tip);
    $("hint").hidden = false; $("hintText").textContent = ""; $("showme").hidden = false;
    var left = task.sort.length, items = [];
    function signAt(x, y) {
      var hits = document.elementsFromPoint(x, y);
      for (var i = 0; i < hits.length; i++) { var h = hits[i].closest && hits[i].closest(".sg[data-kind]"); if (h) return h; }
      var best = null, bd = 30;
      [].forEach.call(svg.querySelectorAll(".sg[data-kind]"), function (g) { var d = distTo(g.getBoundingClientRect(), x, y); if (d < bd) { bd = d; best = g; } });
      return best;
    }
    function over(x, y) {
      [].forEach.call(svg.querySelectorAll("[data-over]"), function (g) { g.removeAttribute("data-over"); });
      var g = x > -999 ? signAt(x, y) : null;
      if (g && !g.hasAttribute("data-done")) g.setAttribute("data-over", "");
    }
    task.sort.forEach(function (it) {
      var card = document.createElement("div");
      card.className = "choice draggable wordcard";
      var pick = document.createElement("button");
      pick.type = "button"; pick.className = "pick";
      var words = document.createElement("span");
      words.className = "words"; words.textContent = it.text;
      pick.appendChild(words);
      card.appendChild(pick);
      var rec = { it: it, card: card, pick: pick, done: false };
      items.push(rec);
      makeDraggable(pick, function () { return !rec.done; }, over, function (x, y) {
        var g = signAt(x, y);
        if (!g || g.hasAttribute("data-done")) { setFeedback("miss", task.dropHint || "Drop the word on one of the signs on the board."); return "none"; }
        var kind = g.getAttribute("data-kind");
        if (kind === it.id) {
          rec.done = true; pick.disabled = true; card.classList.add("right");
          svg.querySelectorAll("[data-pick]").forEach(function (e) { e.removeAttribute("data-pick"); });
          card.classList.remove("hinted");
          run(it.do);
          left--;
          if (left > 0) { setFeedback("good", it.say || ""); }
          else { succeed(task, task.ok); }
          return "ok";
        }
        run(["flash:sg-" + kind]);
        setFeedback("miss", task.wrong || "Not quite. Look at the shape and the colour of that sign.");
        say(task.wrong || "Not quite. Look at the shape and the colour of that sign.");
        logMistake(it.remember || ("Matched " + it.text + " to the wrong sign"));
        return "no";
      }, task.dragHint || "Drag the word onto a sign.", function () {
        var g = document.createElement("div"); g.className = "choice dragcard";
        var wd = document.createElement("div"); wd.className = "dragwords"; wd.textContent = it.text; g.appendChild(wd);
        return g;
      }, card);
      box.appendChild(card);
    });
    hintSort = function () {
      var next = items.filter(function (r) { return !r.done; })[0];
      if (!next) return;
      svg.querySelectorAll("[data-pick]").forEach(function (e) { e.removeAttribute("data-pick"); });
      items.forEach(function (r) { r.card.classList.toggle("hinted", r === next); });
      var g = svg.querySelector('.sg[data-kind="' + next.it.id + '"]');
      if (g) g.setAttribute("data-pick", "");
      $("hintText").textContent = next.it.hint || "";
    };
    replay = function () { speak(task.say); };
  }

  function askChoices(task) {
    var box = $("choices");
    box.hidden = false;
    box.classList.toggle("phone", !!task.phone);
    var withPics = task.choices.every(function (c) { return FILES[c.pic]; });
    box.classList.toggle("pics", withPics);
    if (task.phone) {
      var head = document.createElement("p");
      head.className = "phone-head";
      head.textContent = task.ask;
      box.appendChild(head);
    }
    // Living Textbook: the target of the drag - the hazard on the bench, or the sign being asked about
    var rightChoice = task.choices.filter(function (c) { return c.right; })[0];
    var stepView = chapter().steps[stepIndex].view;
    var targetAt = task.dropAt ? task.dropAt : FIG.anchors[stepView] ? stepView : (rightChoice && FIG.anchors["sg-" + rightChoice.text.toLowerCase()] ? "sg-" + rightChoice.text.toLowerCase() : null);
    var dragging = DRAG && !task.phone && !!targetAt && (stepView === "signs" || !!task.dropAt);
    var dropHint = task.dropAt ? task.hint : FIG.anchors[stepView] ? "Drag a card onto the glowing circle on the bench." : "Drag the sign card onto the glowing slot on the board.";
    if (dragging) {
      setDrop(targetAt, task.dropLabel || (FIG.anchors[stepView] ? "Drop here" : "Which sign?"));
      dropEl.classList.add("quiet");
      $("hint").hidden = false; $("hintText").textContent = ""; $("showme").hidden = false;
    }
    // Living Textbook: signs step - the board shows the asked sign as a silhouette, the options show the real signs
    var signStep = dragging && stepView === "signs";
    var silG = signStep && rightChoice ? svg.querySelector('[data-hit="sg-' + rightChoice.text.toLowerCase() + '"]') : null;
    if (signStep || (dragging && task.dropAt)) {   // tell the learner this is drag and drop, and show it once
      var tip = document.createElement("p");
      tip.className = "dragtip";
      tip.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>' + (task.dragTip || "Drag a sign card and drop it on the glowing slot on the board") + '</span>';
      box.insertBefore(tip, box.firstChild);
      if (!window.__dragDemoDone) {
        window.__dragDemoDone = true;
        setTimeout(function () {
          var c0 = box.querySelector(".choice .pick"), d0 = dropEl;
          if (!c0 || d0.hidden || !box.isConnected) return;
          var a0 = c0.getBoundingClientRect(), b0 = d0.getBoundingClientRect();
          var g = document.createElement("div"); g.className = "dragdemo";
          g.innerHTML = '<svg viewBox="0 0 24 24"><path d="M9 11V5a2 2 0 014 0v5l5 1a2 2 0 011.6 2.3L19 19a3 3 0 01-3 2.5H11a3 3 0 01-2.4-1.2L4.5 15a1.8 1.8 0 012.7-2.3L9 14.5z" fill="#fff" stroke="#1a1510" stroke-width="1.4" stroke-linejoin="round"/></svg>';
          g.style.cssText = "position:fixed;left:0;top:0;z-index:70;pointer-events:none;";
          document.body.appendChild(g);
          var sx = a0.left + a0.width * .3, sy = a0.top + a0.height * .5, ex = b0.left + b0.width / 2, ey = b0.top + b0.height / 2;
          var an = g.animate([
            { translate: sx + "px " + sy + "px", opacity: 0 },
            { translate: sx + "px " + sy + "px", opacity: 1, offset: .15 },
            { translate: sx + "px " + sy + "px", opacity: 1, offset: .3 },
            { translate: ex + "px " + ey + "px", opacity: 1, offset: .8 },
            { translate: ex + "px " + ey + "px", opacity: 0 }
          ], { duration: 2400, easing: "ease-in-out" });
          c0.parentNode.classList.add("demoing");
          an.onfinish = an.oncancel = function () { g.remove(); c0.parentNode.classList.remove("demoing"); };
        }, 2600);
      }
    }
    if (signStep) {   // puzzle: every sign not yet sorted is a silhouette; the asked one gets the slot
      [].forEach.call(svg.querySelectorAll(".sg"), function (g) { if (!g.hasAttribute("data-done")) g.classList.add("sil"); });
      if (silG) { dropG = silG; placeDrop(); }
    }
    var cards = task.choices.map(function (c) {
      var card = document.createElement("div");
      card.className = "choice";
      var pick = document.createElement("button");
      pick.type = "button";
      pick.className = "pick";
      if (FILES[c.pic]) {
        var img = document.createElement("img");
        img.alt = "";
        img.src = FILES[c.pic];
        pick.appendChild(img);
      } else if (task.phone && task.icon !== false) {
        pick.insertAdjacentHTML("beforeend", '<svg class="phone-icon"><use href="#i-' + (task.icon || "wifi") + '"/></svg>');
      }
      var srcG = signStep ? svg.querySelector('[data-hit="sg-' + c.text.toLowerCase() + '"]') : null;
      if (srcG) {
        var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
        [].forEach.call(srcG.children, function (ch) {
          if (!ch.classList.contains("solid")) return;
          var q = ch.getBBox(); x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x + q.width); y1 = Math.max(y1, q.y + q.height);
        });
        var pic = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        var cl = srcG.cloneNode(true);
        cl.removeAttribute("data-hit"); cl.removeAttribute("data-pick"); cl.removeAttribute("data-done"); cl.classList.remove("sil");
        [].forEach.call(cl.querySelectorAll(".pad"), function (p) { p.remove(); });
        pic.setAttribute("viewBox", [x0, y0, x1 - x0, y1 - y0].join(" "));
        pic.setAttribute("class", "signpic"); pic.setAttribute("aria-hidden", "true");
        pic.appendChild(cl); pick.appendChild(pic);
        pick.dataset.sign = "1";
        pic.__g = cl;
      }
      var words = document.createElement("span");
      words.className = "words";
      words.textContent = c.text + (c.sub ? "  ·  " + c.sub : "");
      pick.appendChild(words);
      pick.insertAdjacentHTML("beforeend", '<i class="mark" aria-hidden="true"></i>');
      var listen = document.createElement("button");
      listen.type = "button";
      listen.className = "listen";
      listen.setAttribute("aria-label", UI.listen);
      listen.innerHTML = '<svg><use href="#i-sound"/></svg>';
      listen.addEventListener("click", function () { reading(-1); speak(c.text); });
      pick.addEventListener("click", function () {
        if (pick.disabled) return;
        if (dragging && pick.dataset.drop !== "1") { setFeedback("miss", dropHint); return; }   // a tap does not answer; drag the card
        pick.dataset.drop = "";
        reading(-1);
        if (c.right) {
          box.querySelectorAll(".pick").forEach(function (x) { x.disabled = true; });
          card.classList.add("right");
          if (silG) silG.classList.remove("sil");
          flushUndo();
          run(task.after);
          succeed(task, { say: c.say || task.okSay });
        } else {
          card.classList.add("wrong");
          pick.disabled = true;
          run(c.do);
          if (c.undo) undoLater(c.undo);
          setFeedback("miss", c.say);
          say(c.say);
          logMistake(c.remember);
        }
      });
      card.appendChild(pick);
      if (dragging) {
        card.classList.add("draggable");
        makeDraggable(pick, function () { return !pick.disabled; },
          function (x, y) { dropEl.classList.toggle("over", inDrop(x, y)); },
          function (x, y) {
            if (!inDrop(x, y)) { setFeedback("miss", dropHint); return "none"; }
            pick.dataset.drop = "1"; pick.click();
            if (c.right) { dropEl.classList.add("good"); return "ok"; }
            return "no";
          }, dropHint,
          function () {
            var g = document.createElement("div"); g.className = "choice dragcard";
            var sp = pick.querySelector(".signpic");
            if (sp) { var s2 = sp.cloneNode(true); g.appendChild(s2); }
            var im = pick.querySelector("img");
            if (im) { var i2 = document.createElement("img"); i2.src = im.src; i2.alt = ""; g.appendChild(i2); }
            var wd = document.createElement("div"); wd.className = "dragwords"; wd.textContent = c.text; g.appendChild(wd);
            return g;
          }, card);
      }
      if (voiceOf(c.text)) card.appendChild(listen);   // no voice file for the option: no speaker button
      box.appendChild(card);
      return card;
    });
    function reading(i) {
      cards.forEach(function (card, j) { card.classList.toggle("reading", j === i); });
    }
    // Ravi asks, then reads each answer while it lights up, so a slow reader can follow
    replay = function () {
      speak(task.say, function () {
        speakAll(task.choices.map(function (c) { return c.text; }), reading, function () { reading(-1); });
      });
    };
    replay();
  }

  function phoneToggles(task) {
    var box = $("choices");
    box.hidden = false;
    box.classList.remove("pics");
    box.classList.add("phone");
    var head = document.createElement("p");
    head.className = "phone-head";
    head.textContent = task.ask;
    box.appendChild(head);
    $("hint").hidden = false;
    $("hintText").textContent = task.hint;
    task.toggles.forEach(function (t) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "toggle" + (t.on ? " on" : "");
      b.innerHTML = '<span></span><i aria-hidden="true"></i>';
      b.querySelector("span").textContent = t.text;
      b.setAttribute("role", "switch");
      b.setAttribute("aria-checked", t.on ? "true" : "false");
      if (t.id === task.tap) b.classList.add("glowing");
      b.addEventListener("click", function () {
        if (t.id !== task.tap) { setFeedback("miss", fill(UI.notThat, { hint: "" })); return; }
        b.classList.add("on");
        b.classList.remove("glowing");
        b.setAttribute("aria-checked", "true");
        succeed(task, task.ok);
      });
      box.appendChild(b);
    });
  }

  $("showme").addEventListener("click", function () {
    var task = chapter() && stepIndex >= 0 && chapter().steps[stepIndex].tasks[taskIndex];
    if (!task) return;
    if (task.sort) { hintSort(); return; }
    $("hintText").textContent = task.hint || "";
    dropEl.classList.remove("quiet");
    if (task.tap) { glow(task.glows || [task.glow || task.tap]); pointAt(task.tap); }
  });


  /* ---------- LMS: skip this step, or the whole workbench ---------- */
  (function () {
    var hiL = function () { return document.documentElement.lang === "hi"; }; var knL = function () { return document.documentElement.lang === "kn"; };
    function labels() {
      $("skipStep").querySelector("span").textContent = hiL() ? "\u092f\u0939 \u091a\u0930\u0923 \u091b\u094b\u0921\u093c\u0947\u0902" : (knL() ? "ಈ ಹಂತ ಬಿಡಿ" : "Skip step");
      $("skipAll").querySelector("span").textContent = hiL() ? "\u0935\u0930\u094d\u0915\u092c\u0947\u0902\u091a \u091b\u094b\u0921\u093c\u0947\u0902" : (knL() ? "ವರ್ಕ್‌ಬೆಂಚ್ ಬಿಡಿ" : "Skip workbench");
    }
    labels();
    new MutationObserver(labels).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    // a skipped step leaves the board as if it were finished, so the next step starts from the right picture
    function settle(s) {
      (s.tasks || []).forEach(function (t) {
        if (t.tapAll) t.tapAll.forEach(function (a) { if (a.ok) run(a.ok.do, true); });
        if (t.ok) { run(t.ok.do, true); run(t.ok.then, true); }
        run(t.after, true);
      });
    }
    function skip(whole) {
      if (chapterIndex < 0) return;
      speak("");
      clearTask(); flushUndo();
      var steps = chapter().steps;
      if (stepIndex < 0) { if (!whole) { startStep(0); return; } }
      for (var i = Math.max(stepIndex, 0); i < (whole ? steps.length : stepIndex + 1); i++) settle(steps[i]);
      if (!whole && stepIndex + 1 < steps.length) startStep(stepIndex + 1);
      else finishChapter();
    }
    $("skipStep").addEventListener("click", function () { skip(false); });
    $("skipAll").addEventListener("click", function () { skip(true); });
  })();

  /* ---------- screens ---------- */
  // the title and the menu show the finished job: `showcase: true` replays every chapter,
  // a list of ops sets the board from reset; without it they show the reset board
  function showcase() {
    if (L.showcase === true) return setUpBoard(L.chapters.length);
    FIG.reset();
    run(L.showcase, true);
  }
  function finishChapter() {
    clearTask();
    setChips([]);
    done[chapter().id] = true;
    body.dataset.screen = "end";
    $("panel").scrollTop = 0;
    var c = chapter();
    var index = chapterIndex;
    $("end_kind").textContent = fill(UI.chapter, { n: chapterIndex + 1 }) + " · " + c.kind;
    $("end_head").textContent = L.end.heading;
    $("end_sub").textContent = c.done;
    chime();
    replay = function () { speakAll([c.done]); };   // Living Textbook: the heading has no voice file, the closing line does
    setTimeout(replay, 500);
    $("end_note").textContent = mistakes.length ? L.end.mistakes : L.end.clean;
    $("end_again").hidden = !mistakes.length;
    $("end_again").onclick = function () { openChapter(index); };
    $("end_list").textContent = "";
    mistakes.forEach(function (m) {
      var li = document.createElement("li");
      li.textContent = m;
      $("end_list").appendChild(li);
    });
    var nextIndex = -1;
    for (var i = 1; i <= L.chapters.length; i++) {
      var j = (chapterIndex + i) % L.chapters.length;
      if (!done[L.chapters[j].id]) { nextIndex = j; break; }
    }
    var allDone = nextIndex < 0;
    $("end_all").hidden = !allDone;
    $("end_all").textContent = L.end.allDone;
    var nextBtn = $("end_next");
    nextBtn.hidden = allDone;
    if (!allDone) {
      nextBtn.querySelector("span").textContent = fill(L.end.next, { title: L.chapters[nextIndex].title });
      nextBtn.onclick = function () { openChapter(nextIndex); };
    }
    if (window.LAB_ON_DONE) window.LAB_ON_DONE();   // Living Textbook: tell the lesson the class finished
  }
  function showScreen(name) {
    body.dataset.screen = name;
    $("s_title").inert = name !== "title";
    $("s_menu").inert = name !== "menu";
  }
  // the chapter menu: Ravi asks which chapter
  function showHub() {
    clearTask();
    setChips([]);
    chapterIndex = -1;
    showScreen("menu");
    paintHub();
    showcase();
    view("all");
    say(UI.choose);
  }
  function showTitle() {
    speak(null);
    showScreen("title");
  }

  function paintHub() {
    var ol = $("hub");
    ol.textContent = "";
    L.chapters.forEach(function (c, i) {
      var li = document.createElement("li");
      var b = document.createElement("button");
      b.type = "button";
      b.className = "chapter" + (done[c.id] ? " done" : "");
      b.innerHTML = '<span class="face"></span><span class="txt"><span class="kind"></span><b></b></span>';
      var face = b.querySelector(".face");
      if (FILES[c.pic]) face.innerHTML = '<img alt="" src="' + FILES[c.pic] + '">';
      else face.textContent = i + 1;
      if (done[c.id]) face.insertAdjacentHTML("beforeend", '<i class="tick" aria-label="' + UI.doneTag + '"></i>');
      b.querySelector(".kind").textContent = fill(UI.chapter, { n: i + 1 }) + " · " + c.kind;
      b.querySelector("b").textContent = c.title;
      b.addEventListener("click", function () { openChapter(i); });
      var listen = document.createElement("button");
      listen.type = "button";
      listen.className = "listen";
      listen.setAttribute("aria-label", UI.listen);
      listen.innerHTML = '<svg><use href="#i-sound"/></svg>';
      listen.addEventListener("click", function () { speak(c.title); });
      li.appendChild(b);
      li.appendChild(listen);
      ol.appendChild(li);
    });
  }

  /* ---------- language ---------- */
  function setLang(code, keepUrl) {
    L = LESSONS[code] || LESSONS.en;
    UI = L.ui;
    document.documentElement.lang = code;
    $("t_kicker").textContent = L.kicker;
    $("t_title").textContent = L.title;
    $("t_sub").textContent = L.sub;
    $("hub_head").textContent = UI.choose;
    $("guideName").textContent = L.guide;
    $("guideRole").textContent = L.guideRole;
    $("replay").querySelector("span").textContent = UI.replay;
    $("toHub").querySelector("span").textContent = UI.chapters;
    $("showme").textContent = UI.showMe;
    $("end_hub").querySelector("span").textContent = L.end.hub;
    $("end_again").querySelector("span").textContent = L.end.again;
    $("end_more").textContent = L.end.more;
    $("t_more").textContent = L.end.more;
    $("m_more").textContent = L.end.more;
    $("t_start").textContent = UI.begin;
    $("m_back").querySelector("span").textContent = UI.back;
    setMuted(muted);
    document.querySelectorAll("#langs button").forEach(function (b) {
      b.setAttribute("aria-pressed", b.dataset.lang === code ? "true" : "false");
    });
    paintHub();
    paintReadout();
    if (!keepUrl) {
      var url = new URL(location.href);
      if (code === "en") url.searchParams.delete("lang"); else url.searchParams.set("lang", code);
      history.replaceState(null, "", url);
    }
  }

  /* ---------- boot ---------- */
  var langs = $("langs");
  LANGS.forEach(function (l) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "lang";
    b.dataset.lang = l.code;
    b.lang = l.code;
    b.textContent = l.name;
    b.addEventListener("click", function () { setLang(l.code); });
    langs.appendChild(b);
  });
  langs.hidden = LANGS.length < 2;
  var asked = new URLSearchParams(location.search).get("lang");
  setLang(LESSONS[asked] ? asked : "en", true);
  showcase();
  view("all", true);
  $("mute").addEventListener("click", function () { setMuted(!muted); });
  // the lesson player's Mute switch (menu or U key) reaches the lab by message
  window.addEventListener("message", function (e) {
    if (e.source === window.parent && e.data && e.data.lt === "mute") setMuted(!!e.data.muted);
  });
  if (/[?&]muted=1/.test(location.search)) setMuted(true);
  $("replay").addEventListener("click", function () { setMuted(false); replay(); });
  $("toHub").addEventListener("click", showHub);
  // Living Textbook: a lab with one job starts it straight away (no chapter menu)
  $("t_start").addEventListener("click", function () { if (window.LAB_DIRECT) { openChapter(0); startStep(0); } else showHub(); });
  $("m_back").addEventListener("click", showTitle);
  $("m_mute").addEventListener("click", function () { setMuted(!muted); });
  $("end_hub").addEventListener("click", showHub);
  // ?chapter=<n> opens that chapter straight away
  var askedChapter = Number(new URLSearchParams(location.search).get("chapter"));
  if (askedChapter >= 1 && askedChapter <= L.chapters.length) openChapter(askedChapter - 1);
  window.WB = { openChapter: openChapter, startStep: startStep, view: view };   // Living Textbook hooks
})();
