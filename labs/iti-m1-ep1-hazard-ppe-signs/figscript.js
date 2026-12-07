// The bench's moving parts, driven by the lesson through FIG.op("kind:a:b"). Every op is safe to run twice.
//   readout:<key>   status pill text key      zone:<name>   light one zone, dim the rest
//   safe:<zone>     the right protection: hazard stops, zone settles green      hurt:<zone> / hurt:off   wrong choice: zone flashes red
//   flash:<id>      a wrong tap flashes the part      label:<sign>   a sorted sign settles green
//   found:<hazard>  a found unsafe condition glows green      pick:<sign>   highlight the sign being asked about      power:off   the drilling area's switch goes down, the machine stops
(function () {
  "use strict";
  var svg = document.querySelector("#stage svg");
  var DATA = window.FIG_DATA;
  var all = function (sel) { return Array.prototype.slice.call(svg.querySelectorAll(sel)); };
  var one = function (sel) { return svg.querySelector(sel); };
  var readoutKey = "s1", timers = [];
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function flag(el, name, on) { if (!el) return; if (on) el.setAttribute(name, ""); else el.removeAttribute(name); }

  function zone(name) {
    all("[data-zone],[data-haz]").forEach(function (el) { el.removeAttribute("data-lit"); });
    if (!name) { svg.removeAttribute("data-focus"); return; }
    svg.setAttribute("data-focus", "");
    all('[data-zone="' + name + '"],[data-haz="' + name + '"]').forEach(function (el) { el.setAttribute("data-lit", ""); });
  }
  function reset() {
    timers.forEach(clearTimeout); timers = [];
    readoutKey = "s1";
    zone(null);
    all("[data-safe],[data-hurt],[data-flash],[data-done],[data-found],[data-pick],[data-power]").forEach(function (el) {
      ["data-safe", "data-hurt", "data-flash", "data-done", "data-found", "data-pick", "data-power"].forEach(function (a) { el.removeAttribute(a); });
    });
    all("[data-off]").forEach(function (el) { el.removeAttribute("data-off"); });
  }
  function op(name) {
    var p = name.split(":"), kind = p[0], a = p[1];
    switch (kind) {
      case "readout": readoutKey = a; break;
      case "zone": zone(a); break;
      case "safe": flag(one('[data-zone="' + a + '"]'), "data-safe", true); flag(one('[data-haz="' + a + '"]'), "data-safe", true); break;
      case "hurt":
        all("[data-hurt]").forEach(function (el) { el.removeAttribute("data-hurt"); });
        if (a !== "off") { flag(one('[data-zone="' + a + '"]'), "data-hurt", true); flag(one('[data-haz="' + a + '"]'), "data-hurt", true); }
        break;
      case "flash":
        all('[data-hit="' + a + '"]').forEach(function (el) { el.setAttribute("data-flash", ""); later(function () { el.removeAttribute("data-flash"); }, 1100); });
        break;
      case "label": all('[data-kind="' + a + '"]').forEach(function (el) { el.setAttribute("data-done", ""); }); break;
      case "found": all('[data-hit="' + a + '"]').forEach(function (el) { el.setAttribute("data-found", ""); }); break;
      case "pick":
        all("[data-pick]").forEach(function (el) { el.removeAttribute("data-pick"); });
        if (a !== "off") all('[data-kind="' + a + '"]').forEach(function (el) { el.setAttribute("data-pick", ""); });
        break;
      case "power":
        flag(one("#z-drill"), "data-power", a === "off");
        all('[data-lever="drill"]').forEach(function (el) { flag(el, "data-down", a === "off"); });
        all('[data-lamp="drill"]').forEach(function (el) { flag(el, "data-off", a === "off"); });
        break;
    }
  }
  window.FIG = { svg: svg, views: DATA.views, anchors: DATA.anchors, op: op, reset: reset, readout: function () { return readoutKey; } };
})();
