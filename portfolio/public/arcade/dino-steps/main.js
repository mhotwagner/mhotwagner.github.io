import * as THREE from 'three'
import {createWorld, addLights} from './world.js'
import {startAR} from './ar.js'
import {sound, wake} from './sound.js'

const $ = id => document.getElementById(id), HELP = ['Put a block under the star for Dino.', 'Higher! Dino needs steps, one block at a time.', 'Even higher! Build a staircase.', 'The big one! Four steps up.']
const say = t => { $('msg').textContent = t }
const show = (...ids) => { for (const id of ['enter', 'place', 'giant', 'move', 'exit', 'credit']) $(id).hidden = !ids.includes(id) }

$('stars').innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 2l3 6.6 7 .8-5.2 4.8 1.4 7L12 17.7 5.8 21.2l1.4-7L2 9.4l7-.8z"/></svg>'.repeat(4)
let help = HELP[0], ar = null
const world = await createWorld({
  sound,
  onLevel: n => { help = HELP[n]; if (!n) setStars(0); if (!ar || ar.placed) say(help) },
  onStar: n => { setStars(n); say(n === 4 ? 'You did it! Dino is the king of the blocks!' : 'Dino got the star!') },
})
function setStars(n) { [...$('stars').children].forEach((s, i) => s.classList.toggle('on', i < n)); $('stars').setAttribute('aria-label', n + ' of 4 stars') }

// ---- Screen mode: works in any browser ----
const canvas = $('screen'), renderer = new THREE.WebGLRenderer({canvas, alpha: true, antialias: true})
renderer.shadowMap.enabled = true
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100), look = new THREE.Vector3(0, 1.2, 0)
addLights(scene, 6)
let yaw = 0.35, pitch = 0.55, zoom = 1, busy = false

function toScreen() { world.setAR(false); world.root.visible = true; world.root.position.set(0, 0, 0); world.root.rotation.set(0, 0, 0); world.root.scale.setScalar(1); scene.add(world.root) }
function resize() { renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix() }
function draw(dt) {
  carry(); world.update(dt)
  const d = 17 * zoom * Math.max(1, 1.02 / camera.aspect)
  camera.position.set(Math.sin(yaw) * Math.cos(pitch) * d, 1.2 + Math.sin(pitch) * d, Math.cos(yaw) * Math.cos(pitch) * d); camera.lookAt(look)
  renderer.render(scene, camera)
}
let last = 0
const loop = t => { draw((t - last) / 1000); last = t }
addEventListener('resize', resize); resize(); toScreen(); renderer.setAnimationLoop(loop)

// ---- Touch: hold a block to pick it up. In AR you can also just walk while holding it. ----
// In screen mode a drag on empty space spins the room and a pinch zooms.
const fingers = new Map(), trail = [], tip = new THREE.Vector2(); let pinch = 0, grabber = null
const view = () => ar ? ar.camera : camera
const point = e => tip.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2)
const letGo = flick => { world.release(view(), flick); grabber = null }
for (const c of [canvas, $('camera')]) {
  c.addEventListener('pointerdown', e => {
    wake(); fingers.set(e.pointerId, e); c.setPointerCapture?.(e.pointerId)
    if (grabber === null && (!ar || ar.placed) && world.grab(point(e), view()) === 'block') { grabber = e.pointerId; trail.length = 0 }
  })
  c.addEventListener('pointermove', e => {
    const was = fingers.get(e.pointerId); if (!was) return
    const dx = e.clientX - was.clientX, dy = e.clientY - was.clientY; fingers.set(e.pointerId, e)
    if (e.pointerId === grabber) { point(e); trail.push([e.timeStamp, e.clientX, e.clientY]); if (trail.length > 6) trail.shift(); return }
    if (ar || grabber !== null) return
    if (fingers.size === 1) { yaw -= dx * 0.008; pitch = Math.min(1.35, Math.max(0.08, pitch + dy * 0.006)) } else {
      const [a, b] = [...fingers.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pinch) zoom = Math.min(1.6, Math.max(0.45, zoom * pinch / d)); pinch = d
    }
  })
  c.addEventListener('pointerup', e => {
    fingers.delete(e.pointerId); pinch = 0
    if (e.pointerId !== grabber) return
    const a = trail[0], speed = a && e.timeStamp - trail.at(-1)[0] < 60 ? (a[2] - e.clientY) / Math.max(16, e.timeStamp - a[0]) : 0
    letGo(speed > 1.1 ? Math.min(1.5, speed / 1.6) : 0)
  })
  c.addEventListener('pointercancel', e => { fingers.delete(e.pointerId); pinch = 0; if (e.pointerId === grabber) letGo(0) })
}
// The held block follows the finger and the camera, so walking with it works too.
const carry = () => { if (grabber !== null) world.drag(tip, view()) }
canvas.addEventListener('wheel', e => { e.preventDefault(); zoom = Math.min(1.6, Math.max(0.45, zoom * Math.exp(e.deltaY * 0.001))) }, {passive: false})

// ---- AR mode ----
const WHY = {motion: 'AR needs motion access. Reload the page and tap Allow.', camera: 'AR needs the camera. Open this page in Safari and tap Allow.', engine: 'The AR part did not download. Check the internet and try again.'}
function leave(message) {
  letGo(0); fingers.clear()
  try { ar?.stop() } catch (e) { console.error(e) }
  ar = null; busy = false; document.body.classList.remove('ar'); $('camera').hidden = true; canvas.hidden = false
  show('enter'); say(message || help); toScreen(); resize(); last = performance.now(); renderer.setAnimationLoop(loop)
}
function fail(e) { console.error(e); leave(WHY[e?.message] || (e?.name === 'NotAllowedError' ? WHY.camera : 'AR did not start on this device. The game still works right here.')) }
$('enter').onclick = async () => {
  if (busy) return
  wake()
  if (!matchMedia('(any-pointer:coarse)').matches) return say('AR needs an iPhone or iPad. Open this page there.')
  busy = true; say('Waking up the AR camera')
  try {
    ar = await startAR({
      canvas: $('camera'), world, onError: fail, onFrame: carry,
      onState: s => {
        if (s === 'loading') { canvas.hidden = true; $('camera').hidden = false; renderer.setAnimationLoop(null); say('Getting the AR ready. The first time takes a few seconds.') }
        if (s === 'placing') { say('Point at the floor and move around slowly.'); show('place', 'exit', 'credit') }
      },
    })
    document.body.classList.add('ar')
  } catch (e) { fail(e) }
}
$('place').onclick = () => { if (ar?.place()) { say(help); show('giant', 'move', 'exit', 'credit'); $('giant').textContent = 'Make it giant' } else say('Tip the camera down until you see the white ring.') }
$('giant').onclick = () => { const g = ar.toggleGiant(); $('giant').textContent = g ? 'Make it tiny' : 'Make it giant'; say(g ? 'Walk around it. Bump the tower with your iPad!' : help) }
$('move').onclick = () => { ar.move(); say('Point at the floor and pick a new spot.'); show('place', 'exit', 'credit') }
$('exit').onclick = () => leave()

show('enter'); say(help)
