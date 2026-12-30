"""Lumen, a little undead courier. Run with Blender 5.3 from the package root.
The model is drafted in 2D sheet coordinates (x across, y away, h down)
with a 495-unit sole-to-crown height. Rig and exports use meters.
"""
import bpy, bmesh, math
from math import sin,cos,tau,pi,radians,sqrt,acos,atan2
from mathutils import Vector, Matrix, Euler
from pathlib import Path
from tempfile import TemporaryDirectory
import shutil
from collections import defaultdict
destination=Path(__file__).resolve().parents[1]
# Exporters can store local paths in binary metadata. Use a neutral scratch directory.
stage=TemporaryDirectory(prefix='lumen-',dir='/tmp' if Path('/tmp').exists() else None)
base=Path(stage.name)
for folder in ('assets','blender'):
    (base/folder).mkdir()
    (destination/folder).mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.fps=30
scene.unit_settings.system='METRIC'
S=1.8/495
def xyz(p):return Vector((p[0],p[1],560-p[2]))*S
def clamp(t):return min(1,max(0,t))
def rgb(hex):
    return tuple(((int(hex[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4))
def mat(name,emission=False):
    m=bpy.data.materials.new(name)
    m.use_nodes=True; m.use_backface_culling=True
    nd=m.node_tree.nodes
    bs=nd.get('Principled BSDF')
    bs.inputs['Roughness'].default_value=.84
    bs.inputs['Specular IOR Level'].default_value=.14
    vc=nd.new('ShaderNodeVertexColor')
    vc.layer_name='Pigment'
    vc.location=(-555,240)
    m.node_tree.links.new(vc.outputs['Color'],bs.inputs['Base Color'])
    if emission:
        bs.inputs['Emission Color'].default_value=(1,.55,.008,1)
        bs.inputs['Emission Strength'].default_value=1.35
    return m
dye,glow=mat('01 • Pigment'),mat('02 • Ember',True)
skin='C5D97D'; sage='9BB05A'; olive='758A43'; honey='FFE74D'
wine='54304E'; grape='643E5F'; hem='43223F'; plum='382037'; fold='2B162A'
trouser='6D6269'; cloth='80747A'; dark='4C424E'
ink='190F1D'; deep='28172C'; cream='FCE9C5'; cord='F6DCCF'
parts=defaultdict(list)
piece='Face'
def add(points,faces,col,bone,bevel=0,steps=2,smooth=False,em=False):
    bm=bmesh.new()
    vs=[bm.verts.new(p) for p in points]
    for f in faces:bm.faces.new([vs[i] for i in f])
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    if bevel:
        targets=[e for e in bm.edges if e.calc_face_angle(0)>.55]
        bmesh.ops.bevel(bm,geom=targets,offset=bevel,segments=steps,affect='EDGES',clamp_overlap=True)
    bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>4])
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.verts.index_update()
    points=[tuple(v.co) for v in bm.verts]
    faces=[tuple(v.index for v in f.verts) for f in bm.faces]
    bm.free()
    parts[piece].append((points,faces,col,bone,smooth,em))
def connect(rings,col,bone,**kw):
    n=len(rings[0]); end=n*(len(rings)-1)
    faces=[list(range(n)),list(range(end,end+n))]
    for j in range(len(rings)-1):
        for i in range(n):
            a=n*j+i;b=n*j+(i+1)%n
            faces.append((a,b,b+n,a+n))
    add([p for ring in rings for p in ring],faces,col,bone,**kw)
def rect(x,y,w,d,r,seg=3):
    r=min(w*.4999,d*.4999,r)
    return [(x+sx*(w/2-r)+r*cos((q+i/seg)*pi/2),y+sy*(d/2-r)+r*sin((q+i/seg)*pi/2))
        for q,(sx,sy) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]) for i in range(seg+1)]
def loft(rows,c,b,seg=3,**kw):
    return connect([[(u,v,h) for u,v in rect(x,y,w,d,r,seg)] for h,x,y,w,d,r in rows],c,b,**kw)
def box(center,size,c,b,bevel=1.3,rot=(0,0,0),steps=2):
    m=Euler(tuple(radians(a) for a in rot)).to_matrix()
    points=[Vector(center)+m@Vector((i*size[0]/2,j*size[1]/2,k*size[2]/2)) for k in (-1,1) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    connect([points[:4],points[4:]],c,b,bevel=bevel,steps=steps)
def oval(x,h,w,d,n=24):
    return [(x+cos(i*tau/n)*w/2,h+sin(i*tau/n)*d/2) for i in range(n)]
def shrink(poly,s):
    x,h=(sum(a)/len(poly) for a in zip(*poly))
    return [(x+(a-x)*s,h+(b-h)*s) for a,b in poly]
def badge(poly,y,thick,c,b='Head',bv=.25,side=1,**kw):
    def point(x,h,t):
        v=y(x,h) if callable(y) else y
        return (side*x,v+t,h)
    connect([[point(x,h,t) for x,h in poly] for t in (0,thick)],c,b,bevel=bv,**kw)
def tube(p,q,r,c,b,n=10):
    v=(Vector(q)-Vector(p)).normalized()
    u=v.orthogonal().normalized()
    w=u.cross(v)
    connect([[Vector(a)+(u*cos(i*tau/n)+w*sin(i*tau/n))*r for i in range(n)] for a in (p,q)],c,b)
def tatter(rows,ends,c,b,side=1,trim=ink):
    # Break the hem around all four sides. The opening is inset around a solid limb.
    def ring(x,y,w,d,h):
        return [(side*(x+a*w),y+z*d,h+(dz if h==rows[-1][0] else 0)) for a,z,dz in ends]
    rings=[ring(x,y,w,d,h) for h,x,y,w,d in rows]
    last=rings[-1]
    h,x,y,w,d=rows[-1]
    lip=[(u,v,t+2.6) for u,v,t in last]
    connect(rings,c,b)
    connect([last,lip,[(side*x+(a-side*x)*.86,y+(v-y)*.86,t-2.8) for a,v,t in lip]],trim,b)
def mix(a,b,t):
    t=clamp(t)
    return {a:1-t,b:t}
def trunk(p):return mix('Chest','Pelvis',(p[2]-234)/100)
# Rounded block cranium, beveled crown and chin. Large flat front for the expression.
loft([(65,0,-6,72,78,13),(66,0,-6,91,95,16),(70,0,-6,108,110,19),
    (76,0,-6,118,118,19),(84,0,-6,124,122,17),(95,0,-6,126,124,16),
    (154,0,-6,125,124,15),(168,0,-6,122,121,15),(177,0,-6,115,116,14),
    (183,0,-6,100,103,13),(186,0,-6,79,79,12)],skin,'Head',seg=6,smooth=True)
# Recessed socket and concentric, slightly convex luminous iris.
for y,w,d,c in [(-68.8,32,34,'99A04F'),(-70,30,32,'4F3816'),(-71.1,25,27,'AE6610'),(-72.3,22,23,'FFA30B'),(-73.6,18.6,19.5,'FFEF36')]:
    badge(oval(-22,127,w,d),y,1.45,c,em=c=='FFEF36')
badge(oval(-24,124,9,10),-74.4,1,'FFFBCD')
badge([(15,110),(48,110),(48,120),(46,130),(43,136),(38,139),(31,140),(24,138),(19,134),(16,127)],-70.1,4,ink,bv=1)
badge([(17,111),(46,111),(45,118),(18,119)],-70.4,.6,'100D14')
# Cheek blemishes.
for a,h,r in [(49,153,5.8),(51,161,3.8),(43,145,2.1),(52,143,1.6)]:
    badge(oval(a,h,r*2,r*2.35,12),-68.65,4.2,'879C4F',bv=.3)
# Swept grin with gaps, tongue and two tiny lower teeth.
mouth=[(-18,154),(-6,155),(10,154),(26,152),(32,150),(31,160),(29,166),(25,171),(18,175),(8,178),(-2,178),(-10,175),(-15,170),(-17,164)]
badge(mouth,-70,8,ink,bv=.6)
badge([(-9,171),(-1,168),(8,167),(18,167),(25,169),(17,173),(7,176),(-4,176)],-70.45,1.1,'723746')
badge([(3,175),(6,171),(12,169),(17,169),(20,172),(16,174),(9,176),(3,176)],-70.7,1,'C66A70')
for f in [[(-10,155),(-1,155),(-2,161),(-6,162),(-9,161)],[(14,154),(23,153),(23,157),(21,160),(16,160)], [(-7,175),(-5,171),(-2,171),(0,176)],[(18,173),(18,169),(21,167),(24,169),(23,171)]]:
    badge(f,-71.5,2.3,cream,bv=.44)
piece='Hoodie'
loft([(155,0,-2,48,50,12),(192,0,-2,50,49,10),(221,0,-3,58,50,12)],'A5BB61','Neck')
# Sweater tapers at ribs and hangs over the hips.
sweater=[(-.5,-.35,0),(-.44,-.5,-5),(-.31,-.5,-17),(-.21,-.5,13),(-.07,-.5,2),(.04,-.5,12),(.15,-.5,4),(.24,-.5,28),(.36,-.5,-6),(.45,-.5,-2),(.5,-.38,1),(.5,.23,5),(.43,.5,-10),(.3,.5,20),(.16,.5,4),(.05,.5,12),(-.03,.5,4),(-.15,.5,18),(-.26,.5,3),(-.33,.5,9),(-.46,.5,-8),(-.5,.34,4)]
tatter([(187,0,2,122,60),(203,0,1,153,86),(241,0,0,144,92),(283,0,0,119,84),(307,0,0,127,86),(331,0,0,150,95),(342,0,0,143,93),(358,0,0,153,96)],sweater,wine,trunk,trim=fold)
# Hood resting on upper back, with an inset double seam.
badge([(-82,183),(-64,175),(-21,174),(54,174),(79,180),(88,192),(84,211),(69,235),(51,243),(8,262),(-6,261),(-64,234),(-84,211)],32,42,plum,'Chest',bv=7)
badge([(-80,177),(-51,170),(50,170),(81,177),(90,193),(72,222),(56,230),(4,254),(-7,253),(-68,224),(-87,191)],47,31,grape,'Chest',bv=7)
badge([(-76,213),(-11,236),(2,238),(68,218),(15,249),(1,254),(-13,250)],78.2,-4,wine,'Chest')
badge([(-45,182),(6,194),(44,183),(12,202),(0,207)],78.9,-4,fold,'Chest')
badge([(-29,185),(7,195),(25,190),(7,198)],79.6,-2,wine,'Chest')
# Raised wraparound collar and neck triangle.
loft([(165,0,8,134,82,24),(169,0,7,169,112,29),(176,0,7,183,117,30),(192,0,5,181,111,29),(208,0,4,143,94,23)],plum,'Chest',seg=6)
badge([(-35,181),(35,181),(23,204),(3,226),(-24,208)],-52.6,16,fold,'Chest',1)
badge([(-25,182),(27,182),(19,204),(4,218),(-19,200)],-53.6,11,'9FB65B','Chest',1)
for s in [-1,1]:
    def facing(poly,y,d,c,b='Chest',bv=.6):
        badge(poly,y,d,c,b,bv,s)
    facing([(7,224),(25,201),(43,187),(74,174),(87,179),(92,191),(83,199),(45,209),(15,230)],-54,29,fold,bv=2.2)
    facing([(9,221),(31,196),(59,181),(76,175),(86,179),(89,187),(61,195),(38,204)],-55.4,19,grape,bv=2.5)
    facing([(54,210),(61,222),(53,267),(36,292),(46,257)],-46.1,8,hem,trunk)
    facing([(56,304),(69,331),(53,316),(47,308)],-46.6,7,plum,trunk)
    # Braided hoodie laces.
    px=s*28
    z=275 if s>0 else 282
    badge(oval(px,211,12,10,14),-56.8,7,ink,'Chest')
    tube((px,-58,211),(px-s*1.6,-58,z-7),5.3,fold,'Chest')
    tube((px,-60,211),(px-s*1.6,-60,z-7),3.6,cord,'Chest')
    box((px-s*1.6,-59,z-7),(11,11,10),ink,'Chest',1)
    box((px-s*1.6,-61,z-7),(9,9,8),'C6ADB1','Chest',.6)
    box((px-s*1.6,-60,z),(7,7,9),cord,'Chest',.9)
# Kangaroo pocket, folds, and torn patches.
pocket=[(-32,304),(29,304),(50,329),(40,346),(23,350),(-35,347),(-46,331)]
badge(pocket,-54,16,fold,'Pelvis',1.8)
badge(shrink(pocket,.91),-56,6,grape,'Pelvis',1)
badge([(-39,331),(-10,338),(34,340),(44,333),(37,344),(17,347),(-32,345)],-57,4,plum,'Pelvis')
def rip(poly,y,d,b,s=1):
    badge(poly,y,d,ink,b,.25,s)
    badge(shrink(poly,.68),y-math.copysign(.85,d),d,sage,b,.2,s)
    badge(shrink(poly,.44),y-math.copysign(1.25,d),d,skin,b,.14,s)
rip([(-19,301),(-12,283),(-8,284),(-3,275),(1,283),(7,282),(2,294),(-8,297)],-45,7,trunk)
rip([(50,343),(65,350),(62,357),(55,361),(43,356)],-48.7,11,'Pelvis')
rip([(31,273),(27,295),(35,300),(25,325),(22,313),(11,311),(20,293),(18,290)],45,-12,trunk)
badge([(-51,278),(-26,302),(5,299),(-15,312),(-27,310)],45.6,-12,plum,trunk)

# Legs and sleeves share the staggered, asymmetric cut of the concept.
piece='Cargo'
loft([(314,0,1,118,69,14),(337,0,1,134,85,12),(367,0,0,137,88,12),(378,0,0,120,71,12)],dark,'Pelvis')
bones={'Root':(None,(0,0,560),(0,0,524)), 'Pelvis':('Root',(0,0,355),(0,0,301)),
       'Chest':('Pelvis',(0,0,301),(0,0,201)), 'Neck':('Chest',(0,0,201),(0,-16,177)),
       'Head':('Neck',(0,-16,177),(0,-19,79))}
for s in (-1,1):
    suffix='.L' if s==1 else '.R'
    arm,fore,hand,thigh,shin,foot=[n+suffix for n in ('UpperArm','Forearm','Hand','Thigh','Shin','Foot')]
    shoulder=(s*82,1,222); elbow=(s*114,2,305); wrist=(s*129,-10,345)
    hip=(s*39,0,356); knee=(s*56,-5,442); ankle=(s*62,1,516)
    bones.update({arm:('Chest',shoulder,elbow),fore:(arm,elbow,wrist),hand:(fore,wrist,(s*130,-12,386)),
           thigh:('Pelvis',hip,knee),shin:(thigh,knee,ankle),foot:(shin,ankle,(s*62,-42,539))})
    piece='Arms'+suffix
    def arm_w(p,a=arm,f=fore,w=hand):
        if p[2]<325:return mix(a,f,(p[2]-282)/40)
        return mix(f,w,(p[2]-332)/21)
    # Continuous forearm to sleeve. Palm is a C shape with a sculpted inner gap.
    loft([(219,82*s,1,45,46,8),(253,95*s,1,55,53,8),(279,104*s,1,55,54,8),
          (300,113*s,1,54,53,7),(308,116*s,1,56,54,7),(333,126*s,-7,53,50,7),
          (348,130*s,-10,52,48,7)],skin,arm_w,seg=2)
    palm=[(98,346),(115,331),(141,325),(153,329),(160,343),(161,376),(146,395),(125,393),
          (127,383),(135,375),(132,358),(116,357),(116,373),(100,377),(95,370),(91,350)]
    badge(palm,-36,51,skin,arm_w,3.8,s)
    
    # Torn cuffs.
    edge=[(-.5,-.35,12),(-.425,-.5,1),(-.29,-.5,-5),(-.13,-.5,7),(.06,-.5,-8),(.2,-.5,-4),(.28,-.5,-14),(.45,-.5,-3),(.5,-.38,-3),(.5,.12,7),(.45,.44,-12),(.39,.5,-6),(.2,.5,-2),(.01,.5,10),(-.14,.5,-5),(-.4,.5,2),(-.5,.4,-6),(-.5,.13,-13)]
    tatter([(191,81,1,28,40),(196,84,1,50,59),(208,87,1,68,70),(242,98,1,72,72),(270,104,1,77,76)],edge,grape,arm,s,fold)
    badge([(64,216),(78,245),(82,262),(63,280)],-37,16,wine,arm,1,s)
    badge([(71,251),(84,262),(95,253),(87,264),(76,275)],-37.6,8,plum,arm,.4,s)
    if s>0:
        # Rounded red triangle, lacquered inset and the warning symbol.
        triangle=[(103,211),(108,209),(112,211),(134,238),(134,243),(130,246),(95,251),(91,249),(90,245)]
        badge(triangle,-39,8,ink,arm,1.3)
        badge(shrink(triangle,.83),-41,5,'DA413D',arm,1.4)
        badge(shrink(triangle,.63),-41.65,2,'FF634D',arm,.7)
        badge([(104,218),(110,217),(112,234),(108,235)],-42.7,3,ink,arm,.6)
        badge(oval(111,239,5,5,12),-43,3,ink,arm)
        # Bandage curves over the forearm.
        for dep,w,h,c in [(-29.5,36,19,'734238'),(-30.4,33,16,'F4C190'),(-31.1,13,15,'E6A77B')]:
            badge([(x,z-(x-120)*.18) for x,z in rect(120,301,w,h,4)],dep,15,c,arm_w,.55)
        for X in (108,111,129,132):
            for Z in (299,303):
                badge(oval(X,Z-(X-120)*.18,1.8,1.8,8),-31.3,3,'AD7154',arm_w,.05)
    else:
        for x,h,r in [(119,312,4.7),(112,304,2.4),(108,315,1.8)]:
            badge(oval(x,h,r*1.65,r*2.6,12),-29.1,7,'899F4A',arm_w,.25,s)
    piece='Cargo'+suffix
    def leg_w(p,t=thigh,l=shin):
        if p[2]<389:return mix('Pelvis',t,(p[2]-339)/44)
        return mix(t,l,(p[2]-416)/48)
    h=[0,-14,0,-12,2,-14,5,-4,-12,1,-10,4,-3,6,-7,-13,4,-3]
    coords=[(-.5,-.34),(-.42,-.50),(-.23,-.5),(-.09,-.5),(.06,-.5),(.23,-.5),(.4,-.50),(.5,-.39),(.5,-.15),(.5,.1),(.48,.4),(.38,.5),(.24,.5),(.04,.5),(-.16,.5),(-.38,.5),(-.5,.36),(-.5,.06)]
    edge=[(x,y,h[(i+(3 if s>0 else 0))%len(h)]) for i,(x,y) in enumerate(coords)]
    tatter([(333,35,3,64,74),(364,39,2,75,84),(405,49,-2,80,85),(432,54,-3,79,80),
            (450,56,-4,87,83),(459,54,-3,80,81),(487,61,1,87,89),(499,64,2,94,91),(515,62,1,83,86)],edge,trouser,leg_w,s,dark)
    # Multi-layer cargo pouches angled around the outer thighs.
    def pouch(xx,yy,zz,ww,dd,hh,c):
        box((xx*s,yy,zz),(ww,dd,hh),c,thigh,2,rot=(0,s*7,s*31))
    pouch(79,-33,431,48,30,58,dark)
    pouch(80,-35,432,43,30,54,cloth)
    pouch(80,-36,414,51,33,23,deep)
    pouch(81,-37,414,47,33,18,'857982')
    pouch(87,-49,442,2.3,2,30,dark)
    pouch(82,-37.4,422,47,33,3,plum)
    badge([(17,381),(35,390),(51,383),(41,395),(24,397)],-43,9,dark,leg_w,.4,s)
    badge([(21,476),(44,489),(73,485),(40,498),(19,488)],-45,12,dark,leg_w,.4,s)
    badge([(25,466),(50,481),(35,473)],44,-9,dark,leg_w,.45,s)
    if s>0:
        rip([(31,467),(47,454),(56,469),(55,488),(42,481)],-47,10,leg_w,s)
    else:
        rip([(22,442),(29,448),(33,438),(44,452),(48,475),(36,469),(31,478),(20,463),(22,457),(15,453)],-47,10,leg_w,s)
        rip([(32,462),(50,450),(61,457),(39,476),(24,483)],42,-11,leg_w,s)
    piece='Boots'+suffix
    loft([(487,s*62,1,50,53,8),(510,s*62,-1,66,74,9),(522,s*62,-5,70,83,8),
          (535,s*62,-13,76,99,8),(555,s*62,-13,76,99,8),(560,s*62,-13,73,96,7)],skin,foot,seg=3)
# Armature. Bone local Y follows the limb, with rotations authored in rest axes.
armature=bpy.data.armatures.new('Lumen')
rig=bpy.data.objects.new('Lumen',armature)
scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig
rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
for name,(parent,a,b) in bones.items():
    eb=armature.edit_bones.new(name);eb.head=xyz(a);eb.tail=xyz(b)
    if parent:eb.parent=armature.edit_bones[parent]
bpy.ops.object.mode_set(mode='OBJECT')
rig.show_in_front=False
armature.display_type='STICK'
rig.hide_set(False)
for name,blocks in parts.items():
    pts=[];faces=[];colors=[];groups=defaultdict(list);mats=[];sm=[]
    for coords,polys,color,bone,smooth,em in blocks:
        start=len(pts)
        for p in coords:
            idx=len(pts);pts.append(xyz((p[0],p[1]-14,p[2])) if name=="Face" else xyz(p))
            weights=bone(p) if callable(bone) else {bone:1}
            for k,v in weights.items():
                if v>0:groups[k].append((idx,v))
            colors.append((*rgb(color),1))
        faces.extend([tuple(start+i for i in reversed(poly)) for poly in polys])
        sm.extend([smooth]*len(polys));mats.extend([int(em)]*len(polys))
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(pts,[],faces);mesh.update()
    assert not mesh.validate(),name
    m=bpy.data.objects.new(name,mesh);scene.collection.objects.link(m)
    m.data.materials.append(dye)
    if any(mats):m.data.materials.append(glow)
    pigment=mesh.color_attributes.new(name='Pigment',type='BYTE_COLOR',domain='POINT')
    for cell,color in zip(pigment.data,colors):cell.color=color
    for f,matindex,smooth in zip(mesh.polygons,mats,sm):
        f.use_smooth=smooth;f.material_index=matindex
    for k,g in groups.items():
        group=m.vertex_groups.new(name=k)
        for idx,v in g:group.add([idx],v,'REPLACE')
    m.parent=rig
    m.modifiers.new('Skin',type='ARMATURE').object=rig
for a in bpy.context.screen.areas:
    if a.type=='VIEW_3D':
        sh=a.spaces.active.shading
        sh.type='SOLID';sh.color_type='VERTEX';sh.show_cavity=True;sh.cavity_type='WORLD'
        a.spaces.active.overlay.show_overlays=False
        r=a.spaces.active.region_3d
        r.view_distance=3.1;r.view_location=(0,0,.9);r.view_rotation=Euler((radians(87),0,radians(13))).to_quaternion()
        r.view_perspective='ORTHO'
def save():
    scene.frame_set(0)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(base/'blender/Lumen.blend'))
    opts=dict(export_format='GLB',export_animations=True,
       export_animation_mode='ACTIONS',export_yup=True,export_skins=True,export_vertex_color='ACTIVE',export_force_sampling=True)
    bpy.ops.export_scene.gltf(filepath=str(base/'assets/zombie.glb'),**opts)
    bpy.ops.export_scene.gltf(filepath=str(base/'assets/zombie-meshopt.glb'),
        export_meshopt_compression_enable=True,export_meshopt_extension='EXT_meshopt_compression',**opts)
    palette_fbx()

def palette_fbx():
    # One texel swatch per pigment with generous padding for bilinear filtering.
    # This additional FBX works in editors which ignore COLOR_0.
    colors={}
    def key(color):
        return tuple(round(v,5) for v in color)
    for m in rig.children:
        if m.type!='MESH':continue
        layer=m.data.uv_layers.new(name='Swatches')
        color=m.data.color_attributes['Pigment']
        for loop in m.data.loops:
            c=key(color.data[loop.vertex_index].color)
            idx=colors.setdefault(c,len(colors))
            layer.data[loop.index].uv=((idx%8+.5)/8,(idx//8+.5)/8)
    assert len(colors)<=64
    pixels=list(colors)+[(.1,.1,.1,1)]*(64-len(colors))
    im=bpy.data.images.new('Lumen-Palette',width=256,height=256,alpha=False)
    im.pixels.foreach_set([v for j in range(256) for i in range(256) for v in pixels[j//32*8+i//32]])
    im.filepath_raw=str(base/'assets/Lumen-Palette.png')
    im.file_format='PNG'
    im.save()
    for m in (dye,glow):
        nd=m.node_tree.nodes
        im_node=nd.new('ShaderNodeTexImage');im_node.image=im
        bs=nd.get('Principled BSDF')
        m.node_tree.links.new(im_node.outputs['Color'],bs.inputs['Base Color'])
    bpy.ops.export_scene.fbx(filepath=str(base/'assets/zombie.fbx'),use_mesh_modifiers=False,
        add_leaf_bones=False, bake_anim_use_nla_strips=False, bake_anim_use_all_actions=True,
        bake_anim_simplify_factor=0,axis_forward='-Z',axis_up='Y',path_mode='COPY',embed_textures=True,
        colors_type='SRGB',use_metadata=False)


# Clip library. In-place motion, root at the floor. Leg IK is solved here,
# then baked to ordinary rotations. No constraints or runtime script needed.
from mathutils import Quaternion
def rot(x=0,y=0,z=0):
    return Euler(tuple(map(radians,(x,y,z))),'XYZ').to_quaternion()
def pulse(t,begin,peak,end):
    f=clamp((t-begin)/(peak-begin)) if t<=peak else clamp((end-t)/(end-peak))
    return f*f*(3-2*f)
def vdiff(a,b):
    return (xyz(a)-xyz(b))/S
def legs(suffix,bob,reach,lift,roll):
    thigh,shin,foot=[n+suffix for n in ('Thigh','Shin','Foot')]
    a,k,e=[bones[j][1] for j in (thigh,shin,foot)]
    upper,lower=vdiff(k,a),vdiff(e,k)
    goal=upper+lower+Vector((0,reach,lift))-bob
    # Fold towards the toes, preserving each leg's rest-plane splay.
    g=goal.normalized()
    pole=Vector((.45 if suffix=='.L' else -.45,-1,0))
    normal=(pole-g*pole.dot(g)).normalized()
    x=(upper.length_squared-lower.length_squared+goal.length_squared)/(2*goal.length)
    knee=g*x+normal*sqrt(max(0,upper.length_squared-x*x))
    first=upper.rotation_difference(knee)
    second=lower.rotation_difference(goal-knee)
    return {thigh:first,shin:first.inverted()@second,foot:second.inverted()@rot(roll)}
def pose(clip,t):
    ph=t*tau
    wave=clip=='Wave'
    walking=clip in ('Walk','Run')
    run=clip=='Run'
    attack=clip=='Grab'
    hit=clip=='Hit'
    rest=clip=='Idle'
    bump=pulse(t,.05,.22,.85) if hit else 0
    wind=pulse(t,0,.26,.45) if attack else 0
    strike=pulse(t,.24,.47,1) if attack else 0
    hi=pulse(t,.01,.27,1) if wave else 0
    if wave and t>.27:hi=1-pulse(t,.69,1,1.2)
    if walking:
        # Each support foot covers the same distance at constant velocity.
        bob=Vector(((5 if run else 4)*sin(ph),0,-(14 if run else 7)-(7 if run else 4)*cos(2*ph)))
        torso=rot((-17 if run else -7)+3*sin(2*ph),3*cos(ph),-8*cos(ph))
        head=rot((11 if run else 4)-4*sin(2*ph-.55),-4+4*sin(ph),5*cos(ph))
    else:
        bob=Vector((1.3*sin(ph)-hi*5,6*wind+7*bump-6*strike,-3.3+2.6*cos(ph)-11*wind-5*bump-6*strike))
        torso=rot(-1+1.6*sin(ph)+12*wind-18*strike+19*bump,-1.3*sin(ph)+hi*5,-8*wind+9*strike+8*bump)
        head=rot(1.2+1.8*sin(ph-.6)-13*wind+10*strike+14*bump,
            (-5+6*cos(ph+.28) if rest else 0)-11*hi+8*bump,7*sin(ph)-10*hi+12*bump)
    q={'Chest':torso,'Head':head}
    for s,suffix in ((1,'.L'),(-1,'.R')):
        arm,fore,hand=[n+suffix for n in ('UpperArm','Forearm','Hand')]
        reach=lift=roll=0
        if walking:
            f=(t+(.5 if s<0 else 0))%1
            r=(48 if run else 32)
            if f<.5:
                reach=r*(4*f-1)
            else:
                u=2*f-1
                reach=r*(1+2*u-12*u*u+8*u**3)
                lift=(47 if run else 24)*sin(pi*u)**2
                roll=(24 if run else 12)*sin(tau*u)*sin(pi*u)
            swing=s*cos(ph)
            q[arm]=rot((-41 if run else -25)+(31 if run else 18)*swing,-s*(4+4*sin(ph)),s*4)
            q[fore]=rot((-38 if run else -19)-9*swing)
            q[hand]=rot(20+8*sin(ph+s))
        else:
            wobble=sin(ph+.6*s)
            q[arm]=rot(-2+3*wobble+25*wind-77*strike+32*bump,-s*(2+1.6*cos(ph)+8*wind-7*strike+14*bump),s*3*strike)
            q[fore]=rot(-3-3*wobble-24*wind-17*strike-27*bump)
            q[hand]=rot(4+3*sin(ph-.3)+19*wind+16*strike+14*bump)
            if wave and s==1:
                wiggle=sin((t-.28)*tau*4.4)*pulse(t,.18,.5,.84)
                q[arm]=rot(-14*hi,-(2+102*hi+6*wiggle),-16*hi)
                q[fore]=rot(-25*hi,-(32*hi+15*wiggle))
                q[hand]=rot(8*hi,22*wiggle)
        q.update(legs(suffix,bob,reach,lift,roll))
    return bob,q
def animate():
    rig.animation_data_create()
    actions=[]
    for name,length in [('Idle',100),('Walk',40),('Run',24),('Wave',66),('Grab',34),('Hit',23)]:
        action=bpy.data.actions.new(name)
        action.use_fake_user=True
        rig.animation_data.action=action
        actions.append(action)
        prev={}
        for i in range(length+1):
            bob,orient=pose(name,i/length)
            for k,qu in orient.items():
                bone=rig.pose.bones[k]
                rest=bone.bone.matrix_local.to_quaternion()
                local=rest.inverted()@qu@rest
                if k in prev:local.make_compatible(prev[k])
                prev[k]=local.copy()
                bone.rotation_mode='QUATERNION'
                bone.rotation_quaternion=local
                bone.keyframe_insert('rotation_quaternion',frame=i,group=k)
            hips=rig.pose.bones['Pelvis']
            hips.location=hips.bone.matrix_local.to_quaternion().inverted()@(bob*S)
            hips.keyframe_insert('location',frame=i,group='Pelvis')
        rig.animation_data.action=None
        for p in rig.pose.bones:p.matrix_basis=Matrix.Identity(4)
    scene.frame_start=0;scene.frame_end=99
    rig.animation_data.action=actions[0]
    bpy.context.view_layer.update()
if __name__=='__main__':
    animate()
    save()
    for item in ('blender/Lumen.blend','assets/zombie.glb','assets/zombie-meshopt.glb','assets/zombie.fbx','assets/Lumen-Palette.png'):
        shutil.copyfile(base/item,destination/item)
    stage.cleanup()
