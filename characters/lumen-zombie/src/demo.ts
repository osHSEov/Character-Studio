import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { loadZombie } from './load.ts'
import { inkPass } from './ink.ts'
import model from '../assets/zombie.glb?url'

const el = (s: string) => document.getElementById(s)!
const clicks = (id: string) => Array.from(el(id).querySelectorAll('button'))
function selected(id: string, i: number) {
  clicks(id).forEach((btn, j) => btn.setAttribute('aria-pressed', String(i === j)))
}
const capture = location.hash === '#studio'
const poses = [
  ['Idle', 'Покой'],
  ['Walk', 'Шаг'],
  ['Run', 'Бег'],
  ['Grab', 'Захват'],
  ['Hit', 'Урон'],
  ['Wave', 'Привет'],
]
async function main() {
  const gl = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 20.01)
  el('stage').appendChild(gl.domElement)
  const zombie = await loadZombie(model)
  scene.add(zombie.scene)
  scene.updateMatrixWorld(true)
  const ink = inkPass(gl, camera, scene, zombie.scene)
  const orbit = new OrbitControls(camera, gl.domElement)
  orbit.enablePan = false
  orbit.minPolarAngle = 0.23
  orbit.maxPolarAngle = Math.PI - 0.23
  orbit.minZoom = 0.65
  orbit.maxZoom = 3.5
  const timeline = el('timeline') as HTMLInputElement
  let mode = 0,
    spin = false,
    frozen = false,
    rate = 1,
    clip = 0
  let action = zombie.play('Idle', 0)
  function view(yaw: number, tilt = 0, zoom = 1) {
    camera.zoom = zoom
    camera.updateProjectionMatrix()
    orbit.target.set(0, 0.9, 0)
    camera.position.set(
      6 * Math.sin(yaw) * Math.cos(tilt),
      0.9 + 6 * Math.sin(tilt),
      6 * Math.cos(yaw) * Math.cos(tilt),
    )
    orbit.update()
  }
  function resize() {
    const w = innerWidth,
      h = innerHeight
    const small = w <= 850,
      short = h <= 520 && w >= 540
    const top = capture ? 0 : short ? 8 : small ? 118 : 12
    const bottom = capture ? 0 : short ? 98 : w <= 620 ? 156 : 174
    const box = capture ? h : Math.max(128, Math.min(h - top - bottom, w * (short ? 1 : small ? 1.13 : 0.77)))
    const unit = (capture ? 2.05 : 2.08) / box
    camera.left = (-w * unit) / 2
    camera.right = (w * unit) / 2
    camera.top = (box * 0.5 + top + (h - top - bottom - box) * 0.5) * unit
    camera.bottom = camera.top - h * unit
    camera.updateProjectionMatrix()
    gl.setPixelRatio(capture ? 1 : Math.min(Math.max(1.5, devicePixelRatio), 2, Math.sqrt(4e6 / (w * h))))
    gl.setSize(w, h)
  }
  function pause(paused: boolean) {
    frozen = paused
    el('playIcon').setAttribute('d', paused ? 'M7 5L18 12L7 19Z' : 'M7 5V19M17 5V19')
    el('play').setAttribute('aria-label', paused ? 'Запуск' : 'Пауза')
  }
  function auto(turn: boolean) {
    spin = turn
    el('spin').setAttribute('aria-pressed', String(turn))
    if (turn) selected('views', -1)
  }
  orbit.addEventListener('start', () => {
    auto(false)
    selected('views', -1)
  })
  el('spin').onclick = () => auto(!spin)
  el('play').onclick = () => pause(!frozen)
  el('speed').onclick = () => {
    rate = rate === 1 ? 0.5 : rate === 0.5 ? 0.25 : rate === 0.25 ? 1.5 : 1
    el('speed').textContent = String(rate).replace('.', ',') + '×'
  }
  clicks('looks').forEach(
    (b, i) =>
      (b.onclick = () => {
        mode = i
        selected('looks', i)
      }),
  )
  clicks('views').forEach(
    (b, i) =>
      (b.onclick = () => {
        auto(false)
        selected('views', i)
        view([0, 0.56, Math.PI / 2, Math.PI][i], i === 1 ? 0.045 : 0)
      }),
  )
  for (const [i, [name, title]] of poses.entries()) {
    const btn = document.createElement('button')
    btn.innerHTML = '<span class="mono">0' + (i + 1) + '</span>' + title
    btn.title = name
    btn.onclick = () => {
      action = zombie.play(name, clip === i ? 0 : 0.16)
      clip = i
      pause(false)
      selected('clips', i)
    }
    el('clips').appendChild(btn)
  }
  selected('clips', 0)
  timeline.oninput = () => {
    pause(true)
    zombie.mixer.stopAllAction()
    action = zombie.play(poses[clip][0], 0)
    action.time = timeline.valueAsNumber * 0.001 * (action.getClip().duration - 0.000001)
    zombie.update(0)
  }
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return
    if (e.code === 'Space') {
      e.preventDefault()
      pause(!frozen)
    }
    if (/^[1-6]$/.test(e.key)) clicks('clips')[Number(e.key) - 1].click()
  })
  el('photo').onclick = () => {
    ink.draw(mode, true)
    const a = document.createElement('a')
    a.download = 'Lumen-' + poses[clip][0] + '.png'
    a.href = gl.domElement.toDataURL()
    a.click()
    ink.draw(mode)
  }
  resize()
  addEventListener('resize', resize)
  view(0.51, 0.045)
  action.time = 1.14
  zombie.update(0)
  el('loader').hidden = true
  if (capture) {
    document.body.classList.add('clean')
    function studio(name: string, t: number, yaw: number, tilt = 0, zoom = 1, alpha = false) {
      zombie.mixer.stopAllAction()
      if (name) {
        const a = zombie.play(name, 0)
        a.time = (t % 1) * a.getClip().duration
      }
      zombie.update(0)
      view(yaw, tilt, zoom)
      ink.draw(0, alpha)
    }
    // Deterministic timeline for the optional video export, exactly one call per frame.
    function reel(i: number) {
      const timeline: [number, string][] = [
        [0, 'Idle'],
        [135, 'Walk'],
        [215, 'Run'],
        [287, 'Grab'],
        [321, 'Hit'],
        [344, 'Wave'],
        [410, 'Idle'],
      ]
      if (!i) zombie.mixer.stopAllAction()
      for (const [frame, name] of timeline)
        if (frame === i) {
          const a = zombie.play(name, i === 0 ? 0 : 0.14)
          if (i === 0) a.time = 1.27
          if (frame === 410) a.time = 1.27 - 40 / 30
        }
      zombie.update(i ? 1 / 30 : 0)
      const ease = (a: number, b: number) => {
        const x = Math.min(1, Math.max(0, (i - a) / (b - a)))
        return x * x * (3 - 2 * x)
      }
      const yaw =
        0.45 +
        Math.PI * 2 * ease(3, 154) +
        0.71 * ease(151, 207) -
        1.56 * ease(226, 315) +
        0.85 * ease(361, 448)
      view(yaw, 0.05 + 0.08 * Math.sin((i * Math.PI) / 225), 1)
      ink.draw(0)
    }
    Object.assign(window, { studio, reel })
    studio('Idle', 0.38, 0.49)
    return
  }
  let prev = performance.now()
  gl.setAnimationLoop((now) => {
    const dt = Math.max(0, Math.min(0.075, (now - prev) / 1000))
    prev = now
    if (!frozen) zombie.update(dt * rate)
    if (spin) {
      camera.position
        .sub(orbit.target)
        .applyAxisAngle(new T.Vector3(0, 1, 0), dt * 0.68)
        .add(orbit.target)
      orbit.update()
    }
    ink.draw(mode)
    const length = action.getClip().duration
    timeline.value = String(Math.round((action.time / length) * 1000))
    el('stamp').textContent = action.time.toFixed(2) + ' / ' + length.toFixed(2)
  })
}
main().catch((error) => {
  console.error(error)
  el('loader').textContent = 'Не удалось открыть модель. Проверьте поддержку WebGL 2 в браузере.'
})
