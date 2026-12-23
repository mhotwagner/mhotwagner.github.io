// Dino Steps: the toy room. Blocks are real physics objects, and the dino climbs whatever you build.
// Everything is measured in blocks (1 unit = 1 block), so the same room can be a tabletop toy
// or taller than a child: only the scale of the group changes.
import * as THREE from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import RAPIER from '@dimforge/rapier3d-compat'

const PAINT = [0xff6a3d, 0x2f9df4, 0xffc928, 0x35b36b, 0xf05aa0]
const LEVELS = [1, 2, 3, 4], BLOCKS = 13, EDGE = 5, STEP = 1 / 60
const C = {dino: 0xff7f50, belly: 0xffe0b0, spike: 0x7a3df0, star: 0xffd93b}
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({color, roughness: 0.7, ...o})
const key = (x, z) => x + ',' + z

function dino() {
  const g = new THREE.Group(), o = {flatShading: false, roughness: 0.6}
  const ball = (r, color, x, y, z, sx = 1, sy = 1, sz = 1) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), mat(color, o))
    m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; g.add(m); return m
  }
  ball(0.062, C.dino, 0, 0.075, 0, 1, 1.05, 1.1)
  ball(0.048, C.belly, 0, 0.07, 0.027, 0.9, 1, 1)
  ball(0.054, C.dino, 0, 0.158, 0.028)
  ball(0.036, C.dino, 0, 0.145, 0.07, 1.05, 0.75, 1)
  for (const s of [-1, 1]) {
    ball(0.016, 0xffffff, s * 0.03, 0.18, 0.066); ball(0.009, 0x22162e, s * 0.032, 0.181, 0.079)
    ball(0.005, 0x9c3a1f, s * 0.011, 0.155, 0.103); ball(0.024, C.dino, s * 0.035, 0.017, 0.012, 1, 0.75, 1.35)
    ball(0.014, C.dino, s * 0.062, 0.095, 0.032, 0.8, 0.8, 1.5)
  }
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.13, 12), mat(C.dino, o))
  tail.position.set(0, 0.055, -0.1); tail.rotation.x = -1.85; tail.castShadow = true; g.add(tail)
  for (const [y, z, r] of [[0.213, 0.012, 0.017], [0.172, -0.032, 0.019], [0.118, -0.068, 0.02], [0.075, -0.1, 0.015]]) {
    const s = new THREE.Mesh(new THREE.ConeGeometry(r, r * 2.2, 5), mat(C.spike)); s.position.set(0, y, z); s.rotation.x = -(0.2 + (0.21 - y) * 9); g.add(s)
  }
  const all = new THREE.Group(); g.scale.setScalar(4.2); all.add(g)
  return all
}

function star() {
  const s = new THREE.Shape()
  for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.026 : 0.056, a = i / 10 * Math.PI * 2 + Math.PI / 2; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r) }
  const g = new THREE.ExtrudeGeometry(s, {depth: 0.014, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2}); g.translate(0, 0, -0.007)
  const m = new THREE.Mesh(g, mat(C.star, {emissive: 0xff9d00, emissiveIntensity: 0.45, flatShading: false, roughness: 0.35})); m.castShadow = true
  m.scale.setScalar(7)
  return m
}

function rug() {
  const g = new THREE.Group()
  for (const [r, c, y] of [[5.9, 0xffffff, -0.06], [5.6, 0xf08a63, -0.045], [4.5, 0xfbe3c4, -0.03], [1.7, 0xf6b89a, -0.015]]) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(r, 72), mat(c, {roughness: 1})); m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; g.add(m)
  }
  return g
}

export async function createWorld({onLevel = () => {}, onStar = () => {}, sound = () => {}} = {}) {
  await RAPIER.init()
  const physics = new RAPIER.World({x: 0, y: -16, z: 0}); physics.timestep = STEP
  physics.createCollider(RAPIER.ColliderDesc.cuboid(60, 1, 60).setTranslation(0, -1, 0).setFriction(1))
  const root = new THREE.Group(), floor = rug(); root.add(floor)

  // ---- Blocks ----
  const shape = new RoundedBoxGeometry(0.98, 0.98, 0.98, 3, 0.08), blocks = [], meshes = []
  const drop = b => { const a = Math.random() * 6.283, r = 2.8 + Math.random(); b.body.setTranslation({x: Math.cos(a) * r, y: 3 + Math.random() * 3, z: Math.sin(a) * r}, true); b.body.setLinvel({x: 0, y: 0, z: 0}, true); b.body.setAngvel({x: 0, y: 0, z: 0}, true) }
  for (let i = 0; i < BLOCKS; i++) {
    const mesh = new THREE.Mesh(shape, mat(PAINT[i % PAINT.length])); mesh.castShadow = mesh.receiveShadow = true; mesh.userData.i = i
    const body = physics.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setLinearDamping(0.2).setAngularDamping(0.9))
    const collider = physics.createCollider(RAPIER.ColliderDesc.roundCuboid(0.44, 0.44, 0.44, 0.05).setFriction(0.9).setRestitution(0.05).setDensity(1), body)
    const b = {mesh, body, collider}, a = i / BLOCKS * 6.283, r = 2.9 + (i % 2) * 1.2
    body.setTranslation({x: Math.cos(a) * r, y: 0.5 + (i % 3) * 0.6, z: Math.sin(a) * r}, true)
    blocks.push(b); meshes.push(mesh); root.add(mesh)
  }

  // The phone or iPad itself, as a solid thing you can bump into blocks. Only used in AR.
  const bumper = physics.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, 50, 0))
  const bumperShape = physics.createCollider(RAPIER.ColliderDesc.ball(1), bumper)

  const hero = dino(), goal = star(); root.add(hero, goal)
  const ghost = new THREE.Mesh(new RoundedBoxGeometry(1, 0.06, 1, 2, 0.03), new THREE.MeshBasicMaterial({color: 0xffffff, transparent: true, opacity: 0.75})); ghost.visible = false; root.add(ghost)

  // ---- Confetti ----
  const N = 200, bits = [], pool = new THREE.InstancedMesh(new THREE.BoxGeometry(0.13, 0.13, 0.13), new THREE.MeshBasicMaterial(), N)
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler(), paint = new THREE.Color()
  for (let i = 0; i < N; i++) { bits.push({life: 0, p: new THREE.Vector3(), v: new THREE.Vector3()}); pool.setMatrixAt(i, M.makeScale(0, 0, 0)); pool.setColorAt(i, paint.set(0xffffff)) }
  pool.frustumCulled = false; root.add(pool)
  let next = 0
  const burst = (p, n, up, out) => {
    for (let i = 0; i < n; i++) {
      const b = bits[next], a = Math.random() * 6.283, o = Math.random() * out
      b.p.copy(p); b.v.set(Math.cos(a) * o, up * (0.5 + Math.random() * 0.6), Math.sin(a) * o); b.life = 1 + Math.random() * 1.2
      pool.setColorAt(next, paint.set(PAINT[i % PAINT.length])); next = (next + 1) % N
    }
    pool.instanceColor.needsUpdate = true
  }

  // ---- Holding a block. It hovers over the square you point at and lands exactly there. ----
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(), inv = new THREE.Matrix4(), v = new THREE.Vector3(), nrm = new THREE.Vector3(), flat = {x: 0, y: 0, z: 0, w: 1}
  let held = null
  const aim = (point, camera) => { root.updateMatrixWorld(true); ray.setFromCamera(point, camera) }
  const restingHeight = (x, z) => {
    const hit = physics.castShape({x, y: 14, z}, flat, {x: 0, y: -1, z: 0}, new RAPIER.Cuboid(0.46, 0.49, 0.46), 0, 14, true, undefined, undefined, held.collider, bumper)
    return hit ? 14 - hit.time_of_impact : 0.5
  }
  const pointAt = (point, camera) => {
    aim(point, camera)
    const hit = ray.intersectObjects(meshes.filter(m => m !== held.mesh))[0]
    if (hit) { v.copy(hit.point); root.worldToLocal(v); nrm.copy(hit.face.normal).applyQuaternion(hit.object.quaternion); v.addScaledVector(nrm, Math.abs(nrm.y) > 0.7 ? 0 : 0.35) } else {
      plane.setFromNormalAndCoplanarPoint(nrm.set(0, 1, 0), root.getWorldPosition(v)); if (!ray.ray.intersectPlane(plane, v)) return; root.worldToLocal(v)
    }
    const c = n => Math.max(-EDGE, Math.min(EDGE, Math.round(n)))
    held.x = c(v.x); held.z = c(v.z); held.y = restingHeight(held.x, held.z)
  }

  // ---- The dino reads the blocks as a height map and looks for a way up ----
  const heights = () => {
    const h = new Map()
    for (const b of blocks) {
      if (b === held) continue
      const p = b.body.translation(), l = b.body.linvel(); if (Math.abs(l.x) + Math.abs(l.y) + Math.abs(l.z) > 0.6) continue
      const k = key(Math.round(p.x), Math.round(p.z)), top = p.y + 0.49; if (top > (h.get(k) || 0)) h.set(k, top)
    }
    return h
  }
  const at = {x: 0, z: 3}; let level = 0, path = [], hop = 0, think = 0, won = 0, time = 0, bored = 0
  const from = new THREE.Vector3(), to = new THREE.Vector3(0, 0, 3); hero.position.copy(to)
  const plan = h => {
    const seen = new Map([[key(at.x, at.z), null]]), queue = [{...at}], need = LEVELS[level] - 0.25
    let best = {...at}, score = -1e9
    while (queue.length) {
      const c = queue.shift(), y = h.get(key(c.x, c.z)) || 0, far = Math.hypot(c.x, c.z)
      const s = far < 0.1 && y > need ? 1e6 : (far < 0.1 ? -3 : -Math.abs(far - 1.6)) + y * 0.9
      if (s > score) { score = s; best = c }
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n = {x: c.x + dx, z: c.z + dz}, k = key(n.x, n.z); if (seen.has(k) || Math.abs(n.x) > EDGE || Math.abs(n.z) > EDGE) continue
        const up = (h.get(k) || 0) - y; if (up > 1.25 || up < -4.5) continue
        seen.set(k, c); queue.push(n)
      }
    }
    const out = []; for (let c = best; c && !(c.x === at.x && c.z === at.z); c = seen.get(key(c.x, c.z))) out.unshift(c)
    return out
  }
  const placeStar = () => { goal.visible = true; goal.position.set(0, LEVELS[level] + 1.15, 0); onLevel(level, LEVELS[level]) }

  let clock = 0
  placeStar()
  return {
    root, levels: LEVELS.length,
    get holding() { return !!held }, get level() { return level },
    setAR(on) { floor.visible = !on; if (!on) bumper.setTranslation({x: 0, y: 50, z: 0}, false) },
    // Where the device is in the room, in block units, and how big it is.
    setBumper(world, radius) {
      v.copy(world); root.worldToLocal(v); bumper.setNextKinematicTranslation({x: v.x, y: Math.max(v.y, 0), z: v.z})
      bumperShape.setRadius(Math.min(2.5, radius / root.scale.x)); bumperShape.setSensor(!!held)
    },
    grab(point, camera) {
      aim(point, camera); const hit = ray.intersectObjects([...meshes, hero], true)[0]; if (!hit) return null
      if (hit.object.userData.i === undefined) { if (!hop) { from.copy(hero.position); to.copy(hero.position); hop = 0.001 } sound('roar'); return 'dino' }
      held = blocks[hit.object.userData.i]; held.body.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased, true); held.collider.setSensor(true)
      pointAt(point, camera); sound('grab'); return 'block'
    },
    drag(point, camera) { if (held) pointAt(point, camera) },
    // Let go gently to place it on its square, or flick to throw it away from you.
    release(camera, flick = 0) {
      if (!held) return
      const b = held; b.collider.setSensor(false); b.body.setBodyType(RAPIER.RigidBodyType.Dynamic, true)
      if (flick) {
        camera.getWorldDirection(v); v.transformDirection(inv.copy(root.matrixWorld).invert()); v.y = 0; v.normalize()
        b.body.setLinvel({x: v.x * 11 * flick, y: 5 * flick, z: v.z * 11 * flick}, true); b.body.setAngvel({x: v.z * 7, y: 2, z: -v.x * 7}, true); sound('throw')
      } else {
        b.body.setTranslation({x: b.x, y: b.y + 0.02, z: b.z}, true); b.body.setRotation(flat, true); b.body.setLinvel({x: 0, y: -1, z: 0}, true); b.body.setAngvel({x: 0, y: 0, z: 0}, true); sound('place')
      }
      held = null; ghost.visible = false; think = 0.35
    },
    update(dt) {
      dt = Math.min(dt, 0.05); time += dt; clock += dt
      while (clock >= STEP) {
        clock -= STEP
        if (held) { const p = held.body.translation(), k = 0.3; held.body.setNextKinematicTranslation({x: p.x + (held.x - p.x) * k, y: p.y + (held.y + 0.7 - p.y) * k, z: p.z + (held.z - p.z) * k}); const r = held.body.rotation(); held.body.setNextKinematicRotation(Q.set(r.x, r.y, r.z, r.w).slerp(new THREE.Quaternion(), 0.25)) }
        physics.step()
      }
      for (const b of blocks) {
        const p = b.body.translation(); b.mesh.position.copy(p); b.mesh.quaternion.copy(b.body.rotation())
        if (b !== held && (Math.hypot(p.x, p.z) > 6.4 || p.y < -2) && b.body.isSleeping()) drop(b)
      }
      ghost.visible = !!held; if (held) ghost.position.set(held.x, held.y - 0.46, held.z)

      // Dino
      think -= dt
      if (!hop && !won && think <= 0) {
        const h = heights(); think = 0.3
        path = plan(h)
        const n = path[0]
        if (n) { from.copy(hero.position); to.set(n.x, h.get(key(n.x, n.z)) || 0, n.z); at.x = n.x; at.z = n.z; hop = 0.001; think = 0; hero.userData.turn = Math.atan2(to.x - from.x, to.z - from.z); bored = 0 } else {
          hero.position.y = h.get(key(at.x, at.z)) || 0; bored += 0.3
          if (bored > 3) { bored = 0; from.copy(hero.position); to.copy(hero.position); hop = 0.001 }
          if (at.x || at.z) hero.userData.turn = Math.atan2(-at.x, -at.z)
        }
      }
      if (hop) {
        hop = Math.min(1, hop + dt * 3.4); const q = Math.sin(hop * Math.PI)
        hero.position.lerpVectors(from, to, hop); hero.position.y = from.y + (to.y - from.y) * Math.min(1, hop * 1.6) + q * 0.55
        hero.scale.set(1 - q * 0.08, 1 + q * 0.14, 1 - q * 0.08)
        if (hop === 1) { hop = 0; hero.position.copy(to); sound('hop') }
      } else { const b = Math.sin(time * 3) * 0.03; hero.scale.set(1 - b, 1 + b, 1 - b) }
      const turn = (hero.userData.turn ?? Math.PI) - hero.rotation.y; hero.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 10)
      goal.rotation.y = time * 1.6
      if (!won && !hop && at.x === 0 && at.z === 0 && hero.position.y > LEVELS[level] - 0.25) {
        won = time + 2.6; goal.visible = false; burst(goal.position, level === LEVELS.length - 1 ? 190 : 60, 7, 4); sound(level === LEVELS.length - 1 ? 'party' : 'star'); onStar(level + 1)
      }
      if (won && time > won) { won = 0; level = (level + 1) % LEVELS.length; placeStar() }

      bits.forEach((b, i) => {
        if (b.life <= 0) return
        b.life -= dt; b.v.y -= dt * 11; b.p.addScaledVector(b.v, dt); if (b.p.y < 0.05) { b.p.y = 0.05; b.v.set(b.v.x * 0.4, Math.abs(b.v.y) * 0.4, b.v.z * 0.4) }
        pool.setMatrixAt(i, M.compose(b.p, Q.setFromEuler(E.set(b.life * 5, b.life * 7, 0)), S.setScalar(Math.max(0, Math.min(1, b.life * 2)))))
      })
      pool.instanceMatrix.needsUpdate = true
    }
  }
}

// Sun and sky light, one set per scene.
export function addLights(scene, reach) {
  scene.add(new THREE.HemisphereLight(0xe6f6ff, 0xd9a38a, 1.7))
  const sun = new THREE.DirectionalLight(0xfff0d0, 2.6)
  sun.position.set(1.4, 2.6, 1.5).multiplyScalar(reach); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.normalBias = 0.02
  Object.assign(sun.shadow.camera, {left: -1.5 * reach, right: 1.5 * reach, top: 1.5 * reach, bottom: -1.5 * reach, near: 0.1, far: 8 * reach})
  scene.add(sun, sun.target)
  return sun
}
