// AR mode for iPhone and iPad Safari, using the free 8th Wall engine for floor tracking.
// It is loaded, unmodified, only when someone asks for AR (about 6.5 MB).
import * as THREE from 'three'
import {addLights} from './world.js'

const ENGINE = 'https://cdn.jsdelivr.net/npm/@8thwall/engine-binary@1.0.0/dist/xr.js'
const TABLETOP = 0.12, GIANT = 0.36   // size of one block in metres
let loading

function loadEngine() {
  return loading ??= new Promise((resolve, reject) => {
    if (window.XR8) return resolve(window.XR8)
    const s = document.createElement('script')
    s.src = ENGINE; s.async = true; s.crossOrigin = 'anonymous'; s.dataset.preloadChunks = 'slam'
    window.addEventListener('xrloaded', () => resolve(window.XR8), {once: true})
    s.onerror = () => { loading = null; reject(new Error('engine')) }
    document.head.append(s)
  })
}

export async function startAR({canvas, world, onState, onError, onFrame}) {
  // iOS only shows the motion prompt straight after a tap, so this has to come first.
  if (typeof DeviceMotionEvent !== 'undefined' && DeviceMotionEvent.requestPermission) {
    if (await DeviceMotionEvent.requestPermission() !== 'granted') throw new Error('motion')
  }
  onState('loading')
  const XR8 = await loadEngine()
  window.THREE = {...THREE}   // the engine's three.js bridge looks for a global
  await XR8.loadChunk('slam')

  const centre = new THREE.Vector2(0, 0), ray = new THREE.Raycaster(), floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), spot = new THREE.Vector3()
  let placed = false, size = TABLETOP, last = 0, scene, camera, ring, sun

  // The engine draws at the canvas's own pixel size, so keep that matched to the window.
  const fit = () => { const k = Math.min(devicePixelRatio, 2); canvas.width = innerWidth * k; canvas.height = innerHeight * k }

  XR8.XrController.configure({disableWorldTracking: false, scale: 'responsive'})
  XR8.addCameraPipelineModules([
    XR8.GlTextureRenderer.pipelineModule(), XR8.Threejs.pipelineModule(), XR8.XrController.pipelineModule(),
    {
      name: 'dino-steps',
      onStart: () => {
        const xr = XR8.Threejs.xrScene(); scene = xr.scene; camera = xr.camera
        xr.renderer.shadowMap.enabled = true
        sun = addLights(scene, 2.4)
        const shade = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({opacity: 0.28}))
        shade.rotation.x = -Math.PI / 2; shade.receiveShadow = true; scene.add(shade)
        ring = new THREE.Mesh(new THREE.RingGeometry(0.88, 1, 48), new THREE.MeshBasicMaterial({color: 0xffffff})); ring.rotation.x = -Math.PI / 2; scene.add(ring)
        world.setAR(true); world.root.visible = false; scene.add(world.root)
        // Start at about the height a seven year old holds an iPad, looking at the floor.
        camera.position.set(0, 1.1, 0)
        XR8.XrController.updateCameraProjectionMatrix({origin: camera.position, facing: camera.quaternion})
        onState('placing')
      },
      onUpdate: () => {
        const now = performance.now(), dt = last ? (now - last) / 1000 : 0; last = now
        if (!placed) {
          ray.setFromCamera(centre, camera)
          const found = ray.ray.intersectPlane(floor, spot) && spot.distanceTo(camera.position) < 6
          ring.visible = !!found
          if (found) { ring.position.set(spot.x, 0.005, spot.z); ring.scale.setScalar(size * 6) }
        }
        const s = world.root.scale.x; world.root.scale.setScalar(s + (size - s) * Math.min(1, dt * 4))
        // The device is solid: walk it into a tower and the tower falls over.
        if (placed) world.setBumper(camera.position, 0.11)
        if (placed) { onFrame(); world.update(dt) }
      },
      onException: e => onError(e),
      onCameraStatusChange: ({status}) => { if (status === 'failed') onError(new Error('camera')) },
    },
  ])
  fit(); addEventListener('resize', fit)
  XR8.run({canvas})

  return {
    place() {
      if (!ring?.visible) return false
      world.root.position.set(spot.x, 0, spot.z); world.root.rotation.y = Math.atan2(camera.position.x - spot.x, camera.position.z - spot.z)
      sun.position.set(spot.x + 3.4, 6.2, spot.z + 3.6); sun.target.position.copy(world.root.position)
      world.root.scale.setScalar(0.01); world.root.visible = true; ring.visible = false; placed = true
      return true
    },
    move() { placed = false; size = TABLETOP; world.root.visible = false },
    toggleGiant() { size = size === TABLETOP ? GIANT : TABLETOP; return size === GIANT },
    get camera() { return camera }, get placed() { return placed },
    stop() { removeEventListener('resize', fit); XR8.stop(); XR8.clearCameraPipelineModules(); scene?.remove(world.root) },
  }
}
