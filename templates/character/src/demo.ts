import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
const scene = new T.Scene()
const camera = new T.PerspectiveCamera(32,1,.01,1000)
const renderer = new T.WebGLRenderer({alpha:true,antialias:true})
document.body.prepend(renderer.domElement)
const controls = new OrbitControls(camera,renderer.domElement)
const key = new T.DirectionalLight(0xffedd3,2.3)
key.position.set(4,6,4)
const rim = new T.DirectionalLight(0xb1eaff,2.5)
rim.position.set(-3,4,-4)
scene.add(key,rim,new T.HemisphereLight(0xfff9ee,0xb1aabb,1.6))
const model = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(
 new URL('../assets/model.glb',import.meta.url).href)
scene.add(model.scene)
const box = new T.Box3().setFromObject(model.scene,true)
const size = box.getSize(new T.Vector3())
const center = box.getCenter(new T.Vector3())
const radius = Math.max(size.y,Math.hypot(size.x,size.z))
camera.near=radius/1000
camera.far=radius*100
function view(angle:number){
 const distance = radius*2.37/Math.min(1,camera.aspect)
 controls.target.copy(center)
 camera.position.set(Math.sin(angle)*distance,.043*radius,Math.cos(angle)*distance).add(center)
 controls.update()
}
function resize(){
 renderer.setSize(innerWidth,innerHeight)
 renderer.setPixelRatio(Math.min(devicePixelRatio,2))
 camera.aspect=innerWidth/innerHeight
 camera.updateProjectionMatrix()
 view(.56)
}
resize()
addEventListener('resize',resize)
document.querySelectorAll<HTMLButtonElement>('[data-angle]').forEach(button=>{
 button.onclick=()=>view(Number(button.dataset.angle)*Math.PI/180)
})
const mixer = new T.AnimationMixer(model.scene)
const select=document.querySelector('select')!
const play=document.querySelector<HTMLButtonElement>('#play')!
if(model.animations.length){
 select.hidden=play.hidden=false
 model.animations.forEach((a,i)=>select.add(new Option(a.name||String(i+1),String(i))))
 function change(){
   mixer.stopAllAction()
   mixer.clipAction(model.animations[select.selectedIndex]).reset().play()
   mixer.update(0)
 }
 select.onchange=change
 change()
 play.onclick=()=>{
   mixer.timeScale=1-mixer.timeScale
   play.textContent=mixer.timeScale?'Пауза':'Продолжить'
 }
}
const wire=document.querySelector<HTMLButtonElement>('#wire')!
wire.onclick=()=>{
 const enabled=wire.getAttribute('aria-pressed')!=='true'
 wire.setAttribute('aria-pressed',String(enabled))
 model.scene.traverse(m=>{
  if(m instanceof T.Mesh)for(const material of [m.material].flat())material.wireframe=enabled
 })
}
document.querySelector<HTMLButtonElement>('#photo')!.onclick=()=>{
 renderer.render(scene,camera)
 const link=document.createElement('a')
 link.href=renderer.domElement.toDataURL()
 link.download=document.title+'.png'
 link.click()
}
let last=performance.now()
renderer.setAnimationLoop(t=>{
 mixer.update(Math.min(.1,(t-last)/1000))
 last=t
 renderer.render(scene,camera)
 document.body.dataset.ready='true'
})
