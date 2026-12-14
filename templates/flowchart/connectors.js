/* Bluethroat flowchart connectors: draws arrows between boxes by id, so nobody hand-computes coordinates.
 *
 * Put one <svg class="bt-edges"> overlay in the canvas and add a <path> per arrow:
 *
 *   <path class="bt-edge" data-from="judge" data-to="poc"/>                       straight, auto sides
 *   <path class="bt-edge" data-from="a" data-to="b" data-route="elbow"/>          right-angle route
 *   <path class="bt-edge" data-from="a" data-to="b" data-route="curve"/>          smooth curve
 *
 * Attributes (all optional except data-from / data-to):
 *   data-from, data-to       ids of any element in the canvas (node, group, band, or a .bt-joint point)
 *   data-from-side           right | left | top | bottom   (default: picked from where the boxes sit)
 *   data-to-side             right | left | top | bottom
 *   data-from-at, data-to-at where on that side: 0.5 (fraction, default centre), "40px" from the side's start
 *                            (left or top end), or "match": line up with the other end's point, for a perfectly
 *                            straight arrow between boxes of different sizes (set it on one end only)
 *   data-route               straight (default) | elbow | curve
 *   data-mid                 elbow only: canvas x of the vertical run (or y of the horizontal run), e.g. "392",
 *                            or a share of the way, e.g. "30%"
 *   data-bend                curve only: how far the curve pulls out from each side, in px (default auto)
 *   data-head                end (default) | start | both | none
 *   data-label               text beside the arrow; "|" breaks the line
 *   data-label-at            0..1 along the arrow (default 0.5)
 *   data-label-side          above | below | left | right | center (default above on a level run, right on an upright one)
 *   data-label-offset        gap between arrow and label in px (default 12)
 * Classes: bt-edge--muted (grey, secondary path), bt-edge--dashed (drop line; not trimmed).
 *
 * Paths without data-from / data-to are left alone (hand-drawn "d"), but still get their arrowhead trimmed.
 * Arrow tips land exactly on the box edge: the line stops HEAD px short and the marker's tip reaches the edge.
 * The script redraws after web fonts load and on resize, then sets <html data-edges="ready"> (export waits on it).
 * Call window.BTEdges.draw() after moving boxes from the console.
 */
(function () {
  'use strict';
  var HEAD = 12;            // arrowhead length, px. Matches the marker drawn in ensureMarkers()
  var STUB = 32;            // how far an elbow leaves a box before turning, when it has to go around
  var NS = 'http://www.w3.org/2000/svg';
  var SIDES = { left: [-1, 0], right: [1, 0], top: [0, -1], bottom: [0, 1] };

  function warn(msg, el) { if (window.console) console.warn('[bt-edges] ' + msg, el || ''); }

  function canvasFor(svg) { return svg.closest('.bt-canvas') || svg.parentElement; }

  /* Box of an element in canvas px, independent of any CSS zoom/scale applied to the canvas for preview. */
  function boxOf(el, canvas) {
    var c = canvas.getBoundingClientRect(), r = el.getBoundingClientRect();
    var k = (c.width / canvas.offsetWidth) || 1;
    return { x: (r.left - c.left) / k, y: (r.top - c.top) / k, w: r.width / k, h: r.height / k };
  }
  function isPoint(b) { return b.w < 1 && b.h < 1; }
  function horizontal(side) { return side === 'left' || side === 'right'; }

  function parseAt(v, len) {
    if (v == null || v === '' || v === 'match') return len / 2;
    v = String(v).trim();
    if (/px$/.test(v)) return Math.min(len, Math.max(0, parseFloat(v)));
    if (/%$/.test(v)) return len * parseFloat(v) / 100;
    var n = parseFloat(v);
    if (isNaN(n)) return len / 2;
    return n <= 1 ? len * n : Math.min(len, n);
  }

  function anchor(b, side, at) {
    var along = parseAt(at, horizontal(side) ? b.h : b.w);
    switch (side) {
      case 'left': return { x: b.x, y: b.y + along };
      case 'right': return { x: b.x + b.w, y: b.y + along };
      case 'top': return { x: b.x + along, y: b.y };
      default: return { x: b.x + along, y: b.y + b.h };
    }
  }

  /* Pick sides from where the boxes sit. Straight: the axis with the bigger gap between the boxes wins.
     Elbow and curve: leave sideways whenever the target is clear to the left or right (diagrams read left to
     right, and a vertical exit would cut through the boxes stacked below). Set data-*-side to override. */
  function autoSides(a, b, route) {
    var dx = (b.x + b.w / 2) - (a.x + a.w / 2), dy = (b.y + b.h / 2) - (a.y + a.h / 2);
    var gapX = Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w));
    var gapY = Math.max(b.y - (a.y + a.h), a.y - (b.y + b.h));
    var sideways = route === 'straight' ? gapX >= gapY : (gapX > 0 || gapX >= gapY);
    if (sideways) return dx >= 0 ? ['right', 'left'] : ['left', 'right'];
    return dy >= 0 ? ['bottom', 'top'] : ['top', 'bottom'];
  }

  function resolveMid(mid, a, b) {
    var s = String(mid).trim();
    if (/%$/.test(s)) return a + (b - a) * parseFloat(s) / 100;
    return parseFloat(s);
  }

  function round(p) { return { x: Math.round(p.x), y: Math.round(p.y) }; }

  /* Orthogonal route with square corners (brand: square everywhere). */
  function elbowPoints(p1, s1, p2, s2, mid) {
    var n1 = SIDES[s1], n2 = SIDES[s2], h1 = horizontal(s1), h2 = horizontal(s2), pts = [p1], m, a, b;
    if (h1 && h2) {
      var facing = (p2.x - p1.x) * n1[0] > 0 && (p1.x - p2.x) * n2[0] > 0;
      if (mid != null || facing) {
        m = mid != null ? resolveMid(mid, p1.x, p2.x) : (p1.x + p2.x) / 2;
        pts.push({ x: m, y: p1.y }, { x: m, y: p2.y });
      } else if (n1[0] === n2[0]) {                      // same side, e.g. right -> right: go round the outside
        m = n1[0] > 0 ? Math.max(p1.x, p2.x) + STUB : Math.min(p1.x, p2.x) - STUB;
        pts.push({ x: m, y: p1.y }, { x: m, y: p2.y });
      } else {                                           // pointing away from each other: S-route through the middle
        m = (p1.y + p2.y) / 2; a = p1.x + n1[0] * STUB; b = p2.x + n2[0] * STUB;
        pts.push({ x: a, y: p1.y }, { x: a, y: m }, { x: b, y: m }, { x: b, y: p2.y });
      }
    } else if (!h1 && !h2) {
      var facingV = (p2.y - p1.y) * n1[1] > 0 && (p1.y - p2.y) * n2[1] > 0;
      if (mid != null || facingV) {
        m = mid != null ? resolveMid(mid, p1.y, p2.y) : (p1.y + p2.y) / 2;
        pts.push({ x: p1.x, y: m }, { x: p2.x, y: m });
      } else if (n1[1] === n2[1]) {                      // bottom -> bottom (a loop back underneath) or top -> top
        m = n1[1] > 0 ? Math.max(p1.y, p2.y) + STUB : Math.min(p1.y, p2.y) - STUB;
        pts.push({ x: p1.x, y: m }, { x: p2.x, y: m });
      } else {
        m = (p1.x + p2.x) / 2; a = p1.y + n1[1] * STUB; b = p2.y + n2[1] * STUB;
        pts.push({ x: p1.x, y: a }, { x: m, y: a }, { x: m, y: b }, { x: p2.x, y: b });
      }
    } else if (h1) {                                     // leave sideways, arrive from above/below: one corner
      if ((p2.x - p1.x) * n1[0] > 0 && (p1.y - p2.y) * n2[1] > 0) pts.push({ x: p2.x, y: p1.y });
      else { a = p1.x + n1[0] * STUB; b = p2.y + n2[1] * STUB; pts.push({ x: a, y: p1.y }, { x: a, y: b }, { x: p2.x, y: b }); }
    } else {                                             // leave up/down, arrive from the side: one corner
      if ((p2.y - p1.y) * n1[1] > 0 && (p1.x - p2.x) * n2[0] > 0) pts.push({ x: p1.x, y: p2.y });
      else { a = p1.y + n1[1] * STUB; b = p2.x + n2[0] * STUB; pts.push({ x: p1.x, y: a }, { x: b, y: a }, { x: b, y: p2.y }); }
    }
    pts.push(p2);
    // round, then drop repeated and collinear points
    pts = pts.map(round);
    var out = [];
    pts.forEach(function (p) {
      var l = out[out.length - 1];
      if (l && l.x === p.x && l.y === p.y) return;
      if (out.length >= 2) {
        var k = out[out.length - 2];
        if ((k.x === l.x && l.x === p.x) || (k.y === l.y && l.y === p.y)) out.pop();
      }
      out.push(p);
    });
    return out;
  }

  function toD(pts) { return pts.map(function (p, i) { return (i ? 'L' : 'M') + p.x + ' ' + p.y; }).join(' '); }

  function ensureMarkers(svg) {
    var defs = svg.querySelector('defs') || svg.insertBefore(document.createElementNS(NS, 'defs'), svg.firstChild);
    ['bt-head', 'bt-head-muted'].forEach(function (id) {
      if (svg.querySelector('#' + id)) return;
      var m = document.createElementNS(NS, 'marker');
      m.setAttribute('id', id); m.setAttribute('viewBox', '0 0 12 10'); m.setAttribute('refX', '12'); m.setAttribute('refY', '5');
      m.setAttribute('markerWidth', '12'); m.setAttribute('markerHeight', '10'); m.setAttribute('markerUnits', 'userSpaceOnUse');
      m.setAttribute('orient', 'auto-start-reverse');
      var p = document.createElementNS(NS, 'path'); p.setAttribute('d', 'M0 0L12 5L0 10Z'); m.appendChild(p); defs.appendChild(m);
    });
  }

  function placeLabel(path, canvas, len, idx) {
    var text = path.getAttribute('data-label');
    var key = path.id || ('bt-edge-' + idx);
    var lab = canvas.querySelector('.bt-edge-label[data-for="' + key + '"]');
    if (!text) { if (lab) lab.remove(); return; }
    if (!lab) { lab = document.createElement('p'); lab.className = 'bt-edge-label'; lab.setAttribute('data-for', key); canvas.appendChild(lab); }
    lab.textContent = text.split('|').join('\n');
    var at = parseFloat(path.getAttribute('data-label-at'));
    if (isNaN(at)) at = 0.5;
    var s = Math.max(0, Math.min(len, len * at));
    var p = path.getPointAtLength(s), q0 = path.getPointAtLength(Math.max(0, s - 2)), q1 = path.getPointAtLength(Math.min(len, s + 2));
    var level = Math.abs(q1.x - q0.x) >= Math.abs(q1.y - q0.y);
    var side = path.getAttribute('data-label-side') || (level ? 'above' : 'right');
    var off = parseFloat(path.getAttribute('data-label-offset'));
    if (isNaN(off)) off = 12;
    var w = lab.offsetWidth, h = lab.offsetHeight, x, y;
    if (side === 'above') { x = p.x - w / 2; y = p.y - off - h; }
    else if (side === 'below') { x = p.x - w / 2; y = p.y + off; }
    else if (side === 'left') { x = p.x - off - w; y = p.y - h / 2; }
    else if (side === 'right') { x = p.x + off; y = p.y - h / 2; }
    else { x = p.x - w / 2; y = p.y - h / 2; }
    lab.style.textAlign = side === 'left' ? 'right' : side === 'right' ? 'left' : 'center';
    lab.style.left = Math.round(x) + 'px';
    lab.style.top = Math.round(y) + 'px';
  }

  function trim(path, len) {
    var head = path.getAttribute('data-head') || 'end';
    var muted = path.classList.contains('bt-edge--muted');
    var url = 'url(#' + (muted ? 'bt-head-muted' : 'bt-head') + ')';
    path.removeAttribute('marker-start'); path.removeAttribute('marker-end');
    if (head === 'end' || head === 'both') path.setAttribute('marker-end', url);
    if (head === 'start' || head === 'both') path.setAttribute('marker-start', url);
    if (path.classList.contains('bt-edge--dashed')) return;      // dashed lines keep their dash pattern
    var L = len, H = HEAD;
    if (head === 'end' && L > H) path.style.strokeDasharray = (L - H) + ' ' + L;
    else if (head === 'start' && L > H) path.style.strokeDasharray = '0 ' + H + ' ' + (L - H) + ' ' + L;
    else if (head === 'both' && L > 2 * H) path.style.strokeDasharray = '0 ' + H + ' ' + (L - 2 * H) + ' ' + L;
    else path.style.strokeDasharray = '';
  }

  function drawOne(path, canvas, idx) {
    var fromId = path.getAttribute('data-from'), toId = path.getAttribute('data-to');
    if (fromId || toId) {
      var A = fromId && document.getElementById(fromId), B = toId && document.getElementById(toId);
      if (!A || !B) { warn('missing element #' + (!A ? fromId : toId) + ' for an edge', path); path.setAttribute('d', ''); return; }
      var a = boxOf(A, canvas), b = boxOf(B, canvas);
      var route = path.getAttribute('data-route') || 'straight';
      var auto = autoSides(a, b, route);
      var s1 = path.getAttribute('data-from-side') || auto[0];
      var s2 = path.getAttribute('data-to-side') || auto[1];
      if (!SIDES[s1] || !SIDES[s2]) { warn('bad side on edge ' + fromId + ' -> ' + toId, path); return; }
      var fromAt = path.getAttribute('data-from-at');
      var p1 = anchor(a, s1, fromAt);
      // a joint (zero-size point) target: arrive at a right angle, so an elbow makes one clean corner
      if (isPoint(b) && route === 'elbow' && !path.getAttribute('data-to-side')) {
        s2 = horizontal(s1) ? (p1.y <= b.y ? 'top' : 'bottom') : (p1.x <= b.x ? 'left' : 'right');
        if (horizontal(s1) && Math.abs(p1.y - b.y) < 1) s2 = p1.x <= b.x ? 'left' : 'right';
        if (!horizontal(s1) && Math.abs(p1.x - b.x) < 1) s2 = p1.y <= b.y ? 'top' : 'bottom';
      }
      var toAt = path.getAttribute('data-to-at');
      var p2 = anchor(b, s2, toAt);
      if (toAt === 'match') {                         // line the end up with the start, clamped to the side
        if (horizontal(s2)) p2.y = Math.max(b.y, Math.min(b.y + b.h, p1.y));
        else p2.x = Math.max(b.x, Math.min(b.x + b.w, p1.x));
      } else if (fromAt === 'match') {                // line the start up with the end, clamped to the side
        if (horizontal(s1)) p1.y = Math.max(a.y, Math.min(a.y + a.h, p2.y));
        else p1.x = Math.max(a.x, Math.min(a.x + a.w, p2.x));
      }
      p1 = round(p1); p2 = round(p2);
      var d;
      if (route === 'elbow') d = toD(elbowPoints(p1, s1, p2, s2, path.getAttribute('data-mid')));
      else if (route === 'curve') {
        var n1 = SIDES[s1], n2 = SIDES[s2], dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
        var k = parseFloat(path.getAttribute('data-bend'));
        if (isNaN(k)) k = Math.max(48, dist * 0.45);
        d = 'M' + p1.x + ' ' + p1.y + ' C' + (p1.x + n1[0] * k) + ' ' + (p1.y + n1[1] * k) + ' ' +
            (p2.x + n2[0] * k) + ' ' + (p2.y + n2[1] * k) + ' ' + p2.x + ' ' + p2.y;
      } else d = 'M' + p1.x + ' ' + p1.y + ' L' + p2.x + ' ' + p2.y;
      path.setAttribute('d', d);
    }
    if (!path.getAttribute('d')) return;
    var len = path.getTotalLength();
    path.setAttribute('data-length', Math.round(len));
    trim(path, len);
    placeLabel(path, canvas, len, idx);
  }

  function draw() {
    document.querySelectorAll('svg.bt-edges').forEach(function (svg) {
      var canvas = canvasFor(svg);
      var w = canvas.offsetWidth, h = canvas.offsetHeight;
      svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
      svg.setAttribute('width', w); svg.setAttribute('height', h);
      ensureMarkers(svg);
      svg.querySelectorAll('path.bt-edge').forEach(function (p, i) {
        try { drawOne(p, canvas, i); } catch (e) { warn(e.message, p); }
      });
    });
  }

  function start() {
    draw();
    var fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    fonts.then(function () { draw(); document.documentElement.setAttribute('data-edges', 'ready'); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.addEventListener('load', draw);
  window.addEventListener('resize', draw);
  window.BTEdges = { draw: draw, HEAD: HEAD };
})();
