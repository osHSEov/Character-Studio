import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const buffer=readFileSync('assets/model.glb')
assert.equal(buffer.toString('ascii',0,4),'glTF')
assert.equal(buffer.readUInt32LE(4),2)
assert.equal(buffer.length,buffer.readUInt32LE(8))
const data=JSON.parse(buffer.toString('utf8',20,20+buffer.readUInt32LE(12)))
assert.ok(data.meshes.length)
for (const ref of [...(data.images||[]),...(data.buffers||[])])assert.ok(!ref.uri||ref.uri.startsWith('data:'),'Embed all resources in the GLB')
console.log('glTF 2.0', data.meshes.length,'meshes', (data.animations||[]).map(clip=>clip.name))
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
for(const file of ['model.glb','model-meshopt.glb']){
 const b=readFileSync('assets/'+file)
 const {scene,animations}=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'')
 const box=new T.Box3().setFromObject(scene,true)
 const dims=box.getSize(new T.Vector3())
 assert.ok(Math.abs(dims.x-.45)<.0003)
 console.log(file,'rest size (m)',dims.toArray())
 scene.traverse(o=>{
   if(!(o instanceof T.Mesh))return
   const g=o.geometry,a=g.attributes.position
   let bad=0
   for(let i=0;i<g.index.count;i+=3){
    const tri=new T.Triangle(...[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(a,g.index.getX(i+k))))
    if(tri.getArea()<1e-14)bad++
   }
   assert.equal(bad,0,o.name)
 })
 const mixer=new T.AnimationMixer(scene)
 for(const name of ['Belt','Grip_Primary','Grip_Secondary','Adjustment_Nut','Slide','Dial'])assert.ok(scene.getObjectByName(name))
 for(const clip of animations){
  const action=mixer.clipAction(clip)
  action.setLoop(T.LoopOnce,1)
  action.clampWhenFinished=true
  action.play()
  for(let frame=0;frame<=Math.round(clip.duration*30);frame++){
   action.time=frame/30
   mixer.update(0)
   const sign=clip.name==='Close'?-1:1
   const dx=-8+24*sign*Math.cos(frame*Math.PI/60)
   const x=scene.getObjectByName('Adjustable_Jaw').getWorldPosition(new T.Vector3()).x
   assert.ok(Math.abs(x-(-395+dx)*.45/637)<.0001,clip.name+' '+frame+' '+x)
   const q=scene.getObjectByName('Adjustment_Nut').getWorldQuaternion(new T.Quaternion())
   const expected=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI*dx/5)
   assert.ok(q.angleTo(expected)<.008)
  }
  action.stop()
 }
}
