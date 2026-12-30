import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {readFileSync} from 'node:fs'
import * as T from 'three'
const g=(await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync('assets/zombie.glb')).buffer,'')).scene
g.updateMatrixWorld(true)
const r=new T.Raycaster
for(const [x,h] of [[91,239],[58,494],[40,344],[0,341],[40,180],[0,184],[110,264]]){
r.set(new T.Vector3(x*1.8/495,(560-h)*1.8/495,3),new T.Vector3(0,0,-1))
console.log(x,h,r.intersectObject(g,true).slice(0,6).map(o=>[o.object.name,Math.round(o.point.z*495/1.8),o.face.normal.z.toFixed(2)]))
}
