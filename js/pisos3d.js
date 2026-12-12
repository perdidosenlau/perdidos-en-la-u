// Plano por pisos en 3D: apila los pisos de un edificio, con el piso elegido sólido y los demás transparentes.
// Necesita lib/three3d.js (window.T3). Uso desde eie.html:
//   Pisos3D.init(contenedor, {onPick:id=>…, onFloor:f=>…});
//   Pisos3D.update({rooms, floors, floor, sel, corr:f=>[{x,y,w,h}], types});
window.Pisos3D = (function () {
  const S = 0.01, GAP = 3.4;               // 1000 unidades del plano = 10 en 3D; separación entre pisos
  const ABIERTOS = ['pasillo', 'circ', 'entrada', 'salida'];
  let T, ren, scene, cam, ctl, cont, grupo, labels, onPick, onFloor, col = {};
  let picks = [], losas = [], etiquetas = [], frame = 0, anim = 0, pisoAct = null, estado = null;

  function color(v) {
    const i = document.createElement('i'); i.style.color = `var(${v})`; cont.appendChild(i);
    const c = getComputedStyle(i).color; i.remove(); return new T.Color(c);
  }
  const nivel = f => (f - 1) * GAP;

  function init(el, opts) {
    T = window.T3.THREE; cont = el; onPick = opts.onPick; onFloor = opts.onFloor;
    ['--soft', '--room', '--pr', '--ac', '--ink', '--mute', '--bg', '--line'].forEach(v => col[v] = color(v));
    ren = new T.WebGLRenderer({ antialias: true }); ren.setPixelRatio(Math.min(devicePixelRatio, 2));
    el.appendChild(ren.domElement);
    scene = new T.Scene(); scene.background = col['--soft'];
    cam = new T.PerspectiveCamera(40, 1, 0.1, 500);
    scene.add(new T.HemisphereLight(0xffffff, 0x888c96, 2.4));
    const sol = new T.DirectionalLight(0xffffff, 1.3); sol.position.set(-8, 20, 12); scene.add(sol);
    grupo = new T.Group(); scene.add(grupo);
    labels = document.createElement('div'); labels.className = 'lbl3d'; el.appendChild(labels);

    ctl = new window.T3.OrbitControls(cam, ren.domElement);
    ctl.maxPolarAngle = 1.5; ctl.minDistance = 4; ctl.maxDistance = 60; ctl.screenSpacePanning = false;
    ctl.addEventListener('change', pedir);
    // Vista inicial: desde la entrada (abajo del plano), un poco elevada.
    ctl.target.set(5, 0, 5.5); cam.position.set(5 - 7, 13, 5.5 + 17); ctl.update();

    let down = null;
    ren.domElement.addEventListener('pointerdown', e => down = [e.clientX, e.clientY]);
    ren.domElement.addEventListener('pointerup', e => {
      if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) tocar(e);
      down = null;
    });
    new ResizeObserver(tam).observe(el); tam();
  }

  function limpiar() {
    grupo.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    grupo.clear(); picks = []; losas = []; etiquetas = []; labels.innerHTML = '';
  }
  function caja(x, z, w, d, h, y, mat) {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
    m.position.set(x + w / 2, y + h / 2, z + d / 2); grupo.add(m); return m;
  }
  function bordes(m, c, op) {
    const l = new T.LineSegments(new T.EdgesGeometry(m.geometry), new T.LineBasicMaterial({ color: c, transparent: op < 1, opacity: op }));
    m.add(l);
  }

  function update(st) {
    if (!ren) return; estado = st; limpiar();
    const { rooms, floors, floor, sel, corr } = st;
    for (const f of floors) {
      const act = f === floor, y = nivel(f), arriba = f > floor, op = act ? 1 : arriba ? 0.06 : 0.16;
      const mat = (c, o = op) => new T.MeshLambertMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o >= 1 });
      // Losa del piso (también sirve para tocar otro piso y cambiarse a él)
      const losa = caja(0.1, 0.1, 9.8, 10.8, 0.12, y - 0.12, mat(col['--bg'], act ? 1 : arriba ? 0.07 : 0.22));
      bordes(losa, col['--pr'], act ? 0.9 : arriba ? 0.18 : 0.35); losa.userData = { floor: f }; losas.push(losa);
      if (act) for (const c of corr(f)) caja(c.x * S, c.y * S, c.w * S, c.h * S, 0.02, y, new T.MeshBasicMaterial({ color: col['--soft'] }));
      for (const r of rooms.filter(r => r.floor === f && !r.pending)) {
        const on = r.id === sel, abierto = ABIERTOS.includes(r.type), circ = r.type === 'circ';
        // Gradas y ascensores suben hasta el piso de arriba, como un ducto; las aulas son cajas bajas.
        const h = circ && f < Math.max(...floors) ? GAP - 0.12 : circ ? 0.9 : abierto ? 0.05 : 0.9;
        const c = on ? col['--ac'] : r.type === 'entrada' ? col['--pr'] : abierto ? col['--soft'] : col['--room'];
        const m = caja(r.x * S + 0.03, r.y * S + 0.03, r.w * S - 0.06, r.h * S - 0.06, h, y, mat(c, on ? 1 : circ ? (act ? 0.55 : arriba ? 0.05 : 0.12) : op));
        bordes(m, on ? col['--ac'] : col['--pr'], act ? 0.8 : arriba ? 0.12 : 0.25);
        if (act) {
          m.userData = { id: r.id }; picks.push(m);
          if (r.type === 'oficina' && r.code === 'Of.' && !on) continue;   // sin número todavía: no se rotula
          const d = document.createElement('span'); d.textContent = r.code; if (on) d.className = 'on';
          labels.appendChild(d); etiquetas.push({ d, p: new T.Vector3((r.x + r.w / 2) * S, y + Math.min(h, 0.9) + 0.15, (r.y + r.h / 2) * S) });
        }
      }
      // Número de piso al costado
      const d = document.createElement('span'); d.textContent = 'Piso ' + f; d.className = 'piso' + (act ? ' act' : '');
      labels.appendChild(d); etiquetas.push({ d, p: new T.Vector3(-0.3, y + 0.2, 10.6) });
    }
    if (floor !== pisoAct) { const primera = pisoAct === null; pisoAct = floor; mirarPiso(floor, primera); }
    pedir();
  }

  function mirarPiso(f, ya) {
    cancelAnimationFrame(anim);
    const dy = nivel(f) - ctl.target.y, t0 = ctl.target.clone(), c0 = cam.position.clone(), ini = performance.now();
    const dur = ya || matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 600;
    const paso = now => {
      const p = dur ? Math.min(1, (now - ini) / dur) : 1, k = 1 - Math.pow(1 - p, 3);
      ctl.target.set(t0.x, t0.y + dy * k, t0.z); cam.position.set(c0.x, c0.y + dy * k, c0.z); ctl.update();
      if (p < 1) anim = requestAnimationFrame(paso);
    };
    anim = requestAnimationFrame(paso);
  }

  function tocar(e) {
    const r = ren.domElement.getBoundingClientRect(), p = new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    const rc = new T.Raycaster(); rc.setFromCamera(p, cam);
    const h = rc.intersectObjects([...picks, ...losas], false)[0];
    if (!h) return;
    if (h.object.userData.id) onPick(h.object.userData.id);
    else if (h.object.userData.floor && h.object.userData.floor !== pisoAct) onFloor(h.object.userData.floor);
  }
  function tam() {
    const r = cont.getBoundingClientRect(); if (!r.width) return; ren.setSize(r.width, r.height, false); cam.aspect = r.width / r.height; cam.updateProjectionMatrix();
    // En pantallas angostas la cámara se aleja para que quepa el piso completo.
    const off = cam.position.clone().sub(ctl.target), dist = 23 / Math.min(1, cam.aspect * 1.35);
    if (!tam.hecho) { cam.position.copy(ctl.target).add(off.setLength(dist)); ctl.update(); tam.hecho = true; }
    pedir();
  }
  function pedir() { if (!frame) frame = requestAnimationFrame(dibujar); }
  function dibujar() {
    frame = 0; ren.render(scene, cam);
    const r = cont.getBoundingClientRect();
    for (const { d, p } of etiquetas) {
      const v = p.clone().project(cam), vis = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05;
      d.style.display = vis ? '' : 'none';
      if (vis) d.style.transform = `translate(${(v.x + 1) / 2 * r.width}px,${(1 - v.y) / 2 * r.height}px) translate(-50%,-50%)`;
    }
  }
  return { init, update, listo: () => !!ren, resize: tam };
})();
