import * as T from 'three'

// Stylized diffuse bands, tied to the model's vertex pigment.
export function inkPass(
  gl: T.WebGLRenderer,
  camera: T.OrthographicCamera,
  scene: T.Scene,
  character: T.Object3D,
) {
  const materials: T.ShaderMaterial[] = []
  character.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    const eye = o.material.name.includes('Ember')
    const m = new T.ShaderMaterial({
      vertexColors: true,
      uniforms: { ember: { value: eye ? 1 : 0 } },
      vertexShader: `
      #include <common>
      #include <skinning_pars_vertex>
      varying vec3 vN; varying vec3 vC;
      void main(){
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        vN=normalMatrix*objectNormal;
        vC=color.rgb;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(transformed,1.);
      }`,
      fragmentShader: `
      varying vec3 vN; varying vec3 vC;
      uniform float ember;
      void main(){
        vec3 n=normalize(vN);
        float key=dot(n,normalize(vec3(-.46,.76,.58)));
        float shade=.56+.2*smoothstep(-.4,.51,key)+.24*smoothstep(.15,.23,key)+.10*smoothstep(.65,.94,key);
        float rim=smoothstep(.68,.94,dot(n,normalize(vec3(.74,.52,-.11))));
        vec3 light=mix(vec3(.79,.73,.96),vec3(1.,.992,.98),smoothstep(-.55,.47,key));
        vec3 col=vC*light*shade + rim*vec3(.11,.092,.047)*min(1.,length(vC)*5.);
        gl_FragColor=vec4(mix(col,vec3(1.,.91,.083),ember),1.);
      }`,
    })
    materials.push(m)
    o.material = m
    o.frustumCulled = false
  })
  const target = new T.WebGLRenderTarget(1, 1, { depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType) })
  const quad = new T.Scene(),
    flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const u = {
    rgbTex: { value: target.texture },
    zTex: { value: target.depthTexture },
    eye: { value: new T.Vector3() },
    resolution: { value: new T.Vector2() },
    edges: { value: 1 },
    background: { value: 1 },
    width: { value: 1 },
    radius: { value: 1 },
    light: { value: 1 },
    shadow: { value: new T.Vector3() },
    feet: { value: [new T.Vector3(), new T.Vector3()] },
  }
  const shader = new T.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    vertexShader: `varying vec2 v; void main(){v=uv; gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
    varying vec2 v;
    uniform sampler2D rgbTex,zTex;
    uniform vec3 eye,shadow,feet[2];
    uniform float edges,background,width,radius,light;
    uniform vec2 resolution;
    float ellipse(vec2 p,vec3 center,vec2 size){
      vec2 q=(p-center.xy)/size;return exp(-dot(q,q))*center.z;
    }
    void main(){
      vec2 p=v*resolution;
      vec2 q=(p-eye.xy)/radius;
      vec3 bg=mix(vec3(.839,.81,.838),vec3(.982,.957,.889),smoothstep(0.,1.,v.y));
      bg+=vec3(.031,.022,.021)*(1.-length(v-.5));
      bg*=1.-.19*ellipse(p,shadow,vec2(.264,.043)*radius);
      for(int i=0;i<2;i++)bg*=1.-.31*ellipse(p,feet[i],vec2(.099,.017)*radius);
      float z=texture2D(zTex,v).r;
      float inside=1.-step(.99998,z);
      vec3 col=mix(bg,texture2D(rgbTex,v).rgb,inside);
      float line=0.;
      for(int i=0;i<12;i++){
        float theta=float(i)*.52359877;
        vec2 shift=vec2(cos(theta),sin(theta))*width/resolution;
        float dz=(z-texture2D(zTex,v+shift).r)*20.;
        float dz2=(z-texture2D(zTex,v+.63*shift).r)*20.;
        line=max(line,max(smoothstep(.043,.115,dz)*.995,smoothstep(.024,.068,dz2)*.94));
      }
      float alpha=max(background,max(inside,line*edges));
      col=mix(col,vec3(.008,.003,.014),line*edges);
      float d=dot(q,q);
      if(z>eye.z-.001 && z<eye.z+.003) col+=light*vec3(1.,.535,.008)*(.31*exp(-d*1130.)+.075*exp(-d*247.));
      gl_FragColor=vec4(col,alpha);
      #include <colorspace_fragment>
    }`,
  })
  quad.add(new T.Mesh(new T.PlaneGeometry(2, 2), shader))
  const head = character.getObjectByName('Head') as T.Bone
  const rest = head.matrixWorld.clone().invert()
  const origin = new T.Vector3(-22, 433, 87).multiplyScalar(1.8 / 495).applyMatrix4(rest)
  const feet = ['FootL', 'FootR'].map((name) => character.getObjectByName(name)!)
  const footPoints = feet.map((b) => b.position.clone())
  for (let i = 0; i < 2; i++) {
    const p = feet[i].getWorldPosition(new T.Vector3())
    p.y = 0
    footPoints[i] = feet[i].worldToLocal(p)
  }
  function draw(mode: number, alpha = false) {
    gl.getDrawingBufferSize(u.resolution.value)
    const { x: w, y: h } = u.resolution.value
    if (w !== target.width || h !== target.height) target.setSize(w, h)
    u.edges.value = mode === 0 ? 1 : 0
    u.background.value = alpha ? 0 : 1
    u.radius.value = (h * 1.8 * camera.zoom) / (camera.top - camera.bottom)
    u.width.value = Math.max(1.25, u.radius.value * 0.0052)
    for (const m of materials) m.wireframe = mode === 2
    gl.setRenderTarget(target)
    gl.render(scene, camera)
    gl.setRenderTarget(null)
    const point = (p: T.Vector3) =>
      p
        .project(camera)
        .addScalar(1)
        .multiply(new T.Vector3(0.5 * w, 0.5 * h, 0.5))
    u.eye.value.copy(point(origin.clone().applyMatrix4(head.matrixWorld)))
    u.light.value = mode === 2 ? 0 : 1
    u.shadow.value.copy(point(new T.Vector3())).z = 1
    for (let i = 0; i < 2; i++) {
      const p = feet[i].localToWorld(footPoints[i].clone())
      const strength = T.MathUtils.clamp(1 - p.y * 5, 0, 1)
      p.y = 0
      u.feet.value[i].copy(point(p)).z = strength
    }
    gl.render(quad, flat)
  }
  return { draw, materials }
}
