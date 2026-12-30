import * as T from 'three'

export function lighting(scene:T.Scene, renderer:T.WebGLRenderer){
 const studio=new T.Scene()
 studio.background=new T.Color(.14,.135,.15)
 const box=(x:number,y:number,z:number,w:number,h:number,p:number)=>{
  const panel=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(p,p*.98,p*.96),side:T.DoubleSide}))
  panel.position.set(x,y,z)
  panel.lookAt(0,0,0)
  studio.add(panel)
 }
 box(-3,5,2,8,2.5,5)
 box(4,1,3,1.5,6,2.3)
 box(0,2,-4,9,2.3,3.4)
 box(-5,-1,-2,2,6,2)
 box(1,-4,0,7,1,.9)
 const gen=new T.PMREMGenerator(renderer)
 scene.environment=gen.fromScene(studio,.035).texture
 gen.dispose()
 const light=(x:number,y:number,z:number,c:number,p:number)=>{
   const l=new T.DirectionalLight(c,p)
   l.position.set(x,y,z)
   scene.add(l)
 }
 light(-3,6,4,0xffeee5,2.05)
 light(2,4,-4,0xeaf3ff,2.1)
 light(3,-2,3,0xfff5ee,.24)
}
export const center=new T.Vector3(-.094,.032,0)
export function pose(cam:T.OrthographicCamera,angle:number,aspect:number,zoom=1){
 const dir=new T.Vector3(0,0,1)
 const up=new T.Vector3(0,1,0)
 let w=.54,h=.155
 if(angle===40){
    dir.set(.43,-.33,1)
    up.set(-.64,1,0)
    w=.508;h=.347
 }else if(angle===0||angle===180){
    dir.z=angle? -1:1
    up.set(-1,0,0)
    w=.15;h=.535
 }else if(angle===270){
    dir.set(0,1,0)
    up.set(0,0,-1)
 }
 const half=Math.max(h,w/aspect)*.5/zoom
 cam.left=-half*aspect;cam.right=half*aspect;cam.top=half;cam.bottom=-half
 cam.position.copy(center).add(dir.normalize())
 cam.up.copy(up).projectOnPlane(dir).normalize()
 cam.lookAt(center)
 cam.zoom=1
 cam.updateProjectionMatrix()
}

// Sample the prepass in camera space. Keep all materials standard in the GLB.
export function ambient(scene:T.Scene,renderer:T.WebGLRenderer,cam:T.OrthographicCamera){
 const rt=new T.WebGLRenderTarget(1,1)
 rt.depthTexture=new T.DepthTexture(1,1)
 const size=new T.Vector2()
 const depth=new T.MeshDepthMaterial()
 const span=new T.Vector3()
 const mats=new Set<T.MeshStandardMaterial>()
 scene.traverse(o=>{
    if(o instanceof T.Mesh)for(const m of [o.material].flat())mats.add(m)
 })
 for(const mat of mats) mat.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{studioDepth:{value:rt.depthTexture},studioSize:{value:size},studioSpan:{value:span}})
   s.fragmentShader='uniform sampler2D studioDepth; uniform vec2 studioSize; uniform vec3 studioSpan;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 coord=gl_FragCoord.xy/studioSize;
   float occ=0.;
   vec2 ray=vec2(.915,.403);
   for(int i=0;i<24;i++){
     float u=(float(i)+.5)/24.;
     ray=mat2(-.7374,.6755,-.6755,-.7374)*ray;
     vec2 delta=ray*(.00055+.013*u*u)/studioSpan.xy;
     float d=texture2D(studioDepth,coord+delta).x;
     vec3 gap=vec3(delta,gl_FragCoord.z-d)*studioSpan;
     float len=length(gap);
     occ+=max(0.,(dot(normal,gap)-.00008)/max(.0001,len))*(1.-smoothstep(.001,.022,len));
   }
   outgoingLight*=max(.32,1.-occ*.087);
   #include <opaque_fragment>`)
 }
 return ()=>{
    renderer.getDrawingBufferSize(size)
    rt.setSize(size.x,size.y)
    span.set((cam.right-cam.left)/cam.zoom,(cam.top-cam.bottom)/cam.zoom,cam.far-cam.near)
    scene.overrideMaterial=depth
    renderer.setRenderTarget(rt)
    renderer.render(scene,cam)
    renderer.setRenderTarget(null)
    scene.overrideMaterial=null
    renderer.render(scene,cam)
 }
}
