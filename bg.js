
// ── the field behind the page ──────────────────────────────────────────────
// Seventy shaded shapes drifting behind the portfolio, drawn as real 3D.
//
// The page is cut into vertical slices. Every slice owns one canvas that sits
// at that slice's own offset inside a layer clipped to the page's height, so
// the browser scrolls the field with the content: there is no camera to keep
// in step with the scroll and nothing that can slip.
//
// One WebGL context draws everything. Each frame, every slice near the screen
// is rendered whole through its own camera into the off-screen buffer and
// copied into its own canvas; a slice out of reach gives its pixels back. A
// piece that crosses a slice edge is drawn by both slices, each clipped at the
// edge, so it reads as one whole shape.
//
// Sections: tuning, the slice layer, the pieces, the physics, the page's own
// geometry, the frame and its input, the theme, boot and the test hook.
(function () {
  "use strict";

  // ── tuning ─────────────────────────────────────────────────────────────
  var T = window.THREE;

  // one context for the whole field, drawn off screen and blitted into the
  // chunk canvases that sit in the document. a phone never has to hold more
  // than one of them, and the browser scrolls the slices itself.
  var sliceLayer = document.getElementById("bg");
  var glCanvas = null;
  var renderer = null;
  // the renderer is built once the slice geometry is known, because smoothing
  // is a choice about the drawing buffer: at two or more device pixels to the
  // css pixel the edges are already smooth, and multisampling then only buys
  // fill. it stays on for a screen that draws the field near one pixel a unit.
  function makeRenderer(ratio) {
    glCanvas = document.createElement("canvas");
    renderer = new T.WebGLRenderer({ canvas: glCanvas, antialias: ratio < 2.5, alpha: true });
    renderer.setClearAlpha(0);
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.setPixelRatio(1);
  }

  var scene = new T.Scene();
  // orthographic, and the window onto the page: the frustum is the visible
  // slice of the document, so one world unit is always pxPerUnit css pixels and the
  // shapes keep their size and their shape on any screen
  var camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 400);
  var cameraZ = 20;
  camera.position.set(0, 0, cameraZ);
  camera.lookAt(0, 0, 0);

  // pxPerUnit is the number of css pixels one world unit covers. It follows the width
  // of the window: the same piece takes the same share of a 390 phone as of a
  // 1440 desktop, instead of 0.66 world units meaning 156 px on every screen.
  var BASE_K = 118, BASE_W = 1440, K_MIN = 0.30, K_MAX = 1.20;
  var pxPerUnit = BASE_K;                    // pixels per world unit
  var halfPageW = 6, halfPageH = 3.6, halfViewH = 3.6;   // half the page, half the window
  var ZMIN = -0.34, ZMAX = 0.34;     // the slab: back layer, front layer

  // how much of the window tall one slice is, and how far past the window a
  // slice is kept drawn and ready for a flick
  var SLICE_FRAC = 0.55;
  var MARGIN_FRAC = 0.18;

  // the field's own cadence. the drift moves a piece about one css pixel a
  // display frame at most, so a new set of pixels every other frame is the same
  // motion to the eye; anything faster than a drift (a thrown shape, a shape in
  // the hand) puts it straight back to every frame.
  var DRIFT_MS = 1000 / 30;
  var BUSY_SPEED = 2.6;   // world units a second: above any drift, under any throw

  var viewW = 0, pageH = 0, viewH = 0;
  var TAU = Math.PI * 2;

  var INK_LIGHT = 0x0B0B0B;
  var INK_DARK = 0xF2EFEA;

  function patternTexture(kind, base) {
    var s = 256;
    var cv = document.createElement("canvas");
    cv.width = cv.height = s;
    var g = cv.getContext("2d");
    g.fillStyle = base;
    g.fillRect(0, 0, s, s);

    if (kind === "stripes") {
      g.strokeStyle = "#0B0B0B";
      g.lineWidth = 40;
      for (var sx = -s; sx <= s * 2; sx += 84) {
        g.beginPath(); g.moveTo(sx, 0); g.lineTo(sx + s, s); g.stroke();
      }
    } else if (kind === "dots") {
      g.fillStyle = "#0B0B0B";
      for (var y = 0; y < s; y += 64) {
        for (var x = 0; x < s; x += 64) {
          g.beginPath(); g.arc(x + 32, y + 32, 14, 0, Math.PI * 2); g.fill();
        }
      }
    } else if (kind === "checker") {
      g.fillStyle = "#0B0B0B";
      var t = s / 2;
      g.fillRect(0, 0, t, t); g.fillRect(t, t, t, t);
    } else if (kind === "rings") {
      g.strokeStyle = "#0B0B0B";
      g.lineWidth = 18;
      for (var r = 40; r < s; r += 58) {
        g.beginPath(); g.arc(s / 2, s / 2, r, 0, Math.PI * 2); g.stroke();
      }
    }

    var tex = new T.CanvasTexture(cv);
    tex.colorSpace = T.SRGBColorSpace;
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.repeat.set(2, 2);
    tex.anisotropy = 4;
    return tex;
  }

  // ── the pieces ─────────────────────────────────────────────────────────
  // the portfolio's own accents, flat, with fixed fills
  var PINK = "#F3C9D6", LEMON = "#F2C94C", CORAL = "#E01B24", LILAC = "#D6246E";

  // the field: spread over the whole document at load, already settled
  var _seed = 20261229;
  function rnd() { _seed = (_seed * 1103515245 + 12345) & 0x7fffffff; return _seed / 0x7fffffff; }

  // every shape is a strong accent with a pattern: no plain fills, so there is
  // always something to read inside the silhouette, in either theme
  var PALETTE = [PINK, LEMON, CORAL, LILAC, LEMON, PINK, CORAL, LILAC, LEMON];
  var PATTERNS = ["stripes", "dots", "checker", "rings", "dots", "checker", "stripes", "rings"];

  var pieces = [];
  var pieceBodies = [];

  // sRGB relative luminance of a hex fill, so the outline can pick the ink
  // that actually reads against that shape rather than against the page
  function fillLuma(hex) {
    var h = String(hex).replace("#", "");
    var r = parseInt(h.substring(0, 2), 16) / 255;
    var g = parseInt(h.substring(2, 4), 16) / 255;
    var b = parseInt(h.substring(4, 6), 16) / 255;
    function lin(c) { return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  }

  function makePiece(spec) {
    var g = new T.Group();
    var geo = new T.SphereGeometry(spec.r, 40, 28);

    var shadow = new T.Mesh(geo, new T.MeshBasicMaterial({ color: INK_LIGHT }));
    shadow.position.set(0.17, -0.17, -0.5);
    g.add(shadow);

    var outline = new T.Mesh(geo, new T.MeshBasicMaterial({ color: INK_LIGHT, side: T.BackSide }));
    outline.scale.setScalar(1.05);
    g.add(outline);

    var mat = spec.pat
      ? new T.MeshBasicMaterial({ map: patternTexture(spec.pat, spec.base) })
      : new T.MeshBasicMaterial({ color: new T.Color(spec.base) });

    var body = new T.Mesh(geo, mat);
    g.add(body);

    // one layer, no depth ordering: all shadows, then all outlines, then all
    // bodies. overlaps are just overlap, nothing sits nearer the camera
    shadow.renderOrder = 0;
    outline.renderOrder = 1;
    body.renderOrder = 2;
    // three's own frustum test is replaced by an explicit one per slice, in
    // page pixels with the shape's full extent, so a piece that crosses a slice
    // edge is drawn by both slices and never dropped by either
    shadow.frustumCulled = false;
    outline.frustumCulled = false;
    body.frustumCulled = false;
    scene.add(g);

    pieceBodies.push(body);
    return {
      pos: new T.Vector3(spec.x || 0, spec.y || 0, spec.z),
      vel: new T.Vector3(0, 0, 0),
      r: spec.r,
      mass: spec.r * spec.r * spec.r,
      nx: 0, ny: 0,
      base: spec.base,
      dark: fillLuma(spec.base) < 0.35,
      group: g, body: body, outline: outline, shadow: shadow
    };
  }

  function reshuffle() {
    _seed = (Date.now() % 1000000000) + 7;
    placeField();
  }

  // ── the page's own geometry ────────────────────────────────────────────
  var REST = 0.97;
  var K_SPRING = 320, C_SPRING = 26;
  var MAX_SPEED = 34;
  var K_HOME = 4.2, C_HOME = 4.1;   // damped, no overshoot: it rolls home, it is not yanked

  // text blocks the shapes keep clear of, measured once in page space:
  // nothing here depends on the scroll position
  var textBlocks = [];
  var textBoxes = [];
  var PAD = 0.34;

  // the flat shapes the page already draws (confetti, stickers) are solid:
  // they are read out of the DOM as boxes on the same plane, so a thrown
  // shape bounces off them instead of sliding through
  var solidShapes = [];
  var OB_SEL = ".confetti > span";

  // sections that paint their own fill: the fill moves one layer down, under
  // the canvas, so the field can roll across it instead of being hidden behind
  // the block. the colour is unchanged; only the layer it is painted on moves.
  var bandFills = [];
  var BAND_SEL = ".proj, .story, .contact, .about, .ticker";

  // the panels that read as quietAreas: a few small pieces, never a dense field
  var quietAreas = [];
  var QUIET_SEL = ".about, .contact, .story";

  function pxToWorldX(px) { return (px / viewW * 2 - 1) * halfPageW; }
  function pxToWorldY(px) { return (1 - px / pageH * 2) * halfPageH; }

  function measureSolidShapes() {
    var sx = window.pageXOffset || 0, sy = window.pageYOffset || 0;
    var els = document.querySelectorAll(OB_SEL);
    solidShapes.length = 0;
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      var cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) < 0.05) continue;
      var r = el.getBoundingClientRect();
      if (r.width < 8 || r.height < 8) continue;
      // the element's own box (not its rotated bounds) plus the angle it is
      // drawn at, so a rotated square is solid where it actually looks solid
      var w = el.offsetWidth, h = el.offsetHeight;
      if (w < 4 || h < 4) { w = r.width; h = r.height; }
      var ang = 0;
      var m = cs.transform;
      if (m && m !== "none") {
        var v = m.match(/matrix\(([^)]+)\)/);
        if (v) {
          var p = v[1].split(",");
          ang = Math.atan2(parseFloat(p[1]), parseFloat(p[0]));
        }
      }
      var cx = r.left + r.width / 2 + sx;
      var cy = r.top + r.height / 2 + sy;
      var hw = w / 2 / pxPerUnit, hh = h / 2 / pxPerUnit;
      solidShapes.push({
        cx: pxToWorldX(cx), cy: pxToWorldY(cy),
        hw: hw, hh: hh,
        cos: Math.cos(ang), sin: Math.sin(ang),
        rad: Math.sqrt(hw * hw + hh * hh)
      });
    }
  }

  // closest approach between a circle and one static box, in the box's drawFrame
  function solidShapeHit(ob, x, y, rr) {
    var dx = x - ob.cx, dy = y - ob.cy;
    if (Math.abs(dx) > ob.rad + rr || Math.abs(dy) > ob.rad + rr) return null;
    var lx = dx * ob.cos + dy * ob.sin;
    var ly = -dx * ob.sin + dy * ob.cos;
    var qx = Math.max(-ob.hw, Math.min(ob.hw, lx));
    var qy = Math.max(-ob.hh, Math.min(ob.hh, ly));
    var ex = lx - qx, ey = ly - qy;
    var d = Math.sqrt(ex * ex + ey * ey);
    if (d >= rr) return null;
    var nx, ny, pen;
    if (d > 1e-6) { nx = ex / d; ny = ey / d; pen = rr - d; }
    else {
      // centre inside the box: leave by the shortest way out
      var px = ob.hw - Math.abs(lx), py = ob.hh - Math.abs(ly);
      if (px < py) { nx = lx < 0 ? -1 : 1; ny = 0; pen = px + rr; }
      else { nx = 0; ny = ly < 0 ? -1 : 1; pen = py + rr; }
    }
    return { x: nx * ob.cos - ny * ob.sin, y: nx * ob.sin + ny * ob.cos, pen: pen };
  }

  function hitsSolidShape(x, y, rr) {
    for (var i = 0; i < solidShapes.length; i++) if (solidShapeHit(solidShapes[i], x, y, rr)) return true;
    return false;
  }

  // one band per filled section, sized to it, painted under the canvas
  var bandTheme = null;
  function syncBandFills() {
    var under = document.getElementById("bg-under");
    if (!under) return;
    var els = document.querySelectorAll(BAND_SEL);
    /* a band's colour is read from the section the first time and kept, but
       --paper means paper in the light theme and near-black in the dark one,
       so the moment the switch moves those colours are stale: the about band
       stayed black under dark ink and the text vanished into it. Drop what we
       cached, let each section paint its own colour again, and read it fresh. */
    var themeNow = document.documentElement.getAttribute("data-theme");
    if (themeNow !== bandTheme) {
      bandTheme = themeNow;
      for (var t = 0; t < els.length; t++) { els[t].style.backgroundColor = ""; delete els[t].__bgBase; }
      for (var u = 0; u < bandFills.length; u++) bandFills[u].base = "";
    }
    if (bandFills.length !== els.length) {
      for (var b = 0; b < bandFills.length; b++) if (bandFills[b].el.parentNode) bandFills[b].el.parentNode.removeChild(bandFills[b].el);
      bandFills.length = 0;
      for (var k = 0; k < els.length; k++) {
        var d = document.createElement("div");
        under.appendChild(d);
        bandFills.push({ el: d, sec: els[k], base: els[k].__bgBase || (els[k].__bgBase = getComputedStyle(els[k]).backgroundColor) });
      }
    }
    var sy = window.pageYOffset || 0;
    for (var i = 0; i < bandFills.length; i++) {
      var rec = bandFills[i];
      if (rec.sec !== els[i] || !rec.base) { rec.sec = els[i]; rec.base = els[i].__bgBase || (els[i].__bgBase = getComputedStyle(els[i]).backgroundColor); }
      // the row's own tint wins when it sets one, so a theme flip keeps up
      var tint = getComputedStyle(rec.sec).getPropertyValue("--tint").trim();
      rec.el.style.background = tint || rec.base;
      var r = rec.sec.getBoundingClientRect();
      rec.el.style.top = Math.round(r.top + sy) + "px";
      rec.el.style.height = Math.round(r.height) + "px";
      // and the section itself stops painting it, so the field shows through
      rec.sec.style.backgroundColor = "transparent";
    }
  }

  function measureTextBlocks() {
    textBoxes.length = 0;
    var sx = window.pageXOffset || 0, sy = window.pageYOffset || 0;
    var range = document.createRange();
    for (var i = 0; i < textBlocks.length; i++) {
      var el = textBlocks[i];
      // the box an element occupies is often the whole column; the text is
      // what matters, so measurePage the text itself
      range.selectNodeContents(el);
      var rs = range.getClientRects();
      for (var k = 0; k < rs.length; k++) {
        var r = rs[k];
        if (r.width < 6 || r.height < 6) continue;
        var left = r.left + sx, top = r.top + sy;
        textBoxes.push({
          x0: (left / viewW * 2 - 1) * halfPageW,
          x1: ((left + r.width) / viewW * 2 - 1) * halfPageW,
          y1: (1 - top / pageH * 2) * halfPageH,
          y0: (1 - (top + r.height) / pageH * 2) * halfPageH
        });
      }
    }
    // the ticker's own strip: its words slide, so a measured line box would be
    // stale a second later. keep the whole strip clear instead.
    var tk = document.querySelector(".ticker");
    if (tk) {
      var tr = tk.getBoundingClientRect();
      if (tr.height > 4) {
        textBoxes.push({
          x0: pxToWorldX(tr.left + sx), x1: pxToWorldX(tr.left + tr.width + sx),
          y1: pxToWorldY(tr.top + sy), y0: pxToWorldY(tr.top + tr.height + sy)
        });
      }
    }
  }

  function hitsTextBlock(x, y, rr) {
    for (var i = 0; i < textBoxes.length; i++) {
      var z = textBoxes[i];
      if (x > z.x0 - rr && x < z.x1 + rr && y > z.y0 - rr && y < z.y1 + rr) return true;
    }
    return false;
  }

  // ── placing the field ──────────────────────────────────────────────────
  function clearPieces() {
    for (var i = 0; i < pieces.length; i++) {
      scene.remove(pieces[i].group);
      pieces[i].group.traverse(function (o) { if (o.geometry) o.geometry.dispose(); });
    }
    pieces.length = 0;
    pieceBodies.length = 0;
  }

  function measureQuietAreas() {
    quietAreas.length = 0;
    var sx = window.pageXOffset || 0, sy = window.pageYOffset || 0;
    var els = document.querySelectorAll(QUIET_SEL);
    for (var i = 0; i < els.length; i++) {
      var r = els[i].getBoundingClientRect();
      if (r.height < 40) continue;
      quietAreas.push({
        x0: pxToWorldX(r.left + sx), x1: pxToWorldX(r.left + r.width + sx),
        y1: pxToWorldY(r.top + sy), y0: pxToWorldY(r.top + r.height + sy)
      });
    }
  }

  function inQuietArea(x, y) {
    for (var i = 0; i < quietAreas.length; i++) {
      var q = quietAreas[i];
      if (x > q.x0 && x < q.x1 && y > q.y0 && y < q.y1) return true;
    }
    return false;
  }

  function fitsHere(x, y, r, placed, pad) {
    if (hitsTextBlock(x, y, r + (pad === undefined ? PAD : pad))) return false;
    if (hitsSolidShape(x, y, r + 0.06)) return false;
    for (var q = 0; q < placed.length; q++) {
      var dx = x - placed[q].x, dy = y - placed[q].y;
      if (Math.sqrt(dx * dx + dy * dy) < (r + placed[q].r) * 1.12) return false;
    }
    return true;
  }

  // one shape per cell: search inside the cell first, then a little wider and a
  // little smaller, so a cell full of text still gets a piece beside it
  function findHome(bx, by, bw, bh, rMin, rMax, placed, tries, pad) {
    for (var t = 0; t < tries; t++) {
      var grow = t < tries * 0.5 ? 0 : (t < tries * 0.8 ? 0.30 : 0.62);
      var shrink = t < tries * 0.5 ? 1 : (t < tries * 0.8 ? 0.86 : 0.70);
      var r = Math.max(0.14, (rMin + Math.pow(rnd(), 1.7) * (rMax - rMin)) * shrink);
      var fx = 0.16 + rnd() * 0.68, fy = 0.16 + rnd() * 0.68;
      var x = bx + bw * (-grow + fx * (1 + 2 * grow));
      var y = by + bh * (-grow + fy * (1 + 2 * grow));
      x = Math.min(Math.max(x, -halfPageW + r), halfPageW - r);
      y = Math.min(Math.max(y, -halfPageH + r), halfPageH - r);
      if (fitsHere(x, y, r, placed, pad)) return { x: x, y: y, r: r };
    }
    return null;
  }

  function addPiece(spot, placed) {
    placed.push(spot);
    var spec = {
      r: spot.r, x: spot.x, y: spot.y,
      z: 0,
      base: PALETTE[Math.floor(rnd() * PALETTE.length)],
      pat: PATTERNS[Math.floor(rnd() * PATTERNS.length)]
    };
    var b = makePiece(spec);
    b.group.position.copy(b.pos);
    b.home = new T.Vector3(spot.x, spot.y, 0);
    // the drift, in screen terms: ax and ay are the share of the window's width
    // a piece travels on each axis, so the same journey happens at 390 and at
    // 1440. two waves per axis, with periods that never line up, so a piece
    // wanders instead of tracing one circle; and every piece gets its own
    // amplitudes, periods and phases, so the field never moves in step.
    b.ax = 0.13 + rnd() * 0.11;
    b.ay = 0.10 + rnd() * 0.10;
    b.w1 = 0.050 + rnd() * 0.045;     // the slow swell: a 65 to 125 second turn
    b.w2 = 0.300 + rnd() * 0.250;     // the quicker drift riding on top of it
    b.w3 = 0.050 + rnd() * 0.045;
    b.w4 = 0.300 + rnd() * 0.250;
    b.p1 = rnd() * TAU; b.p2 = rnd() * TAU; b.p3 = rnd() * TAU; b.p4 = rnd() * TAU;
    b.phase = rnd() * TAU;
    b.pos.z = ZMIN + rnd() * (ZMAX - ZMIN);
    b.vel.set(Math.cos(b.phase) * 0.45, Math.sin(b.phase) * 0.45, 0);
    pieces.push(b);
  }

  // a fixed number of pieces for the whole page, whatever the viewport or the
  // page height: seventy, spread by the coverage rule rather than by area
  var TARGET = 70;

  // pick k entries evenly out of a list, so a fixed count still covers the page
  function pickEvenly(list, k) {
    var out = [];
    if (!list.length || k <= 0) return out;
    if (k >= list.length) return list.slice();
    var step = list.length / k;
    for (var i = 0; i < k; i++) out.push(list[Math.floor(i * step)]);
    return out;
  }

  // reshuffle the field over the whole page in one pass: no gathering, no
  // settling, no visible entrance. the first drawFrame is the final placeField.
  function placeField() {
    clearPieces();
    var placed = [];
    var qi, ry, rx, i;

    // the quietAreas panels get their small share first, so they stay quieter:
    // two small pieces each, from that panel's own cells
    for (qi = 0; qi < quietAreas.length; qi++) {
      var q = quietAreas[qi];
      var qc = 3.9;
      var qcols = Math.max(1, Math.round((q.x1 - q.x0) / qc));
      var qrows = Math.max(1, Math.round((q.y1 - q.y0) / qc));
      var qw = (q.x1 - q.x0) / qcols, qh = (q.y1 - q.y0) / qrows;
      var panel = [];
      for (ry = 0; ry < qrows; ry++) {
        for (rx = 0; rx < qcols; rx++) {
          if ((qi * 5 + ry * 3 + rx) % 2 === 1) continue;
          panel.push({ x: q.x0 + rx * qw, y: q.y0 + ry * qh, w: qw, h: qh });
        }
      }
      var got = 0;
      var order = pickEvenly(panel, 2);
      for (i = 0; i < panel.length && got < 2; i++) {
        if (order.indexOf(panel[i]) === -1) order.push(panel[i]);
      }
      for (i = 0; i < order.length && got < 2; i++) {
        var qs = findHome(order[i].x, order[i].y, order[i].w, order[i].h, 0.15, 0.27, placed, 30, 0.12);
        if (qs) { addPiece(qs, placed); got++; }
      }
    }

    // then the rest of the 50, evenly across everything that is not a quietAreas panel
    var cell = 3.82;
    var cols = Math.max(3, Math.round(2 * halfPageW / cell));
    var rows = Math.max(3, Math.round(2 * halfPageH / cell));
    var cw = 2 * halfPageW / cols, ch = 2 * halfPageH / rows;
    var cells = [], used = [];
    for (var cy = 0; cy < rows; cy++) {
      for (var cx = 0; cx < cols; cx++) {
        var bx = -halfPageW + cx * cw, by = -halfPageH + cy * ch;
        used.push(false);
        if (inQuietArea(bx + cw / 2, by + ch / 2)) continue;
        cells.push({ x: bx, y: by, w: cw, h: ch, idx: used.length - 1 });
      }
    }
    var want = Math.max(0, TARGET - pieces.length);
    var picked = pickEvenly(cells, want);
    for (i = 0; i < picked.length; i++) {
      var spot = findHome(picked[i].x, picked[i].y, picked[i].w, picked[i].h, 0.24, 0.66, placed, 26);
      if (spot) { addPiece(spot, placed); used[picked[i].idx] = true; }
    }
    // if a picked cell had no room, top up from the cells that were skipped
    for (i = 0; i < cells.length && pieces.length < TARGET; i++) {
      if (used[cells[i].idx]) continue;
      var spare = findHome(cells[i].x, cells[i].y, cells[i].w, cells[i].h, 0.24, 0.66, placed, 18);
      if (spare) { addPiece(spare, placed); used[cells[i].idx] = true; }
    }

    paintInk(document.documentElement.getAttribute("data-theme") === "dark");
  }

  // ── holding a piece ────────────────────────────────────────────────────
  var heldPiece = null;
  var grabOffset = new T.Vector3();
  var dragPlane = new T.Plane();
  var targetPoint = new T.Vector3();
  var cameraDir = new T.Vector3(0, 0, -1);

  // where a piece is drifting to this instant, kept in open space: pushed out
  // of any block of text the wave lands in, and back inside the page
  var wanderTarget = { x: 0, y: 0 };
  function clearWanderTarget(tx, ty, r) {
    var reach = r + PAD;
    for (var pass = 0; pass < 3; pass++) {
      var moved = false;
      for (var i = 0; i < textBoxes.length; i++) {
        var z = textBoxes[i];
        var x0 = z.x0 - reach, x1 = z.x1 + reach, y0 = z.y0 - reach, y1 = z.y1 + reach;
        if (tx <= x0 || tx >= x1 || ty <= y0 || ty >= y1) continue;
        var dl = tx - x0, dr = x1 - tx, db = ty - y0, dtp = y1 - ty;
        var mn = Math.min(dl, dr, db, dtp);
        if (mn === dl) tx = x0;
        else if (mn === dr) tx = x1;
        else if (mn === db) ty = y0;
        else ty = y1;
        moved = true;
      }
      if (!moved) break;
    }
    wanderTarget.x = Math.min(Math.max(tx, -halfPageW + r), halfPageW - r);
    wanderTarget.y = Math.min(Math.max(ty, -halfPageH + r), halfPageH - r);
  }

  // ── the physics ────────────────────────────────────────────────────────
  function stepPhysics(dt) {
    var i, b;

    for (i = 0; i < pieces.length; i++) {
      b = pieces[i];

      if (b === heldPiece) {
        var ax = (targetPoint.x + grabOffset.x - b.pos.x) * K_SPRING - b.vel.x * C_SPRING;
        var ay = (targetPoint.y + grabOffset.y - b.pos.y) * K_SPRING - b.vel.y * C_SPRING;
        var az = (targetPoint.z + grabOffset.z - b.pos.z) * K_SPRING - b.vel.z * C_SPRING;
        var mag = Math.sqrt(ax * ax + ay * ay + az * az);
        if (mag > 1400) { var s = 1400 / mag; ax *= s; ay *= s; az *= s; }
        b.vel.x += ax * dt; b.vel.y += ay * dt; b.vel.z += az * dt;
      } else {
        // free drift around its own anchor: two waves per axis, measured as a
        // share of the window so the piece covers the same part of the screen
        // on a phone as on a desktop. the anchor only ever pulls it back toward
        // home, so however far it is thrown it ends up wandering there again.
        var span = viewW / pxPerUnit;                 // the window, in world units
        var tx = b.home.x + b.ax * span * (0.55 * Math.sin(b.w1 * clock + b.p1) + 0.45 * Math.sin(b.w2 * clock + b.p2));
        var ty = b.home.y + b.ay * span * (0.55 * Math.sin(b.w3 * clock + b.p3) + 0.45 * Math.sin(b.w4 * clock + b.p4));
        // the target itself keeps clear of the words, so a piece drifts around
        // the text instead of leaning on it
        clearWanderTarget(tx, ty, b.r);
        var kx = (wanderTarget.x - b.pos.x) * K_HOME - b.vel.x * C_HOME;
        var ky = (wanderTarget.y - b.pos.y) * K_HOME - b.vel.y * C_HOME;
        var km = Math.sqrt(kx * kx + ky * ky);
        if (km > 24) { kx = kx / km * 24; ky = ky / km * 24; }
        b.vel.x += kx * dt;
        b.vel.y += ky * dt;
      }

      // steer around the text
      if (b !== heldPiece && textBoxes.length) {
        for (var z = 0; z < textBoxes.length; z++) {
          var zr = textBoxes[z];
          var x0 = zr.x0 - b.r - PAD, x1 = zr.x1 + b.r + PAD;
          var y0 = zr.y0 - b.r - PAD, y1 = zr.y1 + b.r + PAD;
          if (b.pos.x > x0 && b.pos.x < x1 && b.pos.y > y0 && b.pos.y < y1) {
            var dl = b.pos.x - x0, dr = x1 - b.pos.x, db = b.pos.y - y0, dtp = y1 - b.pos.y;
            var mn = Math.min(dl, dr, db, dtp);
            var ux = 0, uy = 0;
            if (mn === dl) ux = -1;
            else if (mn === dr) ux = 1;
            else if (mn === db) uy = -1;
            else uy = 1;
            var acc = 11 * Math.min(mn / (b.r + PAD + 0.001), 1);
            b.vel.x += ux * acc * dt;
            b.vel.y += uy * acc * dt;
            // and give it a nudge out, so a thrown shape clears the text fast
            var along = b.vel.x * ux + b.vel.y * uy;
            if (along < 1.1) { b.vel.x += ux * (1.1 - along); b.vel.y += uy * (1.1 - along); }
            break;
          }
        }
      }

      var sp = b.vel.length();
      if (sp > MAX_SPEED) b.vel.multiplyScalar(MAX_SPEED / sp);

      b.pos.addScaledVector(b.vel, dt);

      if (b.pos.x - b.r < -halfPageW) { b.pos.x = -halfPageW + b.r; if (b.vel.x < 0) b.vel.x = -b.vel.x * REST; }
      if (b.pos.x + b.r > halfPageW) { b.pos.x = halfPageW - b.r; if (b.vel.x > 0) b.vel.x = -b.vel.x * REST; }
      if (b.pos.y - b.r < -halfPageH) { b.pos.y = -halfPageH + b.r; if (b.vel.y < 0) b.vel.y = -b.vel.y * REST; }
      if (b.pos.y + b.r > halfPageH) { b.pos.y = halfPageH - b.r; if (b.vel.y > 0) b.vel.y = -b.vel.y * REST; }
      // inside the slab: bounce off the back and the front layer, never out
      if (b.pos.z < ZMIN) { b.pos.z = ZMIN; if (b.vel.z < 0) b.vel.z = -b.vel.z * REST; }
      if (b.pos.z > ZMAX) { b.pos.z = ZMAX; if (b.vel.z > 0) b.vel.z = -b.vel.z * REST; }

      // the words are solid too: if a piece has ended up inside a line of text
      // (a thrown one, or one whose block of text grew after it was placed) it
      // is set back outside, so the field can never sit on top of a word
      if (b !== heldPiece && textBoxes.length) {
        for (var ti = 0; ti < textBoxes.length; ti++) {
          var tz = textBoxes[ti];
          var tx0 = tz.x0 - b.r - PAD, tx1 = tz.x1 + b.r + PAD;
          var ty0 = tz.y0 - b.r - PAD, ty1 = tz.y1 + b.r + PAD;
          if (b.pos.x <= tx0 || b.pos.x >= tx1 || b.pos.y <= ty0 || b.pos.y >= ty1) continue;
          var ql = b.pos.x - tx0, qr = tx1 - b.pos.x, qb = b.pos.y - ty0, qt = ty1 - b.pos.y;
          var qm = Math.min(ql, qr, qb, qt);
          if (qm === ql) { b.pos.x = tx0; if (b.vel.x > 0) b.vel.x = 0; }
          else if (qm === qr) { b.pos.x = tx1; if (b.vel.x < 0) b.vel.x = 0; }
          else if (qm === qb) { b.pos.y = ty0; if (b.vel.y > 0) b.vel.y = 0; }
          else { b.pos.y = ty1; if (b.vel.y < 0) b.vel.y = 0; }
        }
      }

      // the page's own flat shapes are solid: bounce off them, never through
      for (var oi = 0; oi < solidShapes.length; oi++) {
        var oh = solidShapeHit(solidShapes[oi], b.pos.x, b.pos.y, b.r);
        if (!oh) continue;
        b.pos.x += oh.x * oh.pen;
        b.pos.y += oh.y * oh.pen;
        var vn = b.vel.x * oh.x + b.vel.y * oh.y;
        if (vn < 0) {
          b.vel.x -= (1 + REST) * vn * oh.x;
          b.vel.y -= (1 + REST) * vn * oh.y;
        }
      }
    }

    for (i = 0; i < pieces.length; i++) {
      for (var j = i + 1; j < pieces.length; j++) {
        var a = pieces[i], c = pieces[j];
        var dx = c.pos.x - a.pos.x, dy = c.pos.y - a.pos.y, dz = c.pos.z - a.pos.z;
        var dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        var min = a.r + c.r;
        if (dist >= min || dist === 0) continue;

        var nx = dx / dist, ny = dy / dist, nz = dz / dist;
        var ima = 1 / a.mass, imc = 1 / c.mass, total = ima + imc;
        var overlap = min - dist;

        a.pos.x -= nx * overlap * (ima / total); a.pos.y -= ny * overlap * (ima / total); a.pos.z -= nz * overlap * (ima / total);
        c.pos.x += nx * overlap * (imc / total); c.pos.y += ny * overlap * (imc / total); c.pos.z += nz * overlap * (imc / total);

        var rvx = c.vel.x - a.vel.x, rvy = c.vel.y - a.vel.y, rvz = c.vel.z - a.vel.z;
        var vn = rvx * nx + rvy * ny + rvz * nz;
        if (vn < 0) {
          var imp = -(1 + REST) * vn / total;
          a.vel.x -= nx * imp * ima; a.vel.y -= ny * imp * ima; a.vel.z -= nz * imp * ima;
          c.vel.x += nx * imp * imc; c.vel.y += ny * imp * imc; c.vel.z += nz * imp * imc;
        }
      }
    }
  }

  // ── the frame and its input ────────────────────────────────────────────
  var raycaster = new T.Raycaster();
  var pointer = new T.Vector2();

  function setPointer(ev) {
    pointer.x = (ev.clientX / viewW) * 2 - 1;
    pointer.y = -(ev.clientY / viewH) * 2 + 1;
  }

  function pick() {
    syncPickCam();
    raycaster.setFromCamera(pointer, pickCam);
    var hits = raycaster.intersectObjects(pieceBodies, false);
    if (!hits.length) return null;
    for (var i = 0; i < pieces.length; i++) if (pieces[i].body === hits[0].object) return { ball: pieces[i], point: hits[0].point };
    return null;
  }

  // The canvas sits behind the page, so pointer events never reach it directly.
  // Listen on the window instead: a press that lands on a shape starts a grab,
  // a press on a link, button or field is left alone so the page stays usable.
  var UI = "a,button,input,select,textarea,label,summary,[role=button]";

  function overInterface(el) {
    return !!(el && el.closest && el.closest(UI));
  }

  // a finger on a shape holds it, and the page must not scroll under that
  // finger while it does. touchmove is listened for without passive, and only
  // a hold stops it: a press anywhere else scrolls the page exactly as before.
  var touchHold = false;
  window.addEventListener("touchmove", function (ev) {
    if (touchHold) ev.preventDefault();
  }, { passive: false });

  function beginGrab(ev, hit) {
    ev.preventDefault();
    heldPiece = hit.ball;
    camera.getWorldDirection(cameraDir);
    dragPlane.setFromNormalAndCoplanarPoint(cameraDir, hit.point);
    grabOffset.subVectors(heldPiece.pos, hit.point);
    heldPiece.outline.scale.setScalar(1.085);
    // read the press point now, so the spring target is exactly where the shape
    // already is: no jump, no re-anchor, no flicker on the first drawFrame
    raycaster.setFromCamera(pointer, pickCam);
    raycaster.ray.intersectPlane(dragPlane, targetPoint);
    document.documentElement.style.cursor = "grabbing";
  }

  window.addEventListener("pointerdown", function (ev) {
    if (overInterface(ev.target)) return;
    setPointer(ev);
    var hit = pick();
    if (!hit) return;
    if (ev.pointerType === "touch") touchHold = true;
    beginGrab(ev, hit);
  }, true);

  window.addEventListener("pointermove", function (ev) {
    setPointer(ev);
    if (heldPiece) {
      syncPickCam();
      raycaster.setFromCamera(pointer, pickCam);
      raycaster.ray.intersectPlane(dragPlane, targetPoint);
      return;
    }
    // a finger never hovers: the cursor only follows a mouse
    if (ev.pointerType === "touch") return;
    if (overInterface(ev.target)) { document.documentElement.style.cursor = ""; return; }
    document.documentElement.style.cursor = pick() ? "grab" : "";
  }, true);

  function releasePointer(ev) {
    if (heldPiece) { heldPiece.outline.scale.setScalar(1.05); heldPiece = null; }
    touchHold = false;
    document.documentElement.style.cursor = "";
  }
  window.addEventListener("pointerup", releasePointer, true);
  window.addEventListener("pointercancel", releasePointer, true);

  window.addEventListener("keydown", function (e) {
    if (e.key === "r" || e.key === "R") reshuffle();
  });

  // ── the theme ─────────────────────────────────────────────────────────
  // the site flips --line between ink and paper, so the outlines follow it;
  // the fills never change, which is what keeps them off the bandFills behind them
  function paintInk(dark) {
    for (var i = 0; i < pieces.length; i++) {
      var b = pieces[i];
      // outline and shadow both answer to the shape's own fill, never to the
      // page: a dark shape on a dark page gets the light ink for both, a light
      // shape keeps the dark ink for both, so nothing merges into its shadow
      // the outline answers to the fill, so there is always an edge between a
      // shape and its shadow; the shadow answers to the page, so it is always
      // visible: cream on the dark theme, black on paper
      b.outline.material.color.setHex(dark && b.dark ? INK_DARK : INK_LIGHT);
      b.shadow.material.color.setHex(dark ? INK_DARK : INK_LIGHT);
    }
  }

  // the page's own switch sets data-theme; follow it instead of owning it
  function isDarkTheme() {
    return document.documentElement.getAttribute("data-theme") === "dark";
  }
  if (window.MutationObserver) {
    new MutationObserver(function () { paintInk(isDarkTheme()); syncBandFills(); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  }
  paintInk(isDarkTheme());

  // ── the page, measured ─────────────────────────────────────────────────
  function measurePage() {
    viewW = document.documentElement.clientWidth || window.innerWidth;
    viewH = Math.max(1, window.innerHeight || document.documentElement.clientHeight);
    // the chunk layer is measured empty and then given exactly the height the
    // page already has, so it can never add a scrollable pixel of its own
    if (sliceLayer) sliceLayer.style.height = "0px";
    pageH = Math.max(document.documentElement.scrollHeight, viewH);
    if (sliceLayer) sliceLayer.style.height = pageH + "px";
    pxPerUnit = BASE_K * Math.min(K_MAX, Math.max(K_MIN, viewW / BASE_W));
    halfPageW = (viewW / 2) / pxPerUnit;                // the page, in world units
    halfPageH = (pageH / 2) / pxPerUnit;
    halfViewH = (viewH / 2) / pxPerUnit;              // the window, in world units
  }

  // ---------------------------------------------------------------- slices
  // the page is cut into slices, one canvas each, every canvas sitting at its
  // slice's own offset in the document. the browser scrolls them with the
  // content, so the field can never be drawn at an offset the page is not
  // showing: there is no camera to keep in step with anything.
  var slices = [];
  var sliceH = 0, sliceDevH = 0, viewDevW = 0, pxRatio = 1;

  function dropSlices() {
    for (var i = 0; i < slices.length; i++) {
      var c = slices[i];
      if (c.canvas.parentNode) c.canvas.parentNode.removeChild(c.canvas);
    }
    slices.length = 0;
  }

  // a slice is shorter than the window on purpose. what a frame costs is every
  // slice the window touches, drawn whole, so the total comes to about one
  // window plus one slice: at half a window tall that is one and a half
  // screens of pixels a frame instead of two and a bit. still never taller
  // than a buffer a phone can allocate (the 8192px clamp forced the old canvas).
  function sliceMetrics() {
    var dpr0 = window.devicePixelRatio || 1;
    var chTarget = Math.max(320, Math.min(1200, viewH * SLICE_FRAC));
    var budget = 3.0e6;
    var ratio = Math.max(1, Math.min(dpr0, 3, Math.sqrt(budget / Math.max(1, viewW * chTarget)), 4096 / chTarget, 4096 / viewW));
    return {
      chTarget: chTarget, ratio: ratio,
      devH: Math.max(64, Math.round(chTarget * ratio)),
      devW: Math.max(64, Math.round(viewW * ratio))
    };
  }

  function buildSlices() {
    var m = sliceMetrics();
    pxRatio = m.ratio;
    sliceDevH = m.devH;
    sliceH = sliceDevH / pxRatio;                 // css height of a slice
    viewDevW = m.devW;
    var cssW = viewDevW / pxRatio;
    sliceMargin = Math.round(Math.max(90, Math.min(240, viewH * MARGIN_FRAC)));

    renderer.setSize(viewDevW, sliceDevH, false);

    var n = Math.max(1, Math.ceil((pageH + 1) / sliceH));
    if (slices.length === n) {
      // same shape of page: only the sizes moved, keep the elements
      for (var k = 0; k < n; k++) {
        var kc = slices[k];
        kc.canvas.style.width = cssW + "px";
        kc.canvas.style.height = sliceH + "px";
        kc.canvas.style.top = (k * sliceH) + "px";
        if (kc.live) { kc.live = false; kc.ctx = null; kc.canvas.width = 1; kc.canvas.height = 1; }
      }
      return;
    }
    dropSlices();
    for (var i = 0; i < n; i++) {
      var c = document.createElement("canvas");
      c.className = "bgchunk";
      c.setAttribute("aria-hidden", "true");
      c.style.cssText = "position:absolute;left:0;top:" + (i * sliceH) + "px;width:" + cssW + "px;height:" + sliceH + "px;display:block;pointer-events:none";
      sliceLayer.appendChild(c);
      slices.push({ canvas: c, ctx: null, live: false });
    }
  }

  function reserveSlice(c) {
    if (c.live) return;
    c.canvas.width = viewDevW;
    c.canvas.height = sliceDevH;
    c.ctx = c.canvas.getContext("2d");
    if (c.ctx) c.ctx.globalCompositeOperation = "source-over";
    c.live = true;
  }

  function freeSlice(c) {
    c.live = false;
    c.ctx = null;
    c.canvas.width = 1;
    c.canvas.height = 1;
  }

  // every slice that can be seen this drawFrame is drawn whole, through its own
  // camera, into its own canvas: a slice far from the screen holds no pixels at
  // all, so a long page costs no more memory than a short one.
  var sliceMargin = 200;                    // css px of slack above and below the screen

  // a piece is drawn by a slice when its whole body, ring and shadow reach into
  // that slice. measured in page pixels, so it does not depend on the camera.
  function cullForSlice(top, bot) {
    for (var i = 0; i < pieces.length; i++) {
      var b = pieces[i];
      var pageY = (halfPageH - b.pos.y) * pxPerUnit;
      var reach = b.r * pxPerUnit + 0.26 * pxPerUnit;
      b.group.visible = (pageY + reach >= top && pageY - reach <= bot);
    }
  }

  // the two bands of slices that matter this instant: the ones the window shows,
  // and the ones it could show after a flick, which are kept drawn and ready
  function sliceBands() {
    var sy = window.pageYOffset || document.documentElement.scrollTop || 0;
    var n = slices.length - 1;
    return {
      sy: sy,
      seen: [Math.max(0, Math.floor(sy / sliceH)), Math.min(n, Math.floor((sy + viewH) / sliceH))],
      near: [Math.max(0, Math.floor((sy - sliceMargin) / sliceH)), Math.min(n, Math.floor((sy + viewH + sliceMargin) / sliceH))]
    };
  }

  // one slice, whole, through its own camera
  function drawSlice(i) {
    var c = slices[i];
    reserveSlice(c);
    if (!c.ctx) return;
    var top = i * sliceH, bot = top + sliceH;
    var half = (sliceH / 2) / pxPerUnit;
    camera.left = -halfPageW; camera.right = halfPageW;
    camera.top = half; camera.bottom = -half;
    camera.position.y = halfPageH - (top + sliceH / 2) / pxPerUnit;
    camera.updateProjectionMatrix();
    cullForSlice(top, bot);
    renderer.setViewport(0, 0, viewDevW, sliceDevH);
    renderer.render(scene, camera);
    c.ctx.clearRect(0, 0, viewDevW, sliceDevH);
    c.ctx.drawImage(glCanvas, 0, 0);
  }

  // draw every slice in a range. the whole range is drawn from one state of the
  // field, so a shape that straddles two slices meets itself at the edge
  function drawRange(from, to) {
    if (!slices.length) return;
    for (var i = from; i <= to; i++) drawSlice(i);
  }

  // the camera a pointer is measured against: the window, not a slice
  var pickCam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 400);
  pickCam.position.set(0, 0, cameraZ);
  function syncPickCam() {
    var sy = window.pageYOffset || document.documentElement.scrollTop || 0;
    pickCam.left = -halfPageW; pickCam.right = halfPageW;
    pickCam.top = halfViewH; pickCam.bottom = -halfViewH;
    pickCam.position.y = halfPageH - (sy + viewH / 2) / pxPerUnit;
    pickCam.updateProjectionMatrix();
    // the pick camera is not in the scene, so no render updates its world
    // matrix for it. without this the ray is measured from the middle of the
    // page, not from where the window is, and a press on a shape finds nothing.
    pickCam.updateMatrixWorld();
  }

  function rebuildForViewport() {
    measurePage();
    buildSlices();
    measureTextBlocks();
    measureQuietAreas();
    measureSolidShapes();
    syncBandFills();
    for (var i = 0; i < pieces.length; i++) {
      var b = pieces[i];
      b.pos.x = Math.min(Math.max(b.pos.x, -halfPageW + b.r), halfPageW - b.r);
      b.pos.y = Math.min(Math.max(b.pos.y, -halfPageH + b.r), halfPageH - b.r);
      b.group.position.copy(b.pos);
    }
    var g = sliceBands();
    lastSeen = g.seen; lastNear = g.near;
    drawRange(g.near[0], g.near[1]);
  }

  var last = 0, manual = false, clock = 0;
  var sinceDraw = 0, lastSeen = null, lastNear = null;

  // is anything in the field moving faster than a drift? a shape in the hand
  // counts: it is being followed, and it has to answer every frame
  function fieldBusy() {
    if (heldPiece) return true;
    var t = BUSY_SPEED * BUSY_SPEED;
    for (var i = 0; i < pieces.length; i++) if (pieces[i].vel.lengthSq() > t) return true;
    return false;
  }
  var spinWant = new T.Vector3(), spinQ = new T.Quaternion(), spinId = new T.Quaternion();

  function advanceWorld(dt) {
    clock += dt;
    var steps = 4, h = dt / steps;
    for (var s = 0; s < steps; s++) stepPhysics(h);

    for (var i = 0; i < pieces.length; i++) {
      var b = pieces[i];
      b.group.position.copy(b.pos);
      var sp = b.vel.length();
      if (sp > 0.02) {
        var want = spinWant.set(-b.vel.y, b.vel.x, 0);
        if (want.lengthSq() < 1e-8) want.set(0, 1, 0);
        want.normalize();
        if (!b.spinAxis) b.spinAxis = want.clone();
        // the axis may only turn so fast: a shape that reverses on its way home
        // keeps rolling through it instead of snapping to a new direction
        spinQ.setFromUnitVectors(b.spinAxis, want);
        var ang = 2 * Math.acos(Math.min(1, Math.abs(spinQ.w)));
        var cap = 3.2 * dt;
        if (ang > cap && ang > 1e-6) spinQ.slerp(spinId, 1 - cap / ang);
        b.spinAxis.applyQuaternion(spinQ).normalize();
        b.body.rotateOnWorldAxis(b.spinAxis, (sp / b.r) * dt);
      }
    }
  }

  function drawFrame(now) {
    if (!last) last = now;
    var dt = Math.min((now - last) / 1000, 0.05);
    last = now;

    var g = sliceBands();
    // a slice out of reach gives its pixels back straight away
    for (var i = 0; i < slices.length; i++) {
      if ((i < g.near[0] || i > g.near[1]) && slices[i].live) freeSlice(slices[i]);
    }
    // the bands moving is the one thing that cannot wait: a slice about to be
    // seen is drawn now, from the same state as the slices already on screen,
    // so a shape crossing its edge meets itself there
    var moved = !lastSeen || g.seen[0] !== lastSeen[0] || g.seen[1] !== lastSeen[1] ||
                !lastNear || g.near[0] !== lastNear[0] || g.near[1] !== lastNear[1];
    lastSeen = g.seen; lastNear = g.near;

    sinceDraw += dt * 1000;
    // the field does not have to repaint every display frame: while everything
    // is drifting, a repaint lands every DRIFT_MS. the slices sit in the page,
    // so the browser still scrolls them every frame whatever the field is doing.
    // the time that passed while frames were skipped still goes into the world,
    // so the drift keeps its own speed and its own path, sampled less often.
    if (manual || moved || fieldBusy() || sinceDraw >= DRIFT_MS) {
      if (!manual) advanceWorld(Math.min(sinceDraw, 50) / 1000);
      // the slices the window shows, unless a band just moved: then every slice
      // near it, so nothing that is about to be seen is left from another instant
      drawRange(moved ? g.near[0] : g.seen[0], moved ? g.near[1] : g.seen[1]);
      sinceDraw = 0;
    }
    requestAnimationFrame(drawFrame);
  }

  // boot: measurePage the page, reshuffle the field across all of it, start drifting
  textBlocks = Array.prototype.slice.call(document.querySelectorAll("[data-safe]"));
  measurePage();
  makeRenderer(sliceMetrics().ratio);
  rebuildForViewport();
  placeField();
  function refitPage() {
    var before = pageH, beforeK = pxPerUnit;
    measurePage();
    rebuildForViewport();
    if (Math.abs(pageH - before) > 40 || Math.abs(pxPerUnit - beforeK) > 0.5) placeField();
  }
  window.addEventListener("resize", refitPage);
  window.addEventListener("orientationchange", refitPage);
  if (window.visualViewport) window.visualViewport.addEventListener("resize", refitPage);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refitPage);
  requestAnimationFrame(drawFrame);

  // the page's flat shapes float on their own keyframes: keep their solid
  // bodies on top of them, a few times a second, without reading the DOM
  // every drawFrame
  setInterval(function () { measureSolidShapes(); }, 400);

  // the page grows after boot: projects render, fonts land. re-fit if it did
  [900, 2000, 4000].forEach(function (ms) { setTimeout(refitPage, ms); });

  // hook for the recorder
  window.__bg = {
    pieces: function () { return pieces.map(function (b) { return { x: b.pos.x, y: b.pos.y, z: b.pos.z, r: b.r }; }); },
    info: function () {
      return pieces.map(function (b) {
        return {
          fill: b.base, darkFill: b.dark, r: b.r,
          outline: b.outline.material.color.getHexString(),
          shadow: b.shadow.material.color.getHexString(),
          x: Math.round(b.pos.x * 100) / 100, y: Math.round(b.pos.y * 100) / 100
        };
      });
    },
    project: function (i) {
      var b = pieces[i];
      return { x: (b.pos.x / halfPageW + 1) * viewW / 2, y: (halfPageH - b.pos.y) * pxPerUnit };
    },
    glCanvas: function () {
      var c = renderer.getContext();
      return {
        calls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        webgl2: renderer.capabilities.isWebGL2,
        lost: c.isContextLost(),
        rev: T.REVISION
      };
    },
    slices: function () {
      var live = [];
      for (var i = 0; i < slices.length; i++) if (slices[i].live) live.push(i);
      return { n: slices.length, ch: sliceH, chdev: sliceDevH, wdev: viewDevW, dpr: pxRatio, live: live, band: sliceMargin };
    },
    scale: function () { return pxPerUnit; },
    cadence: function () {
      var a = renderer ? renderer.getContext().getContextAttributes() : null;
      return {
        driftMs: Math.round(DRIFT_MS * 10) / 10, busy: fieldBusy(), antialias: a ? !!a.antialias : null,
        seen: lastSeen, near: lastNear, sinceDraw: Math.round(sinceDraw)
      };
    },
    viewport: function () { return { w: viewW, h: viewH, dpr: pxRatio, pageH: pageH, pxPerUnit: pxPerUnit }; },
    reshuffle: reshuffle,
    solidShapes: function () { return solidShapes.length; },
    bandFills: function () { return bandFills.length; },
    near: function (x, y, rr) { return hitsSolidShape(x, y, rr); },
    obs: function () { return solidShapes.map(function (o) { return { x: o.cx, y: o.cy, hw: o.hw, hh: o.hh, rad: o.rad }; }); },
    poke: function (i, vx, vy) { pieces[i].vel.set(vx, vy, 0); },
    theme: function (dark) {
      document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
      themeLabel.textContent = dark ? "Dark" : "Light";
      paintInk(dark);
    },
    manual: function (v) { manual = !!v; last = 0; },
    step: function (ms) { advanceWorld(ms / 1000); renderer.render(scene, camera); },
    viewW: function () { return viewW; },
    pageH: function () { return pageH; }
  };
})();
