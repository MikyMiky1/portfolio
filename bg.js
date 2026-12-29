
(function () {
  "use strict";

  var T = window.THREE;

  var canvas = document.getElementById("bg");
  var renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setClearAlpha(0);
  renderer.outputColorSpace = T.SRGBColorSpace;

  var scene = new T.Scene();
  // orthographic, mapped to the whole document: one world unit is a fixed
  // number of pixels, so the shapes keep their size down the page
  var camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 400);
  var CAM_Z = 20;
  camera.position.set(0, 0, CAM_Z);
  camera.lookAt(0, 0, 0);

  var K = 118;                       // pixels per world unit
  var HX = 6, HY = 3.6, ZMIN = -0.34, ZMAX = 0.34;   // the slab: back layer, front layer

  var W = 0, H = 0, DPR = 1;

  var INK_LIGHT = 0x0B0B0B;
  var INK_DARK = 0xF2EFEA;
  var outlineMaterials = [];
  var shadowMaterials = [];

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

  // the portfolio's own accents, flat, with fixed fills
  var PINK = "#F3C9D6", LEMON = "#F2C94C", CORAL = "#E01B24", LILAC = "#D6246E", PAPER2 = "#FBF9F5";

  // the field: spread over the whole document at load, already settled
  var _seed = 20261229;
  function rnd() { _seed = (_seed * 1103515245 + 12345) & 0x7fffffff; return _seed / 0x7fffffff; }

  // every shape is a strong accent with a pattern: no plain fills, so there is
  // always something to read inside the silhouette, in either theme
  var PALETTE = [PINK, LEMON, CORAL, LILAC, LEMON, PINK, CORAL, LILAC, LEMON];
  var PATTERNS = ["stripes", "dots", "checker", "rings", "dots", "checker", "stripes", "rings"];

  var balls = [];
  var ballMeshes = [];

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

  function makeBall(spec) {
    var g = new T.Group();
    var geo = new T.SphereGeometry(spec.r, 40, 28);

    var shadowMat = new T.MeshBasicMaterial({ color: INK_LIGHT });
    shadowMaterials.push(shadowMat);
    var shadow = new T.Mesh(geo, shadowMat);
    shadow.position.set(0.17, -0.17, -0.5);
    g.add(shadow);

    var outlineMat = new T.MeshBasicMaterial({ color: INK_LIGHT, side: T.BackSide });
    outlineMaterials.push(outlineMat);
    var outline = new T.Mesh(geo, outlineMat);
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
    scene.add(g);

    ballMeshes.push(body);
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

  function drift(b, speed) {
    var a = Math.random() * Math.PI * 2;
    b.vel.set(Math.cos(a) * speed, Math.sin(a) * speed, 0);
  }

  function scatter() {
    _seed = (Date.now() % 1000000000) + 7;
    layout();
  }

  // ---------------------------------------------------------------- physics
  var REST = 0.97;
  var K_SPRING = 320, C_SPRING = 26;
  var MAX_SPEED = 34, MIN_SPEED = 0.14;
  var K_HOME = 4.2, C_HOME = 4.1;   // damped, no overshoot: it rolls home, it is not yanked

  // text blocks the shapes keep clear of, measured once in page space:
  // nothing here depends on the scroll position
  var zones = [];
  var rects = [];
  var PAD = 0.34;

  function buildZones() {
    rects.length = 0;
    var sx = window.pageXOffset || 0, sy = window.pageYOffset || 0;
    var range = document.createRange();
    for (var i = 0; i < zones.length; i++) {
      var el = zones[i];
      // the box an element occupies is often the whole column; the text is
      // what matters, so measure the text itself
      range.selectNodeContents(el);
      var rs = range.getClientRects();
      for (var k = 0; k < rs.length; k++) {
        var r = rs[k];
        if (r.width < 6 || r.height < 6) continue;
        var left = r.left + sx, top = r.top + sy;
        rects.push({
          x0: (left / W * 2 - 1) * HX,
          x1: ((left + r.width) / W * 2 - 1) * HX,
          y1: (1 - top / H * 2) * HY,
          y0: (1 - (top + r.height) / H * 2) * HY
        });
      }
    }
  }

  function hitsZone(x, y, rr) {
    for (var i = 0; i < rects.length; i++) {
      var z = rects[i];
      if (x > z.x0 - rr && x < z.x1 + rr && y > z.y0 - rr && y < z.y1 + rr) return true;
    }
    return false;
  }

  function clearField() {
    for (var i = 0; i < balls.length; i++) {
      scene.remove(balls[i].group);
      balls[i].group.traverse(function (o) { if (o.geometry) o.geometry.dispose(); });
    }
    balls.length = 0;
    ballMeshes.length = 0;
    outlineMaterials.length = 0;
    shadowMaterials.length = 0;
  }

  // scatter the field over the whole page in one pass: no gathering, no
  // settling, no visible entrance. the first frame is the final layout.
  function layout() {
    clearField();
    var cell = 2.7;
    var cols = Math.max(3, Math.round(2 * HX / cell));
    var rows = Math.max(3, Math.round(2 * HY / cell));
    var cw = 2 * HX / cols, ch = 2 * HY / rows;
    var placed = [];
    for (var cy = 0; cy < rows; cy++) {
      for (var cx = 0; cx < cols; cx++) {
        var r = 0.24 + Math.pow(rnd(), 1.7) * 0.42;
        var x = -HX + cx * cw + cw * (0.16 + rnd() * 0.68);
        var y = -HY + cy * ch + ch * (0.16 + rnd() * 0.68);
        x = Math.min(Math.max(x, -HX + r), HX - r);
        y = Math.min(Math.max(y, -HY + r), HY - r);
        if (hitsZone(x, y, r + PAD)) continue;
        var clash = false;
        for (var q = 0; q < placed.length; q++) {
          var dx = x - placed[q].x, dy = y - placed[q].y;
          if (Math.sqrt(dx * dx + dy * dy) < (r + placed[q].r) * 1.12) { clash = true; break; }
        }
        if (clash) continue;
        placed.push({ x: x, y: y, r: r });
        var spec = {
          r: r, x: x, y: y,
          z: 0,
          base: PALETTE[Math.floor(rnd() * PALETTE.length)],
          pat: PATTERNS[Math.floor(rnd() * PATTERNS.length)]
        };
        var b = makeBall(spec);
        b.group.position.copy(b.pos);
        b.home = new T.Vector3(x, y, 0);
        b.phase = rnd() * Math.PI * 2;
        b.orbitR = 0.45 + rnd() * 0.65;
        b.orbitW = 0.20 + rnd() * 0.16;
        b.pos.z = ZMIN + rnd() * (ZMAX - ZMIN);
        b.vel.set(Math.cos(b.phase + 1.57) * 0.45, Math.sin(b.phase + 1.57) * 0.45, 0);
        balls.push(b);
      }
    }
    applyTheme(document.documentElement.getAttribute("data-theme") === "dark");
  }

  var grabbed = null;
  var grabOffset = new T.Vector3();
  var dragPlane = new T.Plane();
  var targetPoint = new T.Vector3();
  var cameraDir = new T.Vector3(0, 0, -1);

  function substep(dt) {
    var i, b;

    for (i = 0; i < balls.length; i++) {
      b = balls[i];

      if (b === grabbed) {
        var ax = (targetPoint.x + grabOffset.x - b.pos.x) * K_SPRING - b.vel.x * C_SPRING;
        var ay = (targetPoint.y + grabOffset.y - b.pos.y) * K_SPRING - b.vel.y * C_SPRING;
        var az = (targetPoint.z + grabOffset.z - b.pos.z) * K_SPRING - b.vel.z * C_SPRING;
        var mag = Math.sqrt(ax * ax + ay * ay + az * az);
        if (mag > 1400) { var s = 1400 / mag; ax *= s; ay *= s; az *= s; }
        b.vel.x += ax * dt; b.vel.y += ay * dt; b.vel.z += az * dt;
      } else {
        // a slow orbit around its own anchor: lazy drift that always ends up
        // back where it belongs, however far it was thrown
        b.phase += b.orbitW * dt;
        var hx = b.home.x + Math.cos(b.phase) * b.orbitR;
        var hy = b.home.y + Math.sin(b.phase) * b.orbitR;
        var kx = (hx - b.pos.x) * K_HOME - b.vel.x * C_HOME;
        var ky = (hy - b.pos.y) * K_HOME - b.vel.y * C_HOME;
        var km = Math.sqrt(kx * kx + ky * ky);
        if (km > 24) { kx = kx / km * 24; ky = ky / km * 24; }
        b.vel.x += kx * dt;
        b.vel.y += ky * dt;
      }

      // steer around the text
      if (b !== grabbed && rects.length) {
        for (var z = 0; z < rects.length; z++) {
          var zr = rects[z];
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

      if (b.pos.x - b.r < -HX) { b.pos.x = -HX + b.r; if (b.vel.x < 0) b.vel.x = -b.vel.x * REST; }
      if (b.pos.x + b.r > HX) { b.pos.x = HX - b.r; if (b.vel.x > 0) b.vel.x = -b.vel.x * REST; }
      if (b.pos.y - b.r < -HY) { b.pos.y = -HY + b.r; if (b.vel.y < 0) b.vel.y = -b.vel.y * REST; }
      if (b.pos.y + b.r > HY) { b.pos.y = HY - b.r; if (b.vel.y > 0) b.vel.y = -b.vel.y * REST; }
      // inside the slab: bounce off the back and the front layer, never out
      if (b.pos.z < ZMIN) { b.pos.z = ZMIN; if (b.vel.z < 0) b.vel.z = -b.vel.z * REST; }
      if (b.pos.z > ZMAX) { b.pos.z = ZMAX; if (b.vel.z > 0) b.vel.z = -b.vel.z * REST; }
    }

    for (i = 0; i < balls.length; i++) {
      for (var j = i + 1; j < balls.length; j++) {
        var a = balls[i], c = balls[j];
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

  // ---------------------------------------------------------------- input
  var raycaster = new T.Raycaster();
  var pointer = new T.Vector2();

  function setPointer(ev) {
    var rect = canvas.getBoundingClientRect();
    pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
  }

  function pick() {
    raycaster.setFromCamera(pointer, camera);
    var hits = raycaster.intersectObjects(ballMeshes, false);
    if (!hits.length) return null;
    for (var i = 0; i < balls.length; i++) if (balls[i].body === hits[0].object) return { ball: balls[i], point: hits[0].point };
    return null;
  }

  // The canvas sits behind the page, so pointer events never reach it directly.
  // Listen on the window instead: a press that lands on a shape starts a grab,
  // a press on a link, button or field is left alone so the page stays usable.
  var UI = "a,button,input,select,textarea,label,summary,[role=button]";

  function overUI(el) {
    return !!(el && el.closest && el.closest(UI));
  }

  window.addEventListener("pointerdown", function (ev) {
    if (ev.pointerType === "touch") return;
    if (overUI(ev.target)) return;
    setPointer(ev);
    var hit = pick();
    if (!hit) return;
    ev.preventDefault();
    grabbed = hit.ball;
    camera.getWorldDirection(cameraDir);
    dragPlane.setFromNormalAndCoplanarPoint(cameraDir, hit.point);
    grabOffset.subVectors(grabbed.pos, hit.point);
    grabbed.outline.scale.setScalar(1.085);
    // read the press point now, so the spring target is exactly where the shape
    // already is: no jump, no re-anchor, no flicker on the first frame
    raycaster.setFromCamera(pointer, camera);
    raycaster.ray.intersectPlane(dragPlane, targetPoint);
    document.documentElement.style.cursor = "grabbing";
    try { canvas.setPointerCapture(ev.pointerId); } catch (e) {}
  }, true);

  window.addEventListener("pointermove", function (ev) {
    if (ev.pointerType === "touch") return;
    setPointer(ev);
    if (grabbed) {
      raycaster.setFromCamera(pointer, camera);
      raycaster.ray.intersectPlane(dragPlane, targetPoint);
      return;
    }
    if (overUI(ev.target)) { document.documentElement.style.cursor = ""; return; }
    document.documentElement.style.cursor = pick() ? "grab" : "";
  }, true);

  function release(ev) {
    if (grabbed) { grabbed.outline.scale.setScalar(1.05); grabbed = null; }
    document.documentElement.style.cursor = "";
    if (ev && canvas.hasPointerCapture && canvas.hasPointerCapture(ev.pointerId)) canvas.releasePointerCapture(ev.pointerId);
  }
  window.addEventListener("pointerup", release, true);
  window.addEventListener("pointercancel", release, true);

  window.addEventListener("keydown", function (e) {
    if (e.key === "r" || e.key === "R") scatter();
  });

  // ---------------------------------------------------------------- theme
  // the site flips --line between ink and paper, so the outlines follow it;
  // the fills never change, which is what keeps them off the bands behind them
  function applyTheme(dark) {
    for (var i = 0; i < balls.length; i++) {
      var b = balls[i];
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
  function currentDark() {
    return document.documentElement.getAttribute("data-theme") === "dark";
  }
  if (window.MutationObserver) {
    new MutationObserver(function () { applyTheme(currentDark()); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  }
  applyTheme(currentDark());

  // ---------------------------------------------------------------- render
  function measure() {
    W = document.documentElement.clientWidth || window.innerWidth;
    H = Math.max(document.documentElement.scrollHeight, window.innerHeight);
    HX = (W / 2) / K;
    HY = (H / 2) / K;
  }

  function resize() {
    // a page-tall buffer: keep the pixel ratio at 1 once the page gets long
    DPR = Math.min(window.devicePixelRatio || 1, H > 2400 ? 1 : 2);
    measure();
    renderer.setPixelRatio(DPR);
    renderer.setSize(W, H, false);
    canvas.style.height = H + "px";
    camera.left = -HX; camera.right = HX; camera.top = HY; camera.bottom = -HY;
    camera.updateProjectionMatrix();
    buildZones();
    for (var i = 0; i < balls.length; i++) {
      var b = balls[i];
      b.pos.x = Math.min(Math.max(b.pos.x, -HX + b.r), HX - b.r);
      b.pos.y = Math.min(Math.max(b.pos.y, -HY + b.r), HY - b.r);
      b.group.position.copy(b.pos);
    }
  }

  var last = 0, manual = false;
  var spinWant = new T.Vector3(), spinQ = new T.Quaternion(), spinId = new T.Quaternion();

  function advance(dt) {
    var steps = 4, h = dt / steps;
    for (var s = 0; s < steps; s++) substep(h);

    for (var i = 0; i < balls.length; i++) {
      var b = balls[i];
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

  function frame(now) {
    if (!last) last = now;
    var dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (!manual) advance(dt);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }

  // boot: measure the page, scatter the field across all of it, start drifting
  zones = Array.prototype.slice.call(document.querySelectorAll("[data-safe]"));
  measure();
  resize();
  layout();
  window.addEventListener("resize", function () {
    var before = H;
    measure();
    resize();
    if (Math.abs(H - before) > 40) layout();
  });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      var before = H;
      measure();
      resize();
      if (Math.abs(H - before) > 40) layout();
    });
  }
  requestAnimationFrame(frame);

  // the page grows after boot: projects render, fonts land. re-fit if it did
  [900, 2000, 4000].forEach(function (ms) {
    setTimeout(function () {
      var before = H;
      measure();
      resize();
      if (Math.abs(H - before) > 40) layout();
    }, ms);
  });

  // hook for the recorder
  window.__bg = {
    balls: function () { return balls.map(function (b) { return { x: b.pos.x, y: b.pos.y, z: b.pos.z, r: b.r }; }); },
    info: function () {
      return balls.map(function (b) {
        return {
          fill: b.base, darkFill: b.dark, r: b.r,
          outline: b.outline.material.color.getHexString(),
          shadow: b.shadow.material.color.getHexString(),
          x: Math.round(b.pos.x * 100) / 100, y: Math.round(b.pos.y * 100) / 100
        };
      });
    },
    project: function (i) {
      var v = balls[i].pos.clone().project(camera);
      return { x: (v.x * 0.5 + 0.5) * W, y: (-v.y * 0.5 + 0.5) * H };
    },
    scatter: scatter,
    theme: function (dark) {
      document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
      themeLabel.textContent = dark ? "Dark" : "Light";
      applyTheme(dark);
    },
    manual: function (v) { manual = !!v; last = 0; },
    step: function (ms) { advance(ms / 1000); renderer.render(scene, camera); },
    W: function () { return W; },
    H: function () { return H; }
  };
})();
