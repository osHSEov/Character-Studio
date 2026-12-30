import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Drake, type DrakeHooks } from './drake.ts'
import { Companion } from './companion.ts'

export async function loadIskorka(scene: T.Scene, hooks: Partial<DrakeHooks> = {}) {
  const loader = new GLTFLoader()
  const [body, bags] = await Promise.all([
    loader.loadAsync(new URL('../assets/drake.glb', import.meta.url).href),
    loader.loadAsync(new URL('../assets/harness.glb', import.meta.url).href),
  ])
  const game = new Companion()
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.57, side: T.DoubleSide })
  const toy = new T.Mesh(
    new T.CylinderGeometry(0.16, 0.16, 0.035, 24),
    new T.MeshStandardMaterial({ color: 0xffa33a }),
  )
  const noop = () => {}
  const drake = new Drake(body.scene, mat, toy, { step: noop, sneeze: noop, splash: noop, ...hooks })
  const back = body.scene.getObjectByName('chest')!
  const harness = bags.scene
  scene.add(drake.root, toy, harness)
  game.event = (action) => {
    if (action === 'nibble') drake.nibble()
    if (action === 'send') drake.send()
    if (action === 'dive') drake.dive()
    if (action === 'chirp' || action === 'miss') drake.chirp()
  }
  function update(
    dt: number,
    idle = false,
    ground = (x: number, z: number) => 0,
    reduced = false,
    bell: T.Vector3 | null = null,
  ) {
    dt = Math.min(0.1, Math.max(0, dt))
    game.update(dt, idle)
    pose(dt, ground, reduced, bell)
  }
  function pose(dt: number, ground = (x: number, z: number) => 0, reduced = false, bell: T.Vector3 | null = null) {
    drake.grown += (game.stage - drake.grown) * (1 - Math.exp(-dt * 1.2))
    drake.update(dt, game, ground, reduced, bell)
    harness.visible = game.level > 0
    if (harness.visible) {
      back.getWorldPosition(harness.position).y += 0.22 * drake.root.scale.x
      harness.quaternion.copy(drake.root.quaternion)
      harness.scale.copy(drake.root.scale)
    }
  }
  return { game, drake, update, pose, harness, toy }
}
