// The M2 Ep2 workbench boards' moving parts, driven by the lesson through FIG.op("kind:a:b"). Every op is safe to run twice.
//   readout:<key>  zone:<name>  clear  light:<part,...>  found:<hit>  show:<id>  hide:<id>  shift:<id>:<dx>:<dy>  (px, dy down)
(function () {
  "use strict";
  var svg = document.querySelector("#stage svg");
  var DATA = window.FIG_DATA;
  var all = function (sel) { return Array.prototype.slice.call(svg.querySelectorAll(sel)); };
  var one = function (sel) { return svg.querySelector(sel); };
  var readoutKey = "";
  function zone(name) {
    all("[data-zone]").forEach(function (el) { el.removeAttribute("data-lit"); });
    if (!name || !one('[data-zone="' + name + '"]')) { svg.removeAttribute("data-focus"); return; }
    svg.setAttribute("data-focus", "");
    all('[data-zone="' + name + '"]').forEach(function (el) { el.setAttribute("data-lit", ""); });
  }
  function shift(id, x, y) {
    var el = one("#" + id); if (!el) return;
    el.style.transform = (x || y) ? "translate(" + x + "px," + y + "px)" : "";
  }
  function reset() {
    readoutKey = ""; zone(null);
    ["data-pick", "data-flash", "data-found", "data-on"].forEach(function (a) {
      all("[" + a + "]").forEach(function (el) { el.removeAttribute(a); });
    });
    all("[data-def]").forEach(function (el) { el.setAttribute("data-on", ""); });
    ["iron", "cableg"].forEach(function (id) { var el = one("#" + id); if (el) { el.style.transition = "none"; el.style.transform = ""; void el.getBoundingClientRect(); el.style.transition = ""; } });
  }
  function op(name) {
    var p = name.split(":"), kind = p[0], a = p[1];
    switch (kind) {
      case "readout": readoutKey = a; break;
      case "zone": zone(a); break;
      case "clear": all("[data-pick]").forEach(function (el) { el.removeAttribute("data-pick"); }); break;
      case "light": a.split(",").forEach(function (id) { all('[data-part="' + id + '"]').forEach(function (el) { el.setAttribute("data-pick", ""); }); }); break;
      case "found": all('[data-hit="' + a + '"]').forEach(function (el) { el.setAttribute("data-found", ""); }); break;
      case "show": all('[data-rv="' + a + '"]').forEach(function (el) { el.setAttribute("data-on", ""); }); break;
      case "hide": all('[data-rv="' + a + '"]').forEach(function (el) { el.removeAttribute("data-on"); }); break;
      case "shift": shift(a, parseFloat(p[2]) || 0, parseFloat(p[3]) || 0); break;
    }
  }
  window.FIG = { svg: svg, views: DATA.views, anchors: DATA.anchors, op: op, reset: reset, readout: function () { return readoutKey; } };
})();
