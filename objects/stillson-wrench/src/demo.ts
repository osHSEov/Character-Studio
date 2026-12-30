import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { center,pose,lighting,ambient } from './studio.ts'

const $=<E extends HTMLElement=HTMLButtonElement>(selector:string)=>document.querySelector<E>(selector)!
const press=(el:HTMLElement,value:boolean)=>el.setAttribute('aria-pressed',String(value))
const scene=new T.Scene(), cam=new T.OrthographicCamera(-1,1,1,-1,.01,4)
const r=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
const main=$('main')
main.append(r.domElement)
let ctrl:OrbitControls
const model=await new GLTFLoader().loadAsync(new URL('../assets/model.glb',import.meta.url).href)
scene.add(model.scene)
lighting(scene,r)
const render=ambient(scene,r,cam)
let angle=40, aspect=1, dirty=true, playing=false, rotating=false,wire=false
const views=document.querySelectorAll<HTMLButtonElement>('[data-angle]')
function view(a:number){
 angle=a
 pose(cam,a,aspect)
 ctrl?.dispose()
 ctrl=new OrbitControls(cam,r.domElement)
 ctrl.minZoom=.45;ctrl.maxZoom=14
 ctrl.addEventListener('start',()=>{auto(false);views.forEach(b=>press(b,false))})
ctrl.addEventListener('change',()=>{dirty=true})
 ctrl.target.copy(center)
 ctrl.update()
 views.forEach(b=>press(b,+b.dataset.angle! === a))
 dirty=true
}
function resize(){
 const w=main.clientWidth,h=main.clientHeight
 r.setPixelRatio(Math.min(2,devicePixelRatio))
 r.setSize(w,h)
 aspect=w/h
 view(angle)
}
function auto(v:boolean){rotating=v;press($('#rotate'),v)}
$('#rotate').onclick=()=>auto(!rotating)
views.forEach(b=>b.onclick=()=>{auto(false);view(+b.dataset.angle!)})
addEventListener('resize',resize)
resize()
const mixer=new T.AnimationMixer(model.scene)
const slide=model.scene.getObjectByName('Slide')!
const base=slide.position.y
const select=$<HTMLSelectElement>('#clip'),speed=$<HTMLSelectElement>('#speed'),slider=$<HTMLInputElement>('input')
let action:T.AnimationAction
function play(v:boolean){playing=v;press($('#play'),v)}
function sample(t:number){
 action.reset().play()
 action.time=T.MathUtils.clamp(t,0,action.getClip().duration)
 mixer.update(0)
 const u=T.MathUtils.clamp((16-(slide.position.y-base)*637/.45)/48,0,1)
 slider.value=String(Math.round(u*1000))
 $('output').textContent=((2+48*u)*450/637).toFixed(1).replace('.',',')+' мм'
 dirty=true
}
function change(){
 mixer.stopAllAction()
 action=mixer.clipAction(T.AnimationClip.findByName(model.animations,select.value)!)
 action.setLoop(T.LoopOnce,1)
 action.clampWhenFinished=true
 sample(0)
}
select.onchange=()=>{change();play(true)}
slider.oninput=()=>{
 play(false)
 const u=slider.valueAsNumber/1000
 sample(2*Math.acos(1-2*(select.value==='Close'?1-u:u))/Math.PI)
}
change()
sample(2*Math.acos(1/3)/Math.PI)
$('#play').onclick=()=>{
 if(!playing&&action.time>=action.getClip().duration)sample(0)
 play(!playing)
}
addEventListener('keydown',e=>{
 if(e.code==='Space'&&!(e.target instanceof HTMLButtonElement||e.target instanceof HTMLSelectElement)){e.preventDefault();$('#play').click()}
})
function mode(v:boolean){
 wire=v
 press($('#wire'),v);press($('#material'),!v)
 model.scene.traverse(o=>{if(o instanceof T.Mesh)for(const m of [o.material].flat())m.wireframe=v})
 dirty=true
}
$('#wire').onclick=()=>mode(!wire)
$('#material').onclick=()=>mode(false)
function draw(){if(wire)r.render(scene,cam);else render();dirty=false}
$('#photo').onclick=()=>{
 draw()
 const link=document.createElement('a')
 link.href=r.domElement.toDataURL()
 link.download='Stillson.png'
 link.click()
}
let last=performance.now()
r.setAnimationLoop(t=>{
 const dt=Math.max(0,Math.min(.1,(t-last)/1000))
 last=t
 if(playing){
    const next=action.time+dt*Number(speed.value),duration=action.getClip().duration
    if(next>=duration&&select.value!=='AdjustmentLoop')play(false)
    sample(select.value==='AdjustmentLoop'?next%duration:next)
 }
 if(rotating){
   const axis=cam.up
   const delta=cam.position.clone().sub(ctrl.target).applyAxisAngle(axis,.48*dt)
   cam.position.copy(ctrl.target).add(delta)
   cam.lookAt(ctrl.target)
   dirty=true
 }
 if(dirty)draw()
 document.body.dataset.ready='true'
})
// Local capture API, also used by the offline QA runner.
Object.assign(window,{capture:(a:number,w:number,h:number,time:number,roll=0,close=false)=>{
 play(false);auto(false)
 if(select.value!=='AdjustmentLoop'){select.value='AdjustmentLoop';change()}
 sample(time)
 r.setPixelRatio(1);r.setSize(w,h,false)
 pose(cam,a,w/h,close?2.15:1)
 if(close){cam.position.x-=.127;cam.position.y+=.014}
 if(roll){
    const axis=new T.Vector3(1,0,0)
    cam.position.sub(center).applyAxisAngle(axis,roll).add(center)
    cam.up.applyAxisAngle(axis,roll)
    cam.lookAt(center)
 }
 draw()
 return r.domElement.toDataURL()
},mechanism:()=>['Slide','Dial','Adjustable_Jaw','Adjustment_Nut'].map(n=>{
 const o=model.scene.getObjectByName(n)!
 return [...o.getWorldPosition(new T.Vector3()).toArray(),...o.getWorldQuaternion(new T.Quaternion()).toArray()]
})})
