import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {readFileSync} from 'node:fs'
import * as T from 'three'
const {scene:g,animations}=await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync('assets/zombie.glb')).buffer,'')
const m=new T.AnimationMixer(g)
for(const clip of animations){
 m.stopAllAction()
 let a=m.clipAction(clip).play(),floor=[],tmp=new T.Vector3(),min=999
 let list=[]
 g.traverse(o=>{if(o.isSkinnedMesh&&o.name.includes('Boots'))list.push(o)})
 for(let i=0;i<=100;i++){
   a.time=clip.duration*i/100;m.update(0);g.updateMatrixWorld(true)
   const soles=list.map(o=>{let y=100;for(let j=0;j<o.geometry.attributes.position.count;j++){o.getVertexPosition(j,tmp);tmp.applyMatrix4(o.matrixWorld);y=Math.min(y,tmp.y)}return y})
   min=Math.min(min,...soles)
   floor.push(Math.min(...soles))
 }
 console.log(clip.name,clip.duration,clip.tracks.length,'floor mm', Math.round(min*1000),Math.round(Math.max(...floor)*1000))
}
