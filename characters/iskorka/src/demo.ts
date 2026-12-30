import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { loadIskorka } from './load.ts'
const renderer = new T.WebGLRenderer({ antialias: true, alpha: true })
renderer.setPixelRatio(Math.min(2, devicePixelRatio))
document.body.append(renderer.domElement)
const scene = new T.Scene()
const camera = new T.PerspectiveCamera(34, 1, 0.03, 100)
const controls = new OrbitControls(camera, renderer.domElement)
controls.maxPolarAngle = Math.PI * 0.49
controls.minDistance = 2
controls.maxDistance = 15
controls.enablePan = false
function resize() {
  renderer.setSize(innerWidth, innerHeight)
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
}
onresize = resize
resize()
scene.add(new T.HemisphereLight(0xfff6ee, 0x9fb8ff, 1.45))
function light(color: number, power: number, x: number, y: number, z: number) {
  const sun = new T.DirectionalLight(color, power)
  sun.position.set(x, y, z)
  scene.add(sun)
}
light(0xffdfac, 2.1, 3, 5, 3)
light(0x90dfff, 3, -3, 3, -4)
const shade = new T.Mesh(
  new T.CircleGeometry(0.9, 64),
  new T.MeshBasicMaterial({ color: 0x071021, transparent: true, opacity: 0.38 }),
)
shade.rotation.x = -Math.PI / 2
scene.add(shade)
let audio: AudioContext | undefined
function tone(a: number, b: number, duration: number) {
  if (!audio) return
  const osc = audio.createOscillator(),
    gain = audio.createGain(),
    t = audio.currentTime
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(a, t).exponentialRampToValueAtTime(b, t + duration)
  gain.gain.setValueAtTime(0.06, t).exponentialRampToValueAtTime(0.0001, t + duration)
  osc.connect(gain).connect(audio.destination)
  osc.start()
  osc.stop(t + duration)
}
const spark = new T.OctahedronGeometry(0.033),
  gold = new T.MeshBasicMaterial({ color: 0xffac39 })
const sparks = Array.from({ length: 24 }, () => {
  const mesh = new T.Mesh(spark, gold)
  scene.add(mesh)
  mesh.visible = false
  return { mesh, v: new T.Vector3() }
})
function burst(p: T.Vector3, n: number) {
  sparks.slice(0, n).forEach(({ mesh, v }) => {
    mesh.position.copy(p)
    mesh.visible = true
    v.set(Math.random() * 3 - 1.5, Math.random() * 2 + 1, Math.random() * 3 - 1.5)
  })
}
const { game, drake, update, pose } = await loadIskorka(scene, {
  splash: burst,
  sneeze: (p) => {
    burst(p, 20)
    tone(880, 420, 0.16)
  },
})
const buttons = document.querySelectorAll('button')
const status = document.querySelector('#state')!
const coins = Array.from({ length: 18 }, () => {
  const m = new T.Mesh(new T.CylinderGeometry(0.09, 0.09, 0.035, 16), gold)
  scene.add(m)
  m.visible = false
  return m
})
let mode = -1,
  time = 0,
  bank = 0
function reset() {
  game.dragon = { x: 0, z: 0 }
  game.player = { x: 0, z: 3 }
  game.yaw = Math.PI
  game.coins = []
  game.level = 0
  game.mood = 'follow'
  game.target = -1
  game.drakeLoad = { count: 0, value: 0 }
  game.cooldown = 0
  bank = time = 0
  drake.place()
  camera.position.set(2.4, 2.2, 5.6)
  controls.target.set(0, 0.72, 0)
}
reset()
buttons.forEach(
  (button, i) =>
    (button.onclick = () => {
      audio ??= new AudioContext()
      void audio.resume()
      if (i === 1 || i === 2 || i === 3) {
        if (i === 1) {
          drake.send()
          tone(430, 960, 0.2)
        }
        if (i === 2) {
          drake.cheer()
          tone(620, 930, 0.18)
        }
        if (i === 3) drake.sneeze()
        return
      }
      mode = mode === i ? -1 : i
      reset()
      if (mode === 5) game.level = 3
      if (mode === 6) {
        game.level = 1
        game.drops = [{ x: -1.6, z: 0 }]
        game.coins = coins.map((m, k) => {
          m.position.set(1.7 + 0.48 * Math.sin(k * 2.4), 0.05, 0.48 * Math.cos(k * 2.4))
          return { x: m.position.x, z: m.position.z }
        })
        camera.position.set(0, 3.4, 7)
      }
      buttons.forEach((b, k) => b.setAttribute('aria-pressed', String(k === mode)))
    }),
)
game.deposit = (_, value) => {
  bank += value
  tone(620, 1180, 0.25)
}
let last = performance.now()
renderer.setAnimationLoop((now) => {
  const dt = Math.min(0.05, (now - last) / 1000)
  last = now
  time += dt
  // Pose showcase drives the animator directly. Collection uses the full companion.
  if (mode === 6) update(dt)
  else {
    if (mode === 0) {
      game.dragon.x = 2 * Math.sin(time * 2.5)
      game.dragon.z = 2 * Math.cos(time * 2.5) - 2
    }
    game.mood = mode === 4 ? 'nap' : 'follow'
    pose(dt)
  }
  coins.forEach((m, i) => (m.visible = !!game.coins[i] && !game.coins[i].taken))
  status.textContent =
    mode === 6
      ? 'На земле ' +
        game.remaining +
        ' · В сумках ' +
        game.drakeLoad.count +
        ' · Сдано ' +
        bank +
        (game.remaining === 1 ? ' · Последняя монета ваша' : '')
      : ''
  for (const { mesh, v } of sparks)
    if (mesh.visible) {
      mesh.position.addScaledVector(v, dt)
      v.y -= 6 * dt
      if (mesh.position.y < 0) mesh.visible = false
    }
  shade.position.set(game.dragon.x, 0, game.dragon.z)
  const target = new T.Vector3(
    mode === 0 ? game.dragon.x : 0,
    0.84 + Math.max(0, drake.root.getObjectByName('root')!.position.y) * 0.6,
    mode === 0 ? game.dragon.z : 0,
  )
  camera.position.add(target.clone().sub(controls.target))
  controls.target.copy(target)
  controls.update()
  renderer.render(scene, camera)
})
