// The Ep3 workbench boards' moving parts, driven by the lesson through FIG.op("kind:a:b"). Every op is safe to run twice.
//   readout:<key>  zone:<name>  pick:<id,id|off>  flash:<id>  found:<id>
//   light:<part,...>  glow named parts      grip:on  the grip places light      stage:<lift|carry|turn|lower>  the load moves (lab A)
//   sling:out  the frayed sling is set aside   deck:settle  jacks wound down, load settles   rollers:seat / rollers:roll   push:on   chk:on   move:on  (lab B)
(function () {
  "use strict";
  var svg = document.querySelector("#stage svg");
  var DATA = window.FIG_DATA, ST = DATA.stage || {};
  var all = function (sel) { return Array.prototype.slice.call(svg.querySelectorAll(sel)); };
  var one = function (sel) { return svg.querySelector(sel); };
  var readoutKey = "", timers = [];
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function zone(name) {
    all("[data-zone]").forEach(function (el) { el.removeAttribute("data-lit"); });
    if (!name || !one('[data-zone="' + name + '"]') || name === "lift") { svg.removeAttribute("data-focus"); return; }
    svg.setAttribute("data-focus", "");
    all('[data-zone="' + name + '"]').forEach(function (el) { el.setAttribute("data-lit", ""); });
  }
  function move(id, x, y, z, ms) {
    var el = one(id); if (!el) return;
    el.style.transition = "transform " + (ms || 900) + "ms cubic-bezier(.4,0,.2,1)";
    el.style.transform = "translate(" + x + "px," + (y - (z || 0)) + "px)";
  }
  var NS = "http://www.w3.org/2000/svg";
  // sparks and a puff of dust where something lands, is seated or pushed (rule 46: light and life on every action)
  function burst(key, n, dx, dy) {
    return;   // no sparks / dust (user 2026-12-10)
    var a = DATA.anchors[key]; if (!a) return;
    for (var i = 0; i < n; i++) {
      var c = document.createElementNS(NS, "circle"), spark = i % 3 !== 0;
      c.setAttribute("class", spark ? "spark" : "dustpuff"); c.setAttribute("cx", a[0] + (dx || 0)); c.setAttribute("cy", a[1] + (dy || 0));
      c.setAttribute("r", spark ? 1.6 + Math.random() * 1.6 : 4 + Math.random() * 5);
      svg.appendChild(c);
      var ang = -Math.PI * (.1 + Math.random() * .8), d = (spark ? 28 : 16) + Math.random() * 34;
      var an = c.animate([{ transform: "translate(0,0) scale(1)", opacity: spark ? 1 : .45 }, { transform: "translate(" + Math.cos(ang) * d + "px," + (Math.sin(ang) * d + (spark ? 20 : 0)) + "px) scale(" + (spark ? .3 : 2.2) + ")", opacity: 0 }],
        { duration: 600 + Math.random() * 500, easing: "cubic-bezier(.2,.7,.3,1)", delay: Math.random() * 120 });
      an.onfinish = (function (el) { return function () { if (el.parentNode) el.parentNode.removeChild(el); }; })(c);
    }
  }
  function reset() {
    timers.forEach(clearTimeout); timers = []; readoutKey = ""; zone(null);
    ["data-pick", "data-flash", "data-found", "data-gone", "data-on", "data-seat", "data-roll", "data-settled"].forEach(function (a) {
      all("[" + a + "]").forEach(function (el) { el.removeAttribute(a); });
    });
    ["#loadg", "#rollg", "#deckg", "#movg", "#jacks", "#load_p", "#packing", "#push_block"].forEach(function (s) { var el = one(s); if (el) { el.style.transition = "none"; el.style.transform = ""; } });
  }
  function op(name) {
    var p = name.split(":"), kind = p[0], a = p[1];
    switch (kind) {
      case "readout": readoutKey = a; break;
      case "zone": zone(a); break;
      case "pick":
        all("[data-pick]").forEach(function (el) { el.removeAttribute("data-pick"); });
        if (a !== "off") a.split(",").forEach(function (id) { all('[data-hit="' + id + '"]').forEach(function (el) { el.setAttribute("data-pick", ""); }); });
        break;
      case "flash":
        all('[data-hit="' + a + '"]').forEach(function (el) { el.setAttribute("data-flash", ""); later(function () { el.removeAttribute("data-flash"); }, 1100); });
        break;
      case "found": all('[data-hit="' + a + '"]').forEach(function (el) { el.setAttribute("data-found", ""); }); break;
      case "light": a.split(",").forEach(function (id) { all('[data-part="' + id + '"]').forEach(function (el) { el.setAttribute("data-pick", ""); }); }); break;
      case "grip": all(".gm").forEach(function (el) { el.setAttribute("data-on", ""); }); break;
      case "stage":
        all("[data-pick]").forEach(function (el) { el.removeAttribute("data-pick"); });
        if (a === "lift") { move("#loadg", 0, 0, 26, 900); burst("load", 8, 0, 36); }
        if (a === "carry") { move("#loadg", ST.bx, ST.by, 22, 1500); }
        if (a === "turn") { move("#loadg", ST.cx, ST.cy, 22, 1400); }
        if (a === "lower") { move("#loadg", ST.dx, ST.dy, 0, 1400); later(function () { burst("land", 14, 0, 0); }, 1350); }
        break;
      case "sling":
        all('[data-hit="sling_bad"]').forEach(function (el) { el.setAttribute("data-gone", ""); }); break;
      case "deck": move("#deckg", 0, 0, 0, 600); later(function () { burst("deck", 16, 0, 40); }, 560); all("#jacks").forEach(function (el) { el.setAttribute("data-settled", ""); }); break;
      case "rollers": var r = one("#rollg"); if (r) { if (a === "seat") { r.setAttribute("data-seat", ""); } else { r.setAttribute("data-roll", ""); move("#rollg", 60, 34, 0, 1600); burst("rolls", 12, 0, 20); } } break;
      case "push": move("#push_block", -50, -29, 0, 900); later(function () { move("#load_p", 20, 12, 0, 900); burst("load", 10, 0, 30); }, 700); break;
      case "chk": all(".chk").forEach(function (el) { el.setAttribute("data-on", ""); }); break;
      case "move": later(function () { move("#movg", 90, 52, 0, 2000); }, 600); break;
    }
  }
  window.FIG = { svg: svg, views: DATA.views, anchors: DATA.anchors, op: op, reset: reset, readout: function () { return readoutKey; } };
})();
