// The Ep2 workbench boards' moving parts, driven by the lesson through FIG.op("kind:a:b"). Every op is safe to run twice.
//   readout:<key>  status pill      zone:<name>  light one board, dim the rest     pick:<id,id|off>  glow parts      flash:<id>  a wrong tap flashes the part
//   item:<key> / drop:<key>:<bin>   the waste item on the table, then into its bin    gone:<junk>  an unneeded thing leaves the bench     place:<tool>  a tool goes to its outline
//   clean:<patch>  the cloth wipes a patch       inspect  the magnifier checks the vice       sheet:done / who:on / chk:on   Standardize and Sustain      call:on  the phone rings
(function () {
  "use strict";
  var svg = document.querySelector("#stage svg");
  var DATA = window.FIG_DATA;
  var all = function (sel) { return Array.prototype.slice.call(svg.querySelectorAll(sel)); };
  var one = function (sel) { return svg.querySelector(sel); };
  var readoutKey = "", timers = [], anims = [];
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function flag(el, name, on) { if (!el) return; if (on) el.setAttribute(name, ""); else el.removeAttribute(name); }
  function centre(el) { var b = el.getBBox(); return [b.x + b.width / 2, b.y + b.height / 2]; }

  function zone(name) {
    all("[data-zone],[data-haz]").forEach(function (el) { el.removeAttribute("data-lit"); });
    if (!name) { svg.removeAttribute("data-focus"); return; }
    svg.setAttribute("data-focus", "");
    all('[data-zone="' + name + '"],[data-haz="' + name + '"]').forEach(function (el) { el.setAttribute("data-lit", ""); });
    if (name === "bench") all('[data-haz="fire"]').forEach(function (el) { el.removeAttribute("data-lit"); });
  }
  function reset() {
    timers.forEach(clearTimeout); timers = [];
    anims.forEach(function (a) { try { a.cancel(); } catch (e) {} }); anims = [];
    readoutKey = "";
    zone(null);
    ["data-pick", "data-flash", "data-show", "data-drop", "data-got", "data-gone", "data-placed", "data-filled", "data-clean", "data-on", "data-inspected", "data-done", "data-glow"].forEach(function (a) {
      all("[" + a + "]").forEach(function (el) { el.removeAttribute(a); });
    });
    all(".cloth,.lens").forEach(function (g) { g.style.opacity = ""; g.style.transform = ""; });
    all("[data-patch]").forEach(function (el) { el.setAttribute("data-hit", el.getAttribute("data-patch")); });
  }
  function wipe(patch) {
    var cl = one(".cloth"), t = DATA.anchors[patch];
    if (!cl || !t) return;
    var c = centre(cl), dx = t[0] - c[0], dy = t[1] - c[1] + 6;
    cl.style.opacity = "1";
    var a = cl.animate([
      { transform: "translate(" + (dx - 60) + "px," + (dy - 70) + "px) rotate(-8deg)", opacity: 0 },
      { transform: "translate(" + (dx - 24) + "px," + (dy - 6) + "px) rotate(-4deg)", opacity: 1, offset: .2 },
      { transform: "translate(" + (dx + 24) + "px," + (dy - 2) + "px) rotate(4deg)", opacity: 1, offset: .4 },
      { transform: "translate(" + (dx - 22) + "px," + (dy - 4) + "px) rotate(-4deg)", opacity: 1, offset: .6 },
      { transform: "translate(" + (dx + 22) + "px," + (dy - 2) + "px) rotate(4deg)", opacity: 1, offset: .8 },
      { transform: "translate(" + (dx + 70) + "px," + (dy - 60) + "px) rotate(10deg)", opacity: 0 }
    ], { duration: 1500, easing: "ease-in-out", fill: "forwards" });
    anims.push(a);
    later(function () { var el = one('[data-patch="' + patch + '"]'); flag(el, "data-clean", true); if (el) el.removeAttribute("data-hit"); }, 700);
  }
  function inspect() {
    var ln = one(".lens"), v = DATA.anchors.vice;
    if (ln && v) {
      var c = centre(ln), dx = v[0] - c[0] - 10, dy = v[1] - c[1] + 30;
      ln.style.opacity = "1";
      anims.push(ln.animate([
        { transform: "translate(" + (dx - 80) + "px," + (dy - 60) + "px)", opacity: 0 },
        { transform: "translate(" + dx + "px," + dy + "px)", opacity: 1, offset: .35 },
        { transform: "translate(" + (dx + 14) + "px," + (dy + 4) + "px)", opacity: 1, offset: .55 },
        { transform: "translate(" + (dx - 8) + "px," + (dy - 2) + "px)", opacity: 1, offset: .75 },
        { transform: "translate(" + dx + "px," + dy + "px)", opacity: 1 }
      ], { duration: 1800, easing: "ease-in-out", fill: "forwards" }));
    }
    later(function () { flag(one(".vicep"), "data-inspected", true); }, 1500);
  }
  function op(name) {
    var p = name.split(":"), kind = p[0], a = p[1], b = p[2];
    switch (kind) {
      case "readout": readoutKey = a; break;
      case "zone": zone(a); break;
      case "pick":
        all("[data-pick]").forEach(function (el) { el.removeAttribute("data-pick"); });
        if (a !== "off") a.split(",").forEach(function (id) {
          all('[data-hit="' + id + '"]').forEach(function (el) { el.setAttribute("data-pick", ""); });
          all('[data-it="' + id.replace(/^it-/, "") + '"]').forEach(function (el) { el.setAttribute("data-pick", ""); });
        });
        break;
      case "flash":
        all('[data-hit="' + a + '"]').forEach(function (el) { el.setAttribute("data-flash", ""); later(function () { el.removeAttribute("data-flash"); }, 1100); });
        break;
      case "item":
        all("[data-witem]").forEach(function (el) { el.removeAttribute("data-show"); el.removeAttribute("data-drop"); });
        all('[data-witem="' + a + '"]').forEach(function (el) { el.setAttribute("data-show", ""); });
        break;
      case "drop":
        all('[data-witem="' + a + '"]').forEach(function (el) { el.setAttribute("data-drop", ""); });
        later(function () { all('[data-bin="' + b + '"]').forEach(function (el) { el.setAttribute("data-got", ""); }); }, 650);
        break;
      case "gone": all('[data-it="' + a + '"]').forEach(function (el) { el.setAttribute("data-gone", ""); }); break;
      case "place":
        all('[data-it="' + a + '"]').forEach(function (el) { el.setAttribute("data-placed", ""); });
        later(function () { all('[data-slot="' + a + '"]').forEach(function (el) { el.setAttribute("data-filled", ""); }); }, 700);
        break;
      case "clean": wipe(a); break;
      case "inspect": inspect(); break;
      case "sheet": all(".sheetg").forEach(function (el) { el.setAttribute("data-done", ""); }); break;
      case "who": all(".who").forEach(function (el) { el.setAttribute("data-on", ""); }); break;
      case "chk": all(".chk").forEach(function (el) { el.setAttribute("data-on", ""); }); break;
      case "call": all(".phoneg").forEach(function (el) { el.setAttribute("data-on", ""); }); break;
      case "fire": break;
    }
  }
  window.FIG = { svg: svg, views: DATA.views, anchors: DATA.anchors, op: op, reset: reset, readout: function () { return readoutKey; } };
})();
