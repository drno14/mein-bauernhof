import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { propMaterial } from './world/props.js';

/*
 * Pferde-Ausrüstung: Schabracke, Sattel, Zaumzeug, Brustgurt, Halsband mit Glocke.
 * Alle Teile sind Low-Poly mit Vertexfarben und hängen an Knochen des Pferdes → bewegen sich mit der Animation.
 * Die Geometrie ist im Pferde-Koordinatensystem gebaut (+Z vorne, +Y oben, Pferd ≈ 1,7 hoch, 2,3 lang).
 */

const LEATHER = { braun: 0x6b3a1a, schwarz: 0x1f1f24, rot: 0xa8261f, blau: 0x2b4f9e, weiss: 0xe8e4d8 };
const GOLD = 0xd8b04a, IRON = 0x9a9ea6;

/** Ausrüstungsplätze mit allen Varianten: [Schlüssel, Name, Farbe zur Anzeige, Preis]. */
export const TACK_SLOTS = {
  pad: {
    name: 'Schabracke', icon: '🟥', bone: 'Torso',
    variants: [
      ['rot', 'Rot', 0xc43a31, 30], ['blau', 'Blau', 0x2f5fb8, 30], ['gruen', 'Grün', 0x3a8a4a, 30],
      ['gelb', 'Gelb', 0xe6b830, 30], ['weiss', 'Weiss', 0xeeeeee, 35], ['lila', 'Lila', 0x7a43a8, 40],
    ],
  },
  saddle: {
    name: 'Sattel', icon: '🏇', bone: 'Torso',
    variants: [
      ['eng_braun', 'Englisch braun', LEATHER.braun, 80], ['eng_schwarz', 'Englisch schwarz', LEATHER.schwarz, 90],
      ['west_braun', 'Western braun', 0x8a5226, 120], ['west_rot', 'Western rot', LEATHER.rot, 130],
    ],
  },
  bridle: {
    name: 'Zaumzeug', icon: '🪢', bone: 'Head',
    variants: [
      ['braun', 'Braun', LEATHER.braun, 50], ['schwarz', 'Schwarz', LEATHER.schwarz, 55],
      ['rot', 'Rot', LEATHER.rot, 60], ['blau', 'Blau', LEATHER.blau, 60],
    ],
  },
  breast: {
    name: 'Brustgurt', icon: '〰️', bone: 'Torso',
    variants: [['braun', 'Braun', LEATHER.braun, 40], ['schwarz', 'Schwarz', LEATHER.schwarz, 45], ['rot', 'Rot', LEATHER.rot, 45]],
  },
  bell: {
    name: 'Halsband', icon: '🔔', bone: 'Neck',
    variants: [['glocke', 'Mit Glocke', GOLD, 35], ['blumen', 'Blumenkranz', 0xe86aa0, 25]],
  },
};
export const TACK_PRICE = (slot, key) => TACK_SLOTS[slot].variants.find((v) => v[0] === key)?.[3] ?? 0;

// ---------- Geometrie-Helfer ----------
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _one = new THREE.Vector3(1, 1, 1);
function paint(geo, hex) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute('uv');
  const c = new THREE.Color(hex), n = g.attributes.position.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
/** Quader mit Drehung (rx, ry, rz in Bogenmass, Reihenfolge Y-X-Z). */
function box(w, h, d, x, y, z, hex, rx = 0, ry = 0, rz = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  _e.set(rx, ry, rz, 'YXZ'); _q.setFromEuler(_e);
  g.applyMatrix4(new THREE.Matrix4().compose(_v.set(x, y, z), _q, _one));
  return paint(g, hex);
}
/** Dünner Riemen von a nach b (Breite w, Dicke t). */
function strap(a, b, w, t, hex) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), dir = B.clone().sub(A), L = dir.length();
  const g = new THREE.BoxGeometry(w, t, L);
  _q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.normalize());
  g.applyMatrix4(new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), _q, _one));
  return paint(g, hex);
}
function cyl(r, h, x, y, z, hex, rx = 0, rz = 0, seg = 8) {
  const g = new THREE.CylinderGeometry(r, r, h, seg);
  _e.set(rx, 0, rz, 'YXZ'); _q.setFromEuler(_e);
  g.applyMatrix4(new THREE.Matrix4().compose(_v.set(x, y, z), _q, _one));
  return paint(g, hex);
}
function ball(r, x, y, z, hex) { return paint(new THREE.IcosahedronGeometry(r, 1).translate(x, y, z), hex); }
const merge = (parts) => mergeGeometries(parts, false);
/** Links/rechts spiegeln: f(sx) liefert die Teile einer Seite (sx = +1 / -1). */
const both = (f) => [...f(1), ...f(-1)];

// ---------- Teile ----------
// Schabracke: Stoffdecke über dem Rücken mit Randstreifen
function padGeo(hex) {
  const trim = new THREE.Color(hex).multiplyScalar(0.55).getHex();
  const L = 0.4, phi = 0.95, cx = 0.1 + 0.5 * L * Math.cos(phi), cy = 1.31 - 0.5 * L * Math.sin(phi);
  const ex = 0.1 + L * Math.cos(phi), ey = 1.31 - L * Math.sin(phi);
  return merge([
    box(0.2, 0.035, 0.95, 0, 1.31, -0.08, hex),
    ...both((s) => [
      box(L, 0.032, 0.95, s * cx, cy, -0.08, hex, 0, 0, -s * phi),
      box(0.06, 0.04, 0.97, s * ex, ey, -0.08, trim, 0, 0, -s * phi),
    ]),
    box(0.22, 0.04, 0.03, 0, 1.31, 0.4, trim), box(0.22, 0.04, 0.03, 0, 1.31, -0.56, trim),
  ]);
}

// Sattel: englisch (flach) oder Western (Horn, grosse Fender)
function saddleGeo(key) {
  const west = key.startsWith('west');
  const hex = west ? (key === 'west_rot' ? LEATHER.rot : 0x8a5226) : (key === 'eng_schwarz' ? LEATHER.schwarz : LEATHER.braun);
  const dark = new THREE.Color(hex).multiplyScalar(0.7).getHex();
  const P = [];
  const fl = west ? 0.42 : 0.34, fw = west ? 0.6 : 0.46, phi = 0.9;
  P.push(box(west ? 0.24 : 0.2, 0.05, west ? 0.58 : 0.5, 0, 1.37, -0.02, hex));
  P.push(box(west ? 0.2 : 0.18, west ? 0.11 : 0.08, 0.07, 0, west ? 1.42 : 1.41, -0.3, dark));           // Hinterzwiesel
  P.push(box(0.16, west ? 0.1 : 0.08, 0.07, 0, west ? 1.42 : 1.41, 0.25, dark));                           // Vorderzwiesel
  if (west) {
    P.push(cyl(0.028, 0.1, 0, 1.5, 0.26, GOLD));                                                           // Horn
    P.push(cyl(0.06, 0.025, 0, 1.55, 0.26, GOLD));
  }
  const cx = 0.09 + 0.5 * fl * Math.cos(phi), cy = 1.36 - 0.5 * fl * Math.sin(phi);
  P.push(...both((s) => [
    box(fl, 0.04, fw, s * cx, cy, 0.0, hex, 0, 0, -s * phi),                                              // Sattelblatt / Fender
    ...(west ? [box(0.04, 0.045, fw + 0.02, s * (0.09 + fl * Math.cos(phi)), 1.36 - fl * Math.sin(phi), 0, dark, 0, 0, -s * phi)] : []),
    strap([s * 0.3, 1.1, 0.02], [s * 0.34, 0.78, 0.02], 0.035, 0.015, dark),                             // Steigbügelriemen
    box(0.02, 0.02, 0.12, s * 0.345, 0.76, 0.02, IRON), box(0.02, 0.02, 0.12, s * 0.345, 0.64, 0.02, IRON), // Steigbügel
    box(0.02, 0.14, 0.02, s * 0.345, 0.7, 0.075, IRON), box(0.02, 0.14, 0.02, s * 0.345, 0.7, -0.035, IRON),
    strap([s * 0.3, 1.0, 0.1], [s * 0.27, 0.52, 0.1], 0.05, 0.02, dark),                                 // Gurt seitlich
  ]));
  P.push(box(0.56, 0.035, 0.1, 0, 0.5, 0.1, dark));                                                         // Gurt unter dem Bauch
  return merge(P);
}

// Zaumzeug im Koordinatensystem des Kopfes (z entlang des Kopfes nach vorne, y oben), dann auf das Pferd gedreht
function bridleGeo(key) {
  const hex = LEATHER[key] ?? LEATHER.braun, s = 0.022, t = 0.016;
  const P = [];
  P.push(box(0.24, s, t, 0, 0.09, -0.1, hex));                         // Stirnband
  P.push(box(0.2, s, t, 0, 0.0, 0.12, hex, 0, 0, 0), box(0.2, s, t, 0, -0.085, 0.12, hex)); // Nasenriemen oben/unten
  P.push(...both((sx) => [
    box(t, 0.18, s, sx * 0.1, 0, 0.12, hex),                          // Nasenriemen seitlich
    strap([sx * 0.11, 0.09, -0.1], [sx * 0.1, 0.0, 0.12], s, t, hex),  // Backenstück
    strap([sx * 0.12, 0.09, -0.1], [sx * 0.15, -0.07, -0.13], s, t, hex), // Kehlriemen
    ball(0.022, sx * 0.1, -0.03, 0.2, IRON),                           // Gebiss
    box(0.012, 0.012, 0.03, sx * 0.1, 0.09, -0.1, GOLD),               // Schnalle
  ]));
  P.push(box(0.2, 0.012, 0.012, 0, -0.03, 0.2, IRON));
  P.push(box(0.2, 0.03, 0.012, 0, 0.09, -0.1 + 0.012, GOLD));          // Zierstreifen am Stirnband
  return merge(P);
}
const BRIDLE_AXIS = { x: 0, y: 1.38, z: 0.9, rx: 0.62 };

// Zügel (am Zaumzeug befestigt, locker über den Hals zum Sattel)
function reinsGeo(key) {
  const hex = LEATHER[key] ?? LEATHER.braun;
  return merge(both((sx) => [
    strap([sx * 0.1, 1.27, 1.0], [sx * 0.13, 1.5, 0.78], 0.02, 0.012, hex),
    strap([sx * 0.13, 1.5, 0.78], [sx * 0.15, 1.52, 0.5], 0.02, 0.012, hex),
    strap([sx * 0.15, 1.52, 0.5], [sx * 0.1, 1.46, 0.3], 0.02, 0.012, hex),
  ]));
}

function breastGeo(key) {
  const hex = LEATHER[key] ?? LEATHER.braun;
  return merge([
    ...both((s) => [
      strap([s * 0.3, 1.12, 0.28], [s * 0.2, 0.88, 0.62], 0.04, 0.016, hex),
      strap([s * 0.2, 0.88, 0.62], [0, 0.82, 0.68], 0.04, 0.016, hex),
    ]),
    cyl(0.035, 0.015, 0, 0.82, 0.69, GOLD, Math.PI / 2),
  ]);
}

// Halsband: Ring um den Hals (Halsachse ≈ 45° nach vorne/oben)
function bellGeo(key) {
  const P = [];
  const c = { x: 0, y: 1.4, z: 0.6 }, ax = new THREE.Vector3(0, 0.7, 0.7);
  const rot = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), ax);
  const place = (g) => g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(c.x, c.y, c.z), rot, _one));
  const ring = [];
  if (key === 'glocke') {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ring.push(box(0.09, 0.03, 0.04, Math.cos(a) * 0.16, Math.sin(a) * 0.19, 0, LEATHER.rot, 0, 0, a + Math.PI / 2));
    }
    ring.push(ball(0.045, 0, -0.2, 0.0, GOLD), box(0.03, 0.05, 0.03, 0, -0.16, 0, GOLD));
  } else {
    const cols = [0xe86aa0, 0xf6d24a, 0xffffff, 0x8a5ae0, 0xe86aa0, 0xf6d24a];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      ring.push(ball(0.04, Math.cos(a) * 0.16, Math.sin(a) * 0.19, 0, i % 3 === 2 ? 0x3a8a4a : cols[i % cols.length]));
    }
  }
  const g = merge(ring); place(g);
  return g;
}

const _cache = new Map();
function geoFor(slot, key) {
  const k = `${slot}:${key}`;
  if (_cache.has(k)) return _cache.get(k);
  let geo = null;
  const hexOf = () => TACK_SLOTS.pad.variants.find((v) => v[0] === key)?.[2] ?? 0xc43a31;
  if (slot === 'pad') geo = padGeo(hexOf());
  else if (slot === 'saddle') geo = saddleGeo(key);
  else if (slot === 'bridle') {
    const g = bridleGeo(key);
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(BRIDLE_AXIS.x, BRIDLE_AXIS.y, BRIDLE_AXIS.z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(BRIDLE_AXIS.rx, 0, 0)), _one);
    g.applyMatrix4(m);
    geo = merge([g, reinsGeo(key)]);
  } else if (slot === 'breast') geo = breastGeo(key);
  else if (slot === 'bell') geo = bellGeo(key);
  _cache.set(k, geo);
  return geo;
}

// ---------- Anlegen ----------
function findBone(animal, name) {
  let bone = null, sm = null;
  animal.model.traverse((o) => { if (o.isBone && o.name === name) bone = o; if (o.isSkinnedMesh && !sm) sm = o; });
  return { bone, sm };
}

/** Rüstet ein Pferd aus. cfg = { pad, saddle, bridle, breast, bell } (Variantenschlüssel oder null). */
export function applyTack(animal, cfg) {
  if (!animal || animal.name !== 'horse') return;
  animal.tack = { ...(cfg ?? {}) };
  animal.tackMeshes ??= {};
  for (const [slot, def] of Object.entries(TACK_SLOTS)) {
    const key = animal.tack[slot];
    const cur = animal.tackMeshes[slot];
    if (cur && cur.userData.key === key) continue;
    if (cur) { cur.removeFromParent(); delete animal.tackMeshes[slot]; }
    if (!key) continue;
    const geo = geoFor(slot, key);
    if (!geo) continue;
    const { bone, sm } = findBone(animal, def.bone);
    const mesh = new THREE.Mesh(geo, propMaterial);
    mesh.castShadow = true; mesh.frustumCulled = false;
    mesh.userData.key = key;
    if (bone && sm) {
      // Ruhepose des Knochens: Knochen-Inverse (Mesh-Raum) mal Inverse der Mesh-Transformation relativ zum Pferd
      // → die im Pferde-Raum gebaute Geometrie sitzt so am Knochen, wie sie gebaut wurde, egal wie das Pferd gerade animiert ist.
      animal.root.updateWorldMatrix(true, true);
      const meshRel = animal.root.matrixWorld.clone().invert().multiply(sm.matrixWorld);
      const local = sm.skeleton.boneInverses[sm.skeleton.bones.indexOf(bone)].clone().multiply(meshRel.invert());
      local.decompose(mesh.position, mesh.quaternion, mesh.scale);
      bone.add(mesh);
    } else animal.model.add(mesh);
    animal.tackMeshes[slot] = mesh;
  }
}

export const hasTack = (animal) => !!animal?.tack && Object.values(animal.tack).some(Boolean);
