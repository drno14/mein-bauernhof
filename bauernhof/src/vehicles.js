import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SEA_LEVEL } from './world/terrain.js';
import { propMaterial } from './world/props.js';

/*
 * Fahrzeuge: Traktor und Pickup. E = einsteigen/aussteigen, W/S Gas/Rückwärts, A/D lenken, Shift = schneller.
 * Der Traktor erntet reife Felder, über die man fährt, und sät gleich neu.
 */
export const VEHICLES = {
  traktor: { name: 'Traktor', icon: '🚜', price: 600, max: 6, boost: 10, back: 3, turn: 1.3, radius: 1.5, camDist: 8, camHeight: 3.2, seat: 1.9 },
  auto:    { name: 'Pickup',  icon: '🛻', price: 900, max: 12, boost: 22, back: 5, turn: 1.1, radius: 1.8, camDist: 9, camHeight: 3, seat: 1.5 },
};

function paint(geo, hex) {
  const c = new THREE.Color(hex), n = geo.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return geo;
}
const box = (w, h, d, x, y, z, hex) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), hex);
const merge = (parts) => mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));
const wheelGeo = (r, w, tire, hub) => merge([
  paint(new THREE.CylinderGeometry(r, r, w, 14).rotateZ(Math.PI / 2), tire),
  paint(new THREE.CylinderGeometry(r * 0.55, r * 0.55, w + 0.04, 10).rotateZ(Math.PI / 2), hub),
]);

function buildTractor() {
  const g = new THREE.Group();
  const body = merge([
    box(1.1, 0.55, 1.6, 0, 1.05, 0.75, 0x2f8a3a),            // Motorhaube
    box(1.2, 0.35, 1.2, 0, 0.85, -0.55, 0x2f8a3a),           // Chassis hinten
    box(0.12, 0.7, 0.12, 0.35, 1.9, -0.2, 0x1f5a28), box(-0.12, 0.7, 0.12, -0.35, 1.9, -0.2, 0x1f5a28),
    box(0.12, 0.8, 0.12, 0.35, 1.9, -1.0, 0x1f5a28), box(0.12, 0.8, 0.12, -0.35, 1.9, -1.0, 0x1f5a28),
    box(1.05, 0.08, 1.1, 0, 2.3, -0.6, 0x1f5a28),            // Kabinendach
    box(0.8, 0.12, 0.7, 0, 1.15, -0.55, 0x2a2a2a),           // Sitz
    box(0.55, 0.08, 0.1, 0, 1.0, 1.55, 0xe0b020),            // Frontbalken
    paint(new THREE.CylinderGeometry(0.05, 0.05, 0.7, 6).translate(0.3, 1.7, 0.95), 0x222222),   // Auspuff
  ]);
  const bm = new THREE.Mesh(body, propMaterial); bm.castShadow = true; g.add(bm);
  const wheels = [];
  for (const [x, y, z, r, w] of [[0.85, 0.75, -0.7, 0.75, 0.4], [-0.85, 0.75, -0.7, 0.75, 0.4], [0.7, 0.45, 1.0, 0.45, 0.3], [-0.7, 0.45, 1.0, 0.45, 0.3]]) {
    const m = new THREE.Mesh(wheelGeo(r, w, 0x1d1d1d, 0xe0b020), propMaterial);
    m.position.set(x, y, z); m.castShadow = true; g.add(m); wheels.push(m);
  }
  return { group: g, wheels };
}

function buildCar() {
  const g = new THREE.Group();
  const body = merge([
    box(1.8, 0.55, 4.2, 0, 0.75, 0, 0xc0392b),               // Karosserie
    box(1.6, 0.6, 1.7, 0, 1.3, 0.55, 0xc0392b),              // Kabine
    box(1.62, 0.4, 1.3, 0, 1.35, 0.55, 0x2a3a4a),            // Fenster
    box(1.7, 0.08, 1.8, 0, 1.64, 0.55, 0xa02d22),            // Dach
    box(1.8, 0.35, 1.6, 0, 1.0, -1.35, 0x9a2e23),            // Ladefläche
    box(0.4, 0.14, 0.05, 0.6, 0.8, 2.12, 0xfff2a0), box(0.4, 0.14, 0.05, -0.6, 0.8, 2.12, 0xfff2a0),
    box(0.3, 0.12, 0.05, 0.65, 0.85, -2.12, 0xb01010), box(0.3, 0.12, 0.05, -0.65, 0.85, -2.12, 0xb01010),
    box(1.9, 0.12, 0.3, 0, 0.5, 2.0, 0x303030),              // Stossstange
  ]);
  const bm = new THREE.Mesh(body, propMaterial); bm.castShadow = true; g.add(bm);
  const wheels = [];
  for (const [x, z] of [[0.9, 1.3], [-0.9, 1.3], [0.9, -1.3], [-0.9, -1.3]]) {
    const m = new THREE.Mesh(wheelGeo(0.4, 0.25, 0x1d1d1d, 0xbdbdbd), propMaterial);
    m.position.set(x, 0.4, z); m.castShadow = true; g.add(m); wheels.push(m);
  }
  return { group: g, wheels };
}

export class Vehicles {
  constructor({ scene, terrain, worldCollides, hof }) {
    Object.assign(this, { scene, terrain, worldCollides, hof });
    this.list = [];       // { kind, x, z, heading, group, wheels, speed }
    this.active = null;   // das Fahrzeug, in dem man gerade sitzt
    this.prompt = '';
  }

  spawn(kind, x, z, heading = 0) {
    const def = VEHICLES[kind];
    if (!def) return null;
    const { group, wheels } = kind === 'traktor' ? buildTractor() : buildCar();
    const v = { kind, def, x, z, heading, speed: 0, group, wheels, roll: 0 };
    group.rotation.order = 'YXZ';
    this._place(v);
    this.scene.add(group);
    this.list.push(v);
    return v;
  }

  _place(v) {
    const T = this.terrain, s = Math.sin(v.heading), c = Math.cos(v.heading), L = v.kind === 'auto' ? 1.5 : 1.0;
    const hf = T.height(v.x + s * L, v.z + c * L), hb = T.height(v.x - s * L, v.z - c * L);
    v.group.position.set(v.x, (hf + hb) / 2, v.z);
    v.group.rotation.y = v.heading;
    v.group.rotation.x = -Math.atan2(hf - hb, L * 2);
  }

  nearest(pos, max = 4) {
    let best = null, bd = max * max;
    for (const v of this.list) {
      const d = (v.x - pos.x) ** 2 + (v.z - pos.z) ** 2;
      if (d <= bd) { bd = d; best = v; }
    }
    return best;
  }

  tryEnter(pos) {
    const v = this.nearest(pos);
    if (!v) return false;
    this.active = v;
    return true;
  }

  /** Aussteigen: freien Platz neben dem Fahrzeug suchen. */
  exit() {
    const v = this.active;
    if (!v) return null;
    const s = Math.sin(v.heading), c = Math.cos(v.heading);
    for (const [lx, lz] of [[2.4, 0], [-2.4, 0], [0, -3.2], [0, 3.2], [3.2, 2], [-3.2, 2]]) {
      const wx = v.x + lx * c + lz * s, wz = v.z - lx * s + lz * c;
      if (this.terrain.height(wx, wz) > SEA_LEVEL - 0.6 && !this.worldCollides(wx, wz, -Infinity, 0.35)) {
        this.active = null; v.speed = 0;
        return { x: wx, z: wz };
      }
    }
    return null;
  }

  /** Fahren. input = { throttle, steer, boost }. Gibt Position/Blickrichtung für Spieler und Kamera zurück. */
  drive(dt, input) {
    const v = this.active, d = v.def, T = this.terrain;
    const target = input.throttle > 0 ? (input.boost ? d.boost : d.max) : input.throttle < 0 ? -d.back : 0;
    v.speed += (target - v.speed) * (1 - Math.exp(-(input.throttle ? 1.6 : 2.5) * dt));
    const steerFactor = Math.min(1, Math.abs(v.speed) / 2.5);   // im Stand lässt sich nicht lenken
    v.heading += input.steer * d.turn * steerFactor * dt * (v.speed >= 0 ? 1 : -1);
    const s = Math.sin(v.heading), c = Math.cos(v.heading);
    const nx = v.x + s * v.speed * dt, nz = v.z + c * v.speed * dt;
    const h0 = T.height(v.x, v.z), h1 = T.height(nx, nz);
    const step = Math.hypot(nx - v.x, nz - v.z) || 1e-6;
    const dir = v.speed >= 0 ? 1 : -1;
    const ok = h1 > SEA_LEVEL - 0.5 && (h1 - h0) / step < 0.9 && !this.worldCollides(nx + s * d.radius * dir, nz + c * d.radius * dir, -Infinity, d.radius * 0.6);
    if (ok) { v.x = nx; v.z = nz; } else v.speed *= 0.2;
    this._place(v);
    v.roll += (v.speed * dt);
    for (const w of v.wheels) w.rotation.x = v.roll / (w.position.y);
    const y = v.group.position.y;
    return { x: v.x, y: y + d.seat, z: v.z, heading: v.heading, speed: v.speed, cfg: d };
  }

  update(playerPos) {
    if (this.active) {
      this.prompt = `E – aussteigen · W/S Gas/zurück · A/D lenken · Shift schneller${this.active.kind === 'traktor' ? ' · fährt über reife Felder = automatisch ernten & säen' : ''}`;
    } else {
      const v = this.nearest(playerPos);
      this.prompt = v ? `E – ${v.def.icon} ${v.def.name} fahren` : '';
    }
  }

  serialize() { return this.list.map((v) => ({ kind: v.kind, x: v.x, z: v.z, heading: v.heading })); }
}
