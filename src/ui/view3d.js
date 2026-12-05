// Интерактивный 3D-просмотр собранного изделия или 3D-деталей.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const PALETTE = [0xe7cfaa, 0xf2dfc0, 0xd4b183, 0xc38d5c, 0xa96b43, 0xf7ead3, 0xbf8a5b, 0xe4bc8e];
const INK = 0x7d4528;
let woodTex = null;
let woodBump = null;
function makeWood() {
  if (woodTex) return;
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#d8b07a'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 260; i++) {
    const y = Math.random() * 512;
    g.strokeStyle = `rgba(${120 + Math.random() * 50},${72 + Math.random() * 35},${35 + Math.random() * 25},${0.05 + Math.random() * 0.12})`;
    g.lineWidth = 0.6 + Math.random() * 2.2;
    g.beginPath();
    for (let x = 0; x <= 512; x += 8) {
      const yy = y + Math.sin((x / 512) * Math.PI * (2 + Math.random() * 3) + i) * (2 + Math.random() * 4);
      if (x === 0) g.moveTo(x, yy); else g.lineTo(x, yy);
    }
    g.stroke();
  }
  for (let i = 0; i < 18; i++) {
    const x = Math.random() * 512, y = Math.random() * 512, r = 3 + Math.random() * 10;
    g.strokeStyle = 'rgba(95,55,28,0.18)'; g.lineWidth = 1.2;
    g.beginPath(); g.ellipse(x, y, r, r * 0.55, Math.random() * Math.PI, 0, Math.PI * 2); g.stroke();
  }
  woodTex = new THREE.CanvasTexture(c);
  woodTex.wrapS = woodTex.wrapT = THREE.RepeatWrapping;
  woodTex.repeat.set(1.8, 1.8);
  woodTex.colorSpace = THREE.SRGBColorSpace;
  woodTex.anisotropy = 4;
  const b = document.createElement('canvas'); b.width = 512; b.height = 512;
  const bg = b.getContext('2d'); bg.drawImage(c, 0, 0); bg.globalCompositeOperation = 'saturation'; bg.fillStyle = '#808080'; bg.fillRect(0, 0, 512, 512);
  woodBump = new THREE.CanvasTexture(b);
  woodBump.wrapS = woodBump.wrapT = THREE.RepeatWrapping; woodBump.repeat.set(1.8, 1.8);
}
function woodMaterial(color = 0xffffff, opts = {}) {
  makeWood();
  return new THREE.MeshStandardMaterial({ map: woodTex, bumpMap: woodBump, bumpScale: 0.018, color, roughness: 0.72, metalness: 0.02, ...opts });
}

function shapeFromPart(part, depth) {
  const shape = new THREE.Shape();
  const pts = part.outline;
  if (!pts || pts.length < 3) return null;
  shape.moveTo(pts[0][0], -pts[0][1]);
  for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], -pts[i][1]);
  shape.closePath();
  for (const hole of part.holes || []) {
    if (hole.length < 3) continue;
    const path = new THREE.Path();
    path.moveTo(hole[0][0], -hole[0][1]);
    for (let i = 1; i < hole.length; i++) path.lineTo(hole[i][0], -hole[i][1]);
    path.closePath();
    shape.holes.push(path);
  }
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: 0.35, bevelThickness: 0.35, bevelSegments: 1, curveSegments: 8 });
}

function addMesh(group, geo, color, edges = true) {
  const mat = woodMaterial(color, { side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  if (edges) {
    const line = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 28), new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.35 }));
    mesh.add(line);
  }
  return mesh;
}

function panel(group, w, h, d, color, x, y, z, rx = 0, ry = 0, rz = 0) {
  const geo = new RoundedBoxGeometry(w, h, d, 2, 0.7);
  const mesh = new THREE.Mesh(geo, woodMaterial(color));
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  mesh.castShadow = true; mesh.receiveShadow = true;
  group.add(mesh);
  const line = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.25 }));
  mesh.add(line);
  return mesh;
}

function flatScene(prepared) {
  const group = new THREE.Group();
  const parts = prepared.parts;
  const base = parts[0];
  const baseBox = bboxOf(base);
  let z = 0;
  parts.forEach((part, i) => {
    const geo = shapeFromPart(part, prepared.config.thickness || 3);
    if (!geo) return;
    const b = bboxOf(part);
    const mesh = addMesh(group, geo, PALETTE[i % PALETTE.length], true);
    mesh.position.set(b.cx - baseBox.cx, -(b.cy - baseBox.cy), z);
    z += (prepared.config.thickness || 3) + 0.12;
  });
  return { group, mode: 'assembled' };
}

function partsScene(prepared) {
  const group = new THREE.Group();
  const parts = prepared.parts;
  const gap = 8;
  const cols = Math.ceil(Math.sqrt(parts.length));
  const items = parts.map((p) => ({ p, b: bboxOf(p) }));
  const maxW = Math.max(...items.map((i) => i.b.w), 1);
  const maxH = Math.max(...items.map((i) => i.b.h), 1);
  let idx = 0;
  for (let r = 0; r < Math.ceil(items.length / cols); r++) {
    for (let c = 0; c < cols && idx < items.length; c++, idx++) {
      const { p, b } = items[idx];
      const geo = shapeFromPart(p, prepared.config.thickness || 3);
      if (!geo) continue;
      const mesh = addMesh(group, geo, PALETTE[idx % PALETTE.length], false);
      mesh.position.set(c * (maxW + gap) - (cols - 1) * (maxW + gap) / 2 + (maxW - b.w) / 2, 0, r * (maxH + gap) + (maxH - b.h) / 2);
    }
  }
  return { group, mode: 'parts' };
}

function boxScene(preview) {
  const group = new THREE.Group();
  const W = preview.W, D = preview.D, H = preview.H, t = 3;
  const lid = preview.lid !== false;
  panel(group, W, t, D, 0xe4c79e, 0, 0, 0); // дно
  panel(group, W, H, t, 0xe9d3ae, 0, H / 2, -D / 2);
  panel(group, W, H, t, 0xe9d3ae, 0, H / 2, D / 2);
  panel(group, t, H, D, 0xdfc39a, -W / 2, H / 2, 0);
  panel(group, t, H, D, 0xdfc39a, W / 2, H / 2, 0);
  if (lid) panel(group, W + 10, t, D + 10, 0xd2a97b, 0, H + t * 1.4, 0);
  if (preview.tray) panel(group, W * 0.65, t * 1.6, D * 0.55, 0xc98e5e, 0, H * 0.45, 0);
  return { group, mode: 'assembled' };
}

function houseScene(preview) {
  const group = new THREE.Group();
  const W = preview.W, D = preview.D, H = preview.H, roofH = preview.roofH || 45, t = 3;
  panel(group, W, t, D, 0xe4c79e, 0, 0, 0);
  panel(group, W, H, t, 0xead5b2, 0, H / 2, -D / 2);
  panel(group, W, H, t, 0xead5b2, 0, H / 2, D / 2);
  panel(group, t, H, D, 0xdfc39a, -W / 2, H / 2, 0);
  panel(group, t, H, D, 0xdfc39a, W / 2, H / 2, 0);
  // фронтоны
  const tri = new THREE.Shape();
  tri.moveTo(-W / 2, 0); tri.lineTo(W / 2, 0); tri.lineTo(0, roofH); tri.closePath();
  const triGeo = new THREE.ExtrudeGeometry(tri, { depth: t, bevelEnabled: false });
  for (const z of [-D / 2, D / 2]) {
    const m = addMesh(group, triGeo.clone(), 0xead5b2, true);
    m.position.set(0, H, z);
  }
  // скаты
  const e = 8;
  const slope = Math.hypot(W / 2 + e, roofH) + 2;
  const angle = Math.atan2(roofH, W / 2 + e);
  panel(group, slope, t * 1.2, D + 2 * e, 0xc48150, -W / 4 - e / 2, H + roofH / 2, 0, 0, 0, angle);
  panel(group, slope, t * 1.2, D + 2 * e, 0xd49a67, W / 4 + e / 2, H + roofH / 2, 0, 0, 0, -angle);
  // дверь и окна
  panel(group, Math.min(34, W * 0.28), Math.min(42, H * 0.38), t * 1.4, 0x8d552f, 0, H * 0.2, D / 2 + t * 0.8);
  for (const x of [-W * 0.27, W * 0.27]) panel(group, Math.min(20, W * 0.16), Math.min(22, H * 0.2), t * 1.4, 0xf5e0a8, x, H * 0.35, D / 2 + t * 0.8);
  return { group, mode: 'assembled' };
}

function calendarScene(preview) {
  const group = new THREE.Group();
  const W = preview.W || 190, H = preview.H || 150, cube = preview.cube || 50, t = 3;
  panel(group, W, 12, 70, 0xdfc39a, 0, 6, 0);
  panel(group, t, H, 60, 0xd2a97b, -W / 2 + 24, H / 2, 0);
  panel(group, t, H, 60, 0xd2a97b, W / 2 - 24, H / 2, 0);
  panel(group, W, t, 20, 0xd2a97b, 0, H, 0);
  for (const x of [-cube / 2 - 6, cube / 2 + 6]) {
    panel(group, cube, cube, cube, 0xe7c48e, x, 40 + cube / 2, 0);
  }
  return { group, mode: 'assembled' };
}

function dollhouseScene(preview) {
  const group = new THREE.Group();
  const W = preview.W || 180, D = preview.D || 120, H = preview.H || 300, roofH = preview.roofH || 50, t = 3;
  const floorH = H / 3;
  for (let i = 0; i < 3; i++) {
    const y = i * floorH;
    panel(group, W, t, D, 0xe4c79e, 0, y, 0);
    panel(group, W, floorH, t, 0xead5b2, 0, y + floorH / 2, -D / 2);
    panel(group, t, floorH, D, 0xdfc39a, -W / 2, y + floorH / 2, 0);
    panel(group, t, floorH, D, 0xdfc39a, W / 2, y + floorH / 2, 0);
    // мебель
    panel(group, 34, 12, 24, 0xb97a4f, -40, y + 7, 20);
    panel(group, 26, 10, 18, 0xc99a6c, 20, y + 6, 15);
    panel(group, 18, 20, 18, 0xb97a4f, 60, y + 10, 25);
    if (i === 0) panel(group, 22, 34, 2, 0x8d552f, 0, y + 17, D / 2 - 2);
  }
  const e = 8;
  const tri = new THREE.Shape(); tri.moveTo(-W / 2, 0); tri.lineTo(W / 2, 0); tri.lineTo(0, roofH); tri.closePath();
  const triGeo = new THREE.ExtrudeGeometry(tri, { depth: t, bevelEnabled: false });
  for (const z of [-D / 2, D / 2]) { const m = addMesh(group, triGeo.clone(), 0xead5b2, true); m.position.set(0, H, z); }
  const angle = Math.atan2(roofH, W / 2 + e);
  const slope = Math.hypot(W / 2 + e, roofH) + 2;
  panel(group, slope, t * 1.2, D + 2 * e, 0xc48150, -W / 4 - e / 2, H + roofH / 2, 0, 0, 0, angle);
  panel(group, slope, t * 1.2, D + 2 * e, 0xd49a67, W / 4 + e / 2, H + roofH / 2, 0, 0, 0, -angle);
  return { group, mode: 'assembled' };
}

function cylinder(group, rTop, rBot, h, color, x, y, z, seg = 16) {
  const geo = new THREE.CylinderGeometry(rTop, rBot, h, seg);
  const mesh = new THREE.Mesh(geo, woodMaterial(color));
  mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh); return mesh;
}
function lighthouseScene(p) {
  const group = new THREE.Group();
  const W = p.W || 130, H = p.H || 230, R = W / 2;
  cylinder(group, R, R, 8, 0xdfc39a, 0, 4, 0, 24);
  cylinder(group, R * 0.92, R, H, 0xe9d3ae, 0, H / 2, 0, 24);
  cylinder(group, R + 8, R + 8, 6, 0xd2a97b, 0, H + 4, 0, 24);
  cylinder(group, R * 0.62, R * 0.72, 46, 0xf2dcb0, 0, H + 30, 0, 16);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(R * 0.78, 48, 16), woodMaterial(0xb96f43));
  roof.position.set(0, H + 78, 0); group.add(roof);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const win = new THREE.Mesh(new THREE.BoxGeometry(10, 14, 2), woodMaterial(0xf7e2a6));
    win.position.set(Math.cos(a) * R * 0.97, H + 30, Math.sin(a) * R * 0.97); win.rotation.y = -a; group.add(win);
  }
  for (const [y, size] of [[H * 0.35, 14], [H * 0.55, 10], [H * 0.72, 8]]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(size, size, 2), woodMaterial(0x6b4226));
    win.position.set(0, y, -R * 0.98); group.add(win);
  }
  return { group, mode: 'assembled' };
}
function carScene(p) {
  const group = new THREE.Group();
  const W = p.W || 170, D = p.D || 70, H = p.H || 60;
  panel(group, W, 8, D, 0xd9b27e, 0, 8, 0);
  panel(group, 70, 26, D + 6, 0xc48150, -W * 0.2, 25, 0);
  panel(group, 34, 22, D + 4, 0xe0b784, W * 0.28, 24, 0);
  for (const x of [-W * 0.32, W * 0.32]) for (const z of [-D / 2 - 4, D / 2 + 4]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(18, 18, 8, 24), woodMaterial(0x6a4328));
    wheel.rotation.z = Math.PI / 2; wheel.position.set(x, 20, z); wheel.castShadow = true; group.add(wheel);
  }
  const driver = new THREE.Mesh(new THREE.CylinderGeometry(12, 14, 24, 16), woodMaterial(0x4e7c8a));
  driver.position.set(W * 0.05, 40, 0); group.add(driver);
  const head = new THREE.Mesh(new THREE.SphereGeometry(10, 16, 12), woodMaterial(0xe9c9a5));
  head.position.set(W * 0.05, 58, 0); group.add(head);
  return { group, mode: 'assembled' };
}
function windmillScene(p) {
  const group = new THREE.Group();
  const W = p.W || 110, H = p.H || 170;
  panel(group, W, H, W, 0xe4c79e, 0, H / 2, 0);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(W * 0.72, 44, 4), woodMaterial(0xb96f43));
  roof.rotation.y = Math.PI / 4; roof.position.set(0, H + 22, 0); group.add(roof);
  for (let i = 0; i < 4; i++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(10, 90, 2), woodMaterial(0xd9a36f));
    b.position.set(Math.cos(i * Math.PI / 2) * 30, H * 0.7 + Math.sin(i * Math.PI / 2) * 30, -W / 2 - 8);
    b.rotation.z = i * Math.PI / 2; group.add(b);
  }
  return { group, mode: 'assembled' };
}
function ferrisScene(p) {
  const group = new THREE.Group();
  const W = p.W || 190, R = W / 2 - 12, H = p.H || 210;
  for (const z of [-15, 15]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(R, 5, 10, 48), woodMaterial(0xc48150));
    ring.position.set(0, H * 0.7, z); group.add(ring);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const sp = new THREE.Mesh(new THREE.BoxGeometry(R, 4, 4), woodMaterial(0xd9a36f));
    sp.position.set(Math.cos(a) * R / 2, H * 0.7 + Math.sin(a) * R / 2, 0); sp.rotation.z = a; group.add(sp);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(26, 22, 22), woodMaterial(0xe7c48e));
    cab.position.set(Math.cos(a) * R, H * 0.7 + Math.sin(a) * R, 0); group.add(cab);
  }
  panel(group, W, 12, 70, 0xdfc39a, 0, 6, 0);
  panel(group, 12, H * 0.7, 40, 0xd2a97b, -R * 0.55, H * 0.35, 0);
  panel(group, 12, H * 0.7, 40, 0xd2a97b, R * 0.55, H * 0.35, 0);
  return { group, mode: 'assembled' };
}
function gearsScene(p) {
  const group = new THREE.Group();
  panel(group, 120, 10, 50, 0xdfc39a, 0, 5, 0);
  panel(group, 30, 100, 12, 0xd2a97b, 0, 55, 0);
  const gear = (r, teeth, color, x, y) => {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 6, 24), new THREE.MeshStandardMaterial({ color }));
    body.rotation.x = Math.PI / 2; body.position.set(x, y, 0); group.add(body);
    for (let i = 0; i < teeth; i++) {
      const a = (i / teeth) * Math.PI * 2;
      const t = new THREE.Mesh(new THREE.BoxGeometry(7, 7, 6), new THREE.MeshStandardMaterial({ color }));
      t.position.set(x + Math.cos(a) * r, y + Math.sin(a) * r, 0); t.rotation.z = a; group.add(t);
    }
  };
  gear(48, 16, 0xc48150, -28, 80);
  gear(34, 12, 0xd9a36f, 28, 58);
  gear(24, 9, 0xe7c48e, 32, 112);
  panel(group, 6, 80, 2, 0x6b4226, -10, 88, 8);
  panel(group, 6, 58, 2, 0x6b4226, 10, 100, 8);
  return { group, mode: 'assembled' };
}
function towerScene(p) {
  const group = new THREE.Group();
  const W = p.W || 80, D = p.D || 80, H = p.H || 180;
  panel(group, W, H, D, 0xe4c79e, 0, H / 2, 0);
  panel(group, W + 12, 6, D + 12, 0xd2a97b, 0, H + 3, 0);
  for (const [x, z] of [[-W/2, -D/2], [-W/2, D/2], [W/2, -D/2], [W/2, D/2]]) panel(group, 14, 18, 14, 0xc48150, x, H + 14, z);
  panel(group, 26, 34, 2, 0x8d552f, 0, 20, -D/2 - 2);
  return { group, mode: 'assembled' };
}
function bridgeScene(p) {
  const group = new THREE.Group();
  const W = p.W || 190, D = p.D || 80, H = p.H || 90;
  panel(group, W, 10, D, 0xe4c79e, 0, 8, 0);
  for (const z of [-D/2, D/2]) panel(group, W, 10, 4, 0xc48150, 0, H - 6, z);
  for (const x of [-W/2, W/2]) for (const z of [-D/2, D/2]) panel(group, 8, H, 8, 0xd2a97b, x, H/2, z);
  return { group, mode: 'assembled' };
}
function planeScene(p) {
  const group = new THREE.Group();
  const W = p.W || 160, D = p.D || 70, H = p.H || 80;
  panel(group, W, 18, 18, 0xd9b27e, 0, 38, 0);
  panel(group, W * 0.46, 5, D * 1.5, 0xe7c48e, 0, 44, 0);
  panel(group, 30, 4, 40, 0xd9a36f, -W * 0.42, 54, 0);
  panel(group, 5, 46, 5, 0xc48150, -W / 2 - 4, 48, 0);
  for (const x of [-W * 0.25, W * 0.25]) for (const z of [-12, 12]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(8, 8, 6, 16), new THREE.MeshStandardMaterial({ color: 0x6a4328 }));
    wheel.rotation.x = Math.PI / 2; wheel.position.set(x, 18, z); group.add(wheel);
  }
  return { group, mode: 'assembled' };
}
function boatScene(p) {
  const group = new THREE.Group();
  const W = p.W || 160, D = p.D || 60, H = p.H || 100;
  panel(group, W, 26, D, 0xc48150, 0, 13, 0);
  panel(group, 10, H, 10, 0xd2a97b, 0, 26 + H / 2, 0);
  const sail = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0xf3dfbd, side: THREE.DoubleSide }));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 30, 0, 0, 120, 0, 50, 60, 0], 3));
  g.computeVertexNormals(); sail.geometry = g; group.add(sail);
  panel(group, W * 0.9, 4, D * 0.8, 0xe7c48e, 0, 28, 0);
  return { group, mode: 'assembled' };
}
function puzzleScene() {
  const group = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const g = new THREE.BoxGeometry(100, 22, 22);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: PALETTE[i] }));
    m.position.set(0, i * 18 - 45, (i % 2) * 16); m.rotation.y = i * 0.12; m.castShadow = true; group.add(m);
  }
  return { group, mode: 'assembled' };
}
function standScene(p) {
  const group = new THREE.Group();
  const W = p.W || 150, D = p.D || 100, H = p.H || 150;
  panel(group, W, 8, D, 0xe4c79e, 0, 4, 0);
  panel(group, W, H, 8, 0xead5b2, 0, H / 2, -D / 2 + 4);
  panel(group, 8, H, D, 0xdfc39a, -W / 2 + 4, H / 2, 0);
  panel(group, 8, H, D, 0xdfc39a, W / 2 - 4, H / 2, 0);
  panel(group, W - 12, 7, D - 12, 0xd2a97b, 0, H * 0.38, 0);
  panel(group, W - 12, 7, D - 12, 0xd2a97b, 0, H * 0.7, 0);
  return { group, mode: 'assembled' };
}
function rocketScene(p) {
  const group = new THREE.Group();
  const W = p.W || 70, H = p.H || 180;
  cylinder(group, W * 0.35, W * 0.35, H, 0xe4c79e, 0, H / 2, 0, 18);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(W * 0.35, W * 0.9, 18), woodMaterial(0xd9a36f));
  nose.position.set(0, H + W * 0.45, 0); group.add(nose);
  for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3; panel(group, 8, 40, 30, 0xc48150, Math.cos(a) * W * 0.38, 20, Math.sin(a) * W * 0.38, 0, a, 0); }
  return { group, mode: 'assembled' };
}
function dinoScene() {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(28, 24, 18), woodMaterial(0xd9a36f));
  body.scale.set(1.5, 0.9, 0.9); body.position.set(0, 60, 0); group.add(body);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(9, 13, 55, 16), woodMaterial(0xd9a36f));
  neck.position.set(35, 85, 0); neck.rotation.z = -0.45; group.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(14, 18, 14), woodMaterial(0xe4c79e));
  head.position.set(52, 108, 0); group.add(head);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(9, 60, 16), woodMaterial(0xc48150));
  tail.position.set(-48, 70, 0); tail.rotation.z = -1.2; group.add(tail);
  for (const [x, z] of [[-18, -16], [-18, 16], [18, -16], [18, 16]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 38, 12), woodMaterial(0xc48150));
    leg.position.set(x, 25, z); group.add(leg);
  }
  for (const x of [-20, 0, 20]) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(5, 16, 8), woodMaterial(0xb96f43));
    spike.position.set(x, 86, 0); group.add(spike);
  }
  return { group, mode: 'assembled' };
}
function meshPart(part, depth) {
  const geo = shapeFromPart(part, depth);
  if (!geo) return null;
  geo.center();
  return addMesh(new THREE.Group(), geo, PALETTE[0], true).parent;
}
function actualScene(prepared) {
  const group = new THREE.Group();
  const parts = prepared.parts || [];
  const byId = (id) => parts.find((p) => p.id === id);
  const body = byId('body'), leg = byId('leg');
  if (body && leg) {
    const b = bboxOf(body);
    const bodyMesh = addMesh(group, shapeFromPart(body, 3), 0xd9a36f, true);
    bodyMesh.position.set(0, b.h / 2, 0);
    const legMesh = addMesh(group, shapeFromPart(leg, 3), 0xc48150, true);
    const lb = bboxOf(leg);
    legMesh.position.set(-b.w * 0.22, lb.h / 2 - 8, 0);
    const leg2 = legMesh.clone(); leg2.position.x = b.w * 0.22; group.add(leg2);
    return { group, mode: 'dino' };
  }
  const bottom = byId('bottom'), front = byId('front'), side = byId('side');
  if (bottom && front && side) {
    const W = bboxOf(bottom).w, D = bboxOf(bottom).h, H = bboxOf(front).h;
    const b = addMesh(group, shapeFromPart(bottom, 3), 0xe4c79e, true); b.geometry.center(); b.geometry.rotateX(-Math.PI / 2); b.position.y = 0;
    for (const z of [-D / 2, D / 2]) { const m = addMesh(group, shapeFromPart(front, 3), 0xead5b2, true); m.geometry.center(); m.geometry.rotateX(Math.PI / 2); m.position.set(0, H / 2, z); }
    for (const x of [-W / 2, W / 2]) { const m = addMesh(group, shapeFromPart(side, 3), 0xdfc39a, true); m.geometry.center(); m.geometry.rotateY(Math.PI / 2); m.position.set(x, H / 2, 0); }
    const roof = byId('roof'), gable = byId('gable');
    if (roof) { const m = addMesh(group, shapeFromPart(roof, 3), 0xc48150, true); m.geometry.center(); m.position.set(0, H + 20, 0); }
    if (gable) { const m = addMesh(group, shapeFromPart(gable, 3), 0xead5b2, true); m.geometry.center(); m.position.set(0, H + 18, -D / 2); }
    return { group, mode: 'box' };
  }
  const base = byId('base'), back = byId('back'), lip = byId('lip');
  if (base && back) {
    const W = bboxOf(base).w, D = bboxOf(base).h;
    const b = addMesh(group, shapeFromPart(base, 3), 0xe4c79e, true); b.geometry.center(); b.geometry.rotateX(-Math.PI / 2); b.position.y = 0;
    const m = addMesh(group, shapeFromPart(back, 3), 0xead5b2, true); m.geometry.center(); m.geometry.rotateX(Math.PI / 2); m.position.set(0, bboxOf(back).h / 2, -D / 2 + 5);
    if (lip) { const l = addMesh(group, shapeFromPart(lip, 3), 0xd2a97b, true); l.geometry.center(); l.geometry.rotateX(Math.PI / 2); l.position.set(0, 10, D / 2 - 4); }
    return { group, mode: 'stand' };
  }
  return partsScene(prepared);
}
function bboxOf(part) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const [x, y] of part.outline) { minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); }
  return { minX, minY, maxX, maxY, w: maxX - minX, h: maxY - minY, cx: (minX + maxX) / 2, cy: (minY + maxY) / 2 };
}

export class Viewer3D {
  constructor(container, prepared, preview) {
    this.container = container;
    this.prepared = prepared;
    this.preview = preview;
    this.disposed = false;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xf8f0e2);
    this.camera = new THREE.PerspectiveCamera(32, 1, 1, 4000);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);
    this.pivot = new THREE.Group();
    this.scene.add(this.pivot);
    const built = this.build();
    this.mode = built.mode;
    this.pivot.add(built.group);
    this.group = built.group;
    this.centerAndFit(built.group);
    this.lights();
    this.bindControls();
    this.resize();
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(container);
    this.tick = this.tick.bind(this);
    this.raf = requestAnimationFrame(this.tick);
    this.reset();
  }

  build() {
    if (this.prepared.model.id === 'dino') return actualScene(this.prepared);
    const p = this.preview;
    if (p) {
      if (p.kind === 'house') return houseScene(p);
      if (p.kind === 'calendar') return calendarScene(p);
      if (p.kind === 'dollhouse') return dollhouseScene(p);
      if (p.kind === 'lighthouse') return lighthouseScene(p);
      if (p.kind === 'car') return carScene(p);
      if (p.kind === 'windmill') return windmillScene(p);
      if (p.kind === 'ferris') return ferrisScene(p);
      if (p.kind === 'gears') return gearsScene(p);
      if (p.kind === 'tower') return towerScene(p);
      if (p.kind === 'bridge') return bridgeScene(p);
      if (p.kind === 'plane') return planeScene(p);
      if (p.kind === 'boat') return boatScene(p);
      if (p.kind === 'puzzle') return puzzleScene(p);
      if (p.kind === 'stand') return standScene(p);
      if (p.kind === 'rocket') return rocketScene(p);
      return boxScene(p);
    }
    return actualScene(this.prepared);
  }

  centerAndFit(group) {
    const box = new THREE.Box3().setFromObject(group);
    const center = box.getCenter(new THREE.Vector3());
    group.position.sub(center);
    const size = box.getSize(new THREE.Vector3());
    this.radius = Math.max(size.x, size.y, size.z, 20);
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(this.radius * 0.85, this.radius * 0.9, 2, 64), new THREE.MeshStandardMaterial({ color: 0xdcc5a5, roughness: 0.95 }));
    floor.position.y = -size.y / 2 - 2;
    floor.receiveShadow = true;
    this.pivot.add(floor);
    const fit = this.radius * 1.55;
    this.home = new THREE.Vector3(fit * 0.95, fit * 0.62, fit * 1.25);
    this.camera.position.copy(this.home);
    this.camera.lookAt(0, 0, 0);
  }

  lights() {
    this.scene.add(new THREE.HemisphereLight(0xfff4e0, 0x8c6a4a, 1.25));
    const key = new THREE.DirectionalLight(0xfff2df, 2.6);
    key.position.set(1, 2, 1.4);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    this.scene.add(key);
    const fill = new THREE.DirectionalLight(0xffd9b0, 0.6);
    fill.position.set(-1, 0.5, -1);
    this.scene.add(fill);
  }

  bindControls() {
    let down = false, lx = 0, ly = 0;
    const el = this.renderer.domElement;
    el.style.touchAction = 'none';
    el.addEventListener('pointerdown', (e) => { down = true; lx = e.clientX; ly = e.clientY; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointerup', () => { down = false; });
    el.addEventListener('pointermove', (e) => {
      if (!down) return;
      const dx = e.clientX - lx, dy = e.clientY - ly;
      lx = e.clientX; ly = e.clientY;
      this.pivot.rotation.y += dx * 0.008;
      this.pivot.rotation.x = Math.max(-1.2, Math.min(1.2, this.pivot.rotation.x + dy * 0.008));
    });
    el.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.camera.position.multiplyScalar(e.deltaY > 0 ? 1.08 : 0.92);
      this.camera.lookAt(0, 0, 0);
    }, { passive: false });
    el.addEventListener('dblclick', () => this.reset());
  }

  setExploded(on) {
    if (!this.group) return;
    if (!this.explodedHome) {
      this.explodedHome = [];
      this.group.traverse((o) => { if (o.isMesh) this.explodedHome.push({ o, p: o.position.clone() }); });
    }
    for (const { o, p } of this.explodedHome) {
      o.position.copy(p);
      if (on) {
        if (o.position.lengthSq() === 0) o.position.set(18, 18, 0); else o.position.multiplyScalar(1.7);
      }
    }
    this.exploded = on;
  }

  reset() {
    this.pivot.rotation.set(0.18, -0.55, 0);
    if (this.home) this.camera.position.copy(this.home);
    this.camera.lookAt(0, 0, 0);
  }

  resize() {
    const w = this.container.clientWidth || 600;
    const h = this.container.clientHeight || 420;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  tick() {
    if (this.disposed) return;
    this.renderer.render(this.scene, this.camera);
    this.raf = requestAnimationFrame(this.tick);
  }

  snapshot() {
    const cw = this.container.clientWidth || 600;
    const ch = this.container.clientHeight || 420;
    const W = 1400;
    const H = Math.round(W * (ch / Math.max(cw, 1)));
    const oldRot = this.pivot.rotation.clone();
    const oldPos = this.camera.position.clone();
    try {
      this.pivot.rotation.set(0.18, -0.55, 0);
      this.camera.position.copy(this.home);
      this.camera.aspect = W / H;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(W, H, false);
      this.renderer.render(this.scene, this.camera);
      const data = this.renderer.domElement.toDataURL('image/jpeg', 0.93);
      this.pivot.rotation.copy(oldRot);
      this.camera.position.copy(oldPos);
      this.resize();
      return data;
    } catch {
      this.resize();
      return '';
    }
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.observer?.disconnect();
    this.renderer.dispose();
    this.container.innerHTML = '';
  }
}
