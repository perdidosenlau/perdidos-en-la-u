// Vista 3D del campus: levanta cada edificio de data/campus.js según sus pisos.
// Necesita lib/three3d.js (define window.T3). Uso desde index.html:
//   Vista3D.init(contenedor, CAMPUS, {onPick:id=>…}); Vista3D.select(id, volar); Vista3D.verCaja([x0,y0,x1,y1]);
window.Vista3D = (function () {
  const PISO = 3.6;                      // metros por piso
  const BAJOS = { house: 1, grandstand: 1, greenhouse: 1, roof: 1, garage: 1, shed: 1, kiosk: 1 };
  let T, ren, scene, cam, ctl, cont, tip, tag, D, onPick;
  const meshes = [], byId = {};
  let sel = null, hover = null, frame = 0, anim = 0, col = {};

  // Plano del mapa (x al este, y al sur) → 3D (X al este, Y arriba, Z al sur).
  const shapes = g => g.map(p => {
    const s = new T.Shape(p[0].map(([x, y]) => new T.Vector2(x, -y)));
    s.holes = p.slice(1).map(r => new T.Path(r.map(([x, y]) => new T.Vector2(x, -y))));
    return s;
  });
  const alto = e => (e.levels || BAJOS[e.kind] || 2) * PISO + 0.8;
  function color(v) {
    const i = document.createElement('i'); i.style.color = `var(${v})`; cont.appendChild(i);
    const c = getComputedStyle(i).color; i.remove(); return new T.Color(c);
  }
  const plano = (g, c, y, orden) => {
    const geo = new T.ShapeGeometry(shapes(g)); geo.rotateX(-Math.PI / 2);
    const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: c, polygonOffset: true, polygonOffsetFactor: -orden, polygonOffsetUnits: -orden }));
    m.position.y = y; m.renderOrder = orden; scene.add(m); return m;
  };

  function init(el, data, opts) {
    T = window.T3.THREE; cont = el; D = data; onPick = opts.onPick;
    ['--map', '--campus', '--green', '--court', '--park', '--water', '--road', '--bld', '--bld0', '--ac', '--pr', '--ink'].forEach(v => col[v] = color(v));
    ren = new T.WebGLRenderer({ antialias: true });
    ren.setPixelRatio(Math.min(devicePixelRatio, 2));
    el.appendChild(ren.domElement);
    scene = new T.Scene(); scene.background = col['--map'];
    cam = new T.PerspectiveCamera(38, 1, 5, 12000);
    scene.add(new T.HemisphereLight(0xffffff, 0x8a8f99, 2.2));
    const sol = new T.DirectionalLight(0xffffff, 1.6); sol.position.set(-500, 900, 300); scene.add(sol);

    for (const f of D.fincas) plano(f.g, col['--campus'], 0, 1);
    const Z = { verde: '--green', cancha: '--court', parqueo: '--park', agua: '--water' };
    for (const z of D.zonas) plano(z.g, col[Z[z.k]], 0.05, 2);
    const pts = [];
    for (const c of D.caminos) for (const l of c.g) for (let i = 1; i < l.length; i++) pts.push(l[i - 1][0], 0.2, l[i - 1][1], l[i][0], 0.2, l[i][1]);
    const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
    scene.add(new T.LineSegments(lg, new T.LineBasicMaterial({ color: col['--road'] })));

    for (const e of D.edificios) {
      const geo = new T.ExtrudeGeometry(shapes(e.g), { depth: alto(e), bevelEnabled: false });
      geo.rotateX(-Math.PI / 2);
      const base = e.name ? col['--bld'] : col['--bld0'];
      const m = new T.Mesh(geo, new T.MeshLambertMaterial({ color: base }));
      m.userData = { id: e.id, base, e }; meshes.push(m); byId[e.id] = m; scene.add(m);
      const borde = new T.LineSegments(new T.EdgesGeometry(geo, 30), new T.LineBasicMaterial({ color: col['--pr'], transparent: true, opacity: 0.35 }));
      m.add(borde);
    }

    ctl = new window.T3.OrbitControls(cam, ren.domElement);
    ctl.screenSpacePanning = false; ctl.maxPolarAngle = 1.42; ctl.minDistance = 40; ctl.maxDistance = 4500;
    ctl.addEventListener('change', pedir);
    const [x, y, w, h] = D.caja;
    ctl.target.set(x + w / 2, 0, y + h / 2); cam.position.set(x + w / 2 - 350, 1250, y + h / 2 + 1350); ctl.update();

    tip = Object.assign(document.createElement('div'), { className: 'tip3d' }); el.appendChild(tip);
    tag = Object.assign(document.createElement('div'), { className: 'tag3d' }); el.appendChild(tag);
    let down = null;
    ren.domElement.addEventListener('pointerdown', ev => down = [ev.clientX, ev.clientY]);
    ren.domElement.addEventListener('pointerup', ev => {
      if (down && Math.hypot(ev.clientX - down[0], ev.clientY - down[1]) < 6) { const m = rayo(ev); if (m) onPick(m.userData.id); }
      down = null;
    });
    ren.domElement.addEventListener('pointermove', ev => { if (ev.pointerType === 'mouse' && !ev.buttons) mover(ev); });
    ren.domElement.addEventListener('pointerleave', () => { pintarHover(null); });
    new ResizeObserver(tam).observe(el); tam();
  }
  const ray = () => new T.Raycaster();
  function rayo(ev) {
    const r = ren.domElement.getBoundingClientRect(), p = new T.Vector2((ev.clientX - r.left) / r.width * 2 - 1, -(ev.clientY - r.top) / r.height * 2 + 1);
    const rc = ray(); rc.setFromCamera(p, cam); const h = rc.intersectObjects(meshes, false)[0]; return h ? h.object : null;
  }
  function mover(ev) {
    const m = rayo(ev); pintarHover(m);
    if (m) { const r = cont.getBoundingClientRect(); tip.textContent = m.userData.e.name || 'Edificio sin nombre'; tip.style.transform = `translate(${ev.clientX - r.left + 14}px,${ev.clientY - r.top + 14}px)`; }
  }
  function pintarHover(m) {
    if (hover === m) return;
    if (hover && hover.userData.id !== sel) hover.material.color.copy(hover.userData.base);
    hover = m; tip.style.display = m ? 'block' : 'none'; ren.domElement.style.cursor = m ? 'pointer' : '';
    if (m && m.userData.id !== sel) m.material.color.copy(m.userData.base).lerp(col['--ac'], 0.25);
    pedir();
  }
  function tam() { const r = cont.getBoundingClientRect(); if (!r.width) return; ren.setSize(r.width, r.height, false); cam.aspect = r.width / r.height; cam.updateProjectionMatrix(); pedir(); }
  function pedir() { if (!frame) frame = requestAnimationFrame(dibujar); }
  function dibujar() {
    frame = 0; ren.render(scene, cam);
    const m = byId[sel];
    if (m) {
      const e = m.userData.e, v = new T.Vector3(e.c[0], alto(e) + 3, e.c[1]).project(cam), r = cont.getBoundingClientRect();
      const vis = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      tag.style.display = vis ? 'block' : 'none';
      tag.style.transform = `translate(${(v.x + 1) / 2 * r.width}px,${(1 - v.y) / 2 * r.height}px) translate(-50%,-100%)`;
    } else tag.style.display = 'none';
  }
  // Mueve la cámara hasta mirar el punto (x, z) a la distancia dada, conservando el ángulo actual.
  function volar(x, z, dist) {
    cancelAnimationFrame(anim);
    const t0 = ctl.target.clone(), c0 = cam.position.clone(), off = c0.clone().sub(t0).setLength(dist);
    const t1 = new T.Vector3(x, 0, z), c1 = t1.clone().add(off), ini = performance.now();
    const dur = matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 700;
    const paso = now => {
      const p = dur ? Math.min(1, (now - ini) / dur) : 1, k = 1 - Math.pow(1 - p, 3);
      ctl.target.lerpVectors(t0, t1, k); cam.position.lerpVectors(c0, c1, k); ctl.update();
      if (p < 1) anim = requestAnimationFrame(paso);
    };
    anim = requestAnimationFrame(paso);
  }
  function select(id, fly) {
    const prev = byId[sel]; if (prev) prev.material.color.copy(prev.userData.base);
    sel = id; const m = byId[id];
    if (m) {
      m.material.color.copy(col['--ac']); tag.textContent = m.userData.e.name || 'Edificio sin nombre';
      if (fly) { const e = m.userData.e, [a, b, c, d] = e.bb; volar(e.c[0], e.c[1], Math.max(320, Math.max(c - a, d - b, alto(e)) * 6) / ancho()); }
    }
    pedir();
  }
  // En pantallas angostas (celular vertical) hay que alejarse más para que quepa lo mismo.
  const ancho = () => Math.min(1, cam.aspect * 1.25);
  function verCaja([x0, y0, x1, y1]) { volar((x0 + x1) / 2, (y0 + y1) / 2 + (y1 - y0) * 0.06, Math.max(x1 - x0, y1 - y0) * 1.55 / ancho()); }
  return { init, select, verCaja, listo: () => !!ren };
})();
