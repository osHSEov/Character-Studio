import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'

await MeshoptDecoder.ready
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
for (const name of ['zombie.glb', 'zombie-meshopt.glb']) {
  const bytes = Uint8Array.from(readFileSync('assets/' + name))
  const { scene, animations } = await loader.parseAsync(bytes.buffer, '')
  const bones = scene.getObjectsByProperty('isBone', true)
  assert.equal(bones.length, 17)
  assert.deepEqual(animations.map((a) => a.name).sort(), ['Grab', 'Hit', 'Idle', 'Run', 'Walk', 'Wave'])
  scene.updateMatrixWorld(true)
  let tris = 0
  const meshes = scene.getObjectsByProperty('isSkinnedMesh', true)
  for (const mesh of meshes) {
    const g = mesh.geometry
    assert.ok(g.attributes.color && g.attributes.normal && g.attributes.skinWeight)
    for (let i = 0; i < g.attributes.position.count; i++) {
      const v = new T.Vector4().fromBufferAttribute(g.attributes.skinWeight, i)
      assert.ok(Math.abs(v.x + v.y + v.z + v.w - 1) < 0.01)
    }
    tris += g.index.count / 3
  }
  const soles = meshes.filter((o) => o.name.includes('Boots'))
  assert.equal(soles.length, 2)
  const mixer = new T.AnimationMixer(scene)
  const pt = new T.Vector3()
  for (const clip of animations) {
    for (const tr of clip.tracks) {
      assert.ok(tr.validate() && Math.abs(tr.times[0]) < 1e-4, tr.name)
      const n = tr.getValueSize()
      for (let j = 0; j < n; j++)
        assert.ok(Math.abs(tr.values[j] - tr.values[tr.values.length - n + j]) < 0.001, clip.name + ' loop')
    }
    const action = mixer.clipAction(clip).play()
    for (let i = 0; i < 90; i++) {
      action.time = (clip.duration * i) / 90
      mixer.update(0)
      scene.updateMatrixWorld(true)
      let floor = Infinity
      for (const foot of soles) {
        for (let v = 0; v < foot.geometry.attributes.position.count; v++) {
          foot.getVertexPosition(v, pt).applyMatrix4(foot.matrixWorld)
          floor = Math.min(floor, pt.y)
        }
      }
      assert.ok(Math.abs(floor) < 0.006, clip.name + ' foot height ' + floor)
    }
    mixer.stopAllAction()
  }
  console.log(
    name,
    bytes.length,
    'bytes,',
    tris,
    'triangles,',
    bones.length,
    'bones,',
    animations.length,
    'clips OK',
  )
}
