"""Parametric Stillson. Coordinates are side elevation units, down and towards camera."""
from pathlib import Path
from math import pi, tau, sin, cos, atan2, radians
from mathutils import Vector, Matrix, Euler
import bpy, bmesh, sys, shutil, tempfile

base=Path(__file__).resolve().parents[1]
work=base/'work'
work.mkdir(exist_ok=True)
draft='--draft' in sys.argv
S=.45/637
def pt(x,y,d=0):
    return Vector((x-445,-d,122-y))*S

bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
scene.render.fps=30
bpy.context.preferences.filepaths.save_version=0
def material(name,h,m,r):
    a=bpy.data.materials.new(name)
    a.use_nodes=True
    a.diffuse_color=tuple((int(h[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
    a.metallic=m
    a.roughness=r
    bs=a.node_tree.nodes.get('Principled BSDF')
    for key,value in [('Base Color',a.diffuse_color),('Roughness',r),('Metallic',m)]:
        bs.inputs[key].default_value=value
    return a

red=material('01 • Signal enamel','e6090d',.32,.253)
steel=material('02 • Forged graphite','746f70',.74,.38)
nickel=material('03 • Satin nickel','ccc6c1',.78,.32)
cut=material('04 • Milled edges','989391',.72,.34)
shadow=material('05 • Phosphate','373236',.55,.43)

def focus(o):
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active=o

def mesh(name,xyz,faces,mat,org=(445,122,0)):
    data=bpy.data.meshes.new(name)
    p=pt(*org)
    data.from_pydata([pt(*v)-p for v in xyz],[],faces)
    bm=bmesh.new()
    bm.from_mesh(data)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
    bm.to_mesh(data)
    bm.free()
    data.materials.append(mat)
    o=bpy.data.objects.new(name,data)
    scene.collection.objects.link(o)
    o.location=p
    return o

def bridge(a,b):
    return [(u,v,b[(i+1)%len(b)],a[(i+1)%len(a)]) for i,(u,v) in enumerate(zip(a,b))]
def solid(name,poly,d0,d1,mat,org=(445,122,0)):
    n=len(poly)
    a,b=list(range(n)),list(range(n,n*2))
    return mesh(name,[(x,y,d) for d in (d0,d1) for x,y in poly],[a,b]+bridge(a,b),mat,org)
def capsule(a,b,r,n=12):
    theta=atan2(b[1]-a[1],b[0]-a[0])
    return [(x+r*cos(t),y+r*sin(t)) for j,(x,y) in enumerate((b,a))
        for i in range(n+1) for t in [theta+pi*(i/n+j-.5)]]
def lathe(name,profile,mat,org,n=48,closed=False,axis='X'):
    x,y,d=org
    verts,faces,rows=[],[],[]
    for u,r in profile:
        rows.append(list(range(len(verts),len(verts)+n)))
        for i in range(n):
            t=i*tau/n
            verts.append((x+u,y-r*cos(t),d+r*sin(t)) if axis=='X' else (x+r*cos(t),y+r*sin(t),d+u))
    for a,b in zip(rows,rows[1:]+rows[:1] if closed else rows[1:]):
        faces+=bridge(a,b)
    if not closed: faces.extend([rows[0],rows[-1]])
    return mesh(name,verts,faces,mat,org)

def boolean(o,tool):
    focus(o)
    mod=o.modifiers.new('Pocket','BOOLEAN')
    mod.operation='DIFFERENCE'
    mod.object=tool
    mod.solver='EXACT'
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(tool,do_unlink=True)
def bevel(o,width,steps=3,apply=False,angle=25):
    focus(o)
    m=o.modifiers.new('Rolled edge','BEVEL')
    m.width=width*S
    m.segments=steps
    m.limit_method='ANGLE'
    m.angle_limit=radians(angle)
    m.harden_normals=True
    if angle>=60:m.use_clamp_overlap=False
    m.profile=.42
    if apply:
        bpy.ops.object.modifier_apply(modifier=m.name)
    return o
def polish(o):
    for f in o.data.polygons:f.use_smooth=True
    m=o.modifiers.new('Face weighted finish','WEIGHTED_NORMAL')
    m.keep_sharp=True
    m.weight=65

# Side layout. The guide overlaps the threaded tail in elevation only.
body=[(77,76),(90,14),(94,8),(104,1),(144,0),(151,2),(161,12),(161,80),
 (163,84),(167,85),(193,85),(196,82),(196,65),(209,65),(216,68),(233,85),
 (242,89),(353,94),(490,97),(619,98),(626,100),(633,106),(637,115),
 (637,127),(634,136),(627,143),(619,146),(89,147),(79,142)]
frame=solid('Handle_Housing',body,-23,23,red)
bevel(frame,5.4,3,True,65)
hole=capsule((566,121.5),(604,121.5),8.3)
boolean(frame,solid('Through',hole,-45,45,red))

inset=[(121,108),(123,101),(128,97),(139,95),(170,96),(245,100),
 (354,104),(490,107),(610,108),(615,109),(621,112),(625,117),(625,126),
 (622,131),(617,135),(609,136),(147,136),(137,134),(129,129),(123,120)]
slots=[((103,24),(94,68)),((120,18),(110,65))]
for sign in (-1,1):
    boolean(frame,solid('Relief',inset,sign*20.4,sign*37,red))
    for a,b in slots:
        boolean(frame,solid('Slot',capsule(a,b,5.9),sign*20.7,sign*34,red))
bevel(frame,.86,2,True,65)
bore=lathe('Bore',[(-128,19.85),(130,19.85)],steel,(180,50,0),40)
for v in bore.data.vertices:
    v.co.y=max(-14*S,min(14*S,v.co.y))
boolean(frame,bore)
# Cut across the planar faces before narrowing the handle in depth.
bm=bmesh.new()
bm.from_mesh(frame.data)
for x in (171,326):
    bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],dist=1e-7,plane_co=pt(x,0),plane_no=(1,0,0))
for v in bm.verts:
    x=v.co.x/S+445
    v.co.y*=1-.25*max(0,min(1,(x-171)/155))
bm.to_mesh(frame.data)
bm.free()
# Enamel values vary subtly in the lowered field.
field=material('06 • Recess enamel','d40407',.30,.32)
frame.data.materials.clear()
frame.data.materials.append(red)
frame.data.materials.append(field)
for f in frame.data.polygons:
    f.material_index=0
    x=f.center.x/S+445
    depth=abs(f.center.y)/S/(1-.25*max(0,min(1,(x-171)/155)))
    if x>120 and f.center.z/S<26 and 20.2<depth<20.6 and abs(f.normal.y)>.97:f.material_index=1
polish(frame)
fixed=[(84,70),(92,143),(83,147),(72,147),(67,141)]
for j in range(6):
    y=140-11.65*j
    fixed.extend([(73,y-5),(66,y-11)])
fixed.extend([(73,70)])
heel=solid('Fixed_Jaw',fixed,-20.5,20.5,steel,(80,110,0))
bevel(heel,1.22,2)
polish(heel)
hook=[(62,60),(59,63),(51,65),(48,69)]
for j in range(6):
    y=70+j*12.7
    hook.extend([(42,y+6),(48,y+12)])
hook.extend([(40,152),(27,152),(16,144),(5,130),(1,115),(0,89),(1,66),
 (10,52),(22,35),(39,23),(48,21),(62,21)])
jaw=solid('Adjustable_Jaw',hook,-19.5,19.5,steel,(50,50,0))
# Select a broad shoulder bevel and finer tooth lands.
weights=jaw.data.attributes.new("bevel_weight_edge","FLOAT","EDGE")
for e in jaw.data.edges:
    a,b=[jaw.data.vertices[i].co/S for i in e.vertices]
    if abs(a.y-b.y)<.01:
        weights.data[e.index].value=.24 if min(a.x,b.x)>-10 and max(a.z,b.z)<-12 else 1
bevel(jaw,5.3,2)
jaw.modifiers[-1].limit_method='WEIGHT'
jaw.modifiers[-1].use_clamp_overlap=False
polish(jaw)
# Flush-ground jaw lands read separately from the dark forged back.
for side,sign in [('Front',1),('Rear',-1)]:
    land=[(20,82),(26,73),(34,70),(42,73)]
    for j in range(6):
        y=70+j*12.7
        land.extend([(39.3,y+6),(45.3,y+12)])
    land.extend([(38,148),(28,148),(21,142)])
    lip=solid('Tooth_Land_'+side,land,sign*18.7,sign*20.45,cut,(50,50,0))
    bevel(lip,.66,2)
    polish(lip)
hub=(178.5,50,0)
# WHEEL
wheel=lathe('Adjustment_Nut',[(-15.8,19.3),(-15.8,28),(-14,30),(-2,30),(0,28),(2,30),(14,30),(15.8,28),(15.8,19.3)],steel,hub,48,True)
bevel(wheel,.45,2)
polish(wheel)

# Diamond knurl cut as two rows of staggered half-pitch facets per band.
def knurl():
    verts,faces=[],[]
    for mid in (-8,8):
        for j in range(3):
            for i in range(22):
                xc=mid+(j-1)*5.45
                theta=tau*(i+.5*(j%2))/22
                contour=[(-5.02,0),(0,-pi/22*.93),(5.02,0),(0,pi/22*.93)]
                if j==0:contour=contour[1:]+[(-1.42,pi/22*.65),(-1.42,-pi/22*.65)]
                if j==2:contour=contour[:2]+[(1.42,-pi/22*.65),(1.42,pi/22*.65)]+contour[3:]
                rings=[]
                for scale,r in [(1,29.5),(.94,30.42),(.64,31.24)]:
                    row=[]
                    for dx,dt in contour:
                        row.append(len(verts))
                        t=theta+dt*scale
                        verts.append((178.5+xc+dx*scale,50-r*cos(t),r*sin(t)))
                    rings.append(row)
                a,b,c=rings
                faces.extend([a,c]+bridge(a,b)+bridge(b,c))
    return mesh('Diamond_Knurl',verts,faces,nickel,hub)
knurl()

# Two flat cheeks on a single-start screw. Coordinate t is rotation around +X.
PITCH=10
def screw():
    verts,faces,rows=[],[],[]
    for i in range(24):
        t=tau*i/24+pi/2
        row=[]
        section=[(53,15.8),(71,15.8)]
        for k in range(20):
            for u,r in [(0,15.8),(2.1,18.65),(6.2,18.65),(8.3,15.8)]:
                section.append((73+k*PITCH+u+PITCH*i/24,r))
        section.extend([(282,15.8),(284,15.4),(288,14),(292,11),(295,7),(296,3)])
        for x,r in section:
            row.append(len(verts))
            r=min(r,9/max(abs(sin(t)),.001))
            verts.append((x,50-r*cos(t),r*sin(t)))
        rows.append(row)
    for j in range(len(rows[0])):
        ring=[row[j] for row in rows]
        if j:faces+=bridge(prev,ring)
        if j in (0,len(rows[0])-1):faces.append(ring)
        prev=ring
    return mesh('Threaded_Shaft',verts,faces,steel,(62,50,0))
shaft=screw()

for sign in (1,-1):
    side='Front' if sign==1 else 'Rear'
    def part(name,poly,a,b,mat,edge,org=(95,120,0)):
        o=solid(name+'_'+side,poly,sign*a,sign*b,mat,org)
        bevel(o,edge,2)
        polish(o)
        return o
    for j,(a,b) in enumerate(slots):
        part('SlotBed'+str(j),capsule(a,b,5.85),20.5,21,shadow,.15)
        part('Inlay'+str(j),capsule(a,b,4.08),20.8,22.1,nickel,.51)
    plate=[(78,71),(87,71),(98,70),(106,68),(115,64),(108,83),(109,138),(84,138)]
    part('Gasket',plate,22.6,23.6,shadow,.4)
    part('Reinforcement',plate,23.45,25.6,nickel,.92)
    rim=part('Guide',capsule((64,50),(280,50),13.65),8.6,11.65,cut,1,(62,50,0))
    rim.modifiers.clear()
    boolean(rim,solid('Dado',capsule((65,50),(280,50),8.4),sign*9.75,sign*13,steel))
    bevel(rim,.82,2)
    polish(rim)
    part('Flute',capsule((65,50),(280,50),8.28),9.5,9.88,steel,.13,(62,50,0))
    seat=lathe('Seat_'+side,[(sign*u,r) for u,r in [(25.5,7.8),(26.1,7.8),(26.35,7.3)]],shadow,(95,122,0),32,False,'Z')
    polish(seat)
    pin=lathe('Rivet_'+('Front' if sign==1 else 'Rear'),[(sign*u,r) for u,r in [(26,6.85),(26.9,6.85),(28.4,5.7),(29.1,3)]],nickel,(95,122,0),32,False,'Z')
    polish(pin)

# OUTPUT
parts=list(scene.objects)
def group(o):
    if o.name.startswith(('Tooth_Land_','Guide_','Flute_','Threaded','Adjustable')):return 'Slide'
    if o.name.startswith(('Adjustment','Diamond')):return 'Dial'
    return 'Root'

def verify():
    from mathutils.bvhtree import BVHTree
    dg=bpy.context.evaluated_depsgraph_get()
    data={}
    def tree(o,offset=0):
        v,f=data[o]
        return BVHTree.FromPolygons([p+Vector((offset*S,0,0)) for p in v],f,all_triangles=True)
    for o in parts:
        bm=bmesh.new()
        bm.from_mesh(o.evaluated_get(dg).data)
        assert all(e.is_manifold for e in bm.edges) and bm.calc_volume()>0,o.name
        bm.transform(o.matrix_world)
        bmesh.ops.triangulate(bm,faces=bm.faces[:])
        bm.verts.index_update()
        bm.faces.index_update()
        data[o]=([v.co.copy() for v in bm.verts],[[v.index for v in f.verts] for f in bm.faces])
        selfhits=tree(o).overlap(tree(o))
        bad=[(i,j) for i,j in selfhits if i<j and not set(data[o][1][i])&set(data[o][1][j])]
        if bad:print('Self intersection',o.name,len(bad),bad[:2])
        assert not bad,o.name
        bm.free()
    static={o:tree(o) for o in parts if group(o)!='Slide'}
    hits=set()
    for shift in range(-32,17):
        for o in parts:
            if group(o)!='Slide':continue
            b=tree(o,shift)
            for other,t in static.items():
                if b.overlap(t):hits.add((o.name,other.name,shift))
    print('Motion contacts',len(hits),sorted(hits)[:12])
    assert not hits

verify()
if draft:
    bpy.ops.export_scene.gltf(filepath=str(work/'draft.glb'),export_apply=True)
    raise SystemExit(0)

# Rigid bone parents retain editability without skin weights.
arm=bpy.data.armatures.new('Stillson')
rig=bpy.data.objects.new('Stillson',arm)
scene.collection.objects.link(rig)
focus(rig)
bpy.ops.object.mode_set(mode='EDIT')
for name,origin in [('Root',(445,122,0)),('Slide',(50,50,0)),('Dial',hub)]:
    bone=arm.edit_bones.new(name)
    bone.head=pt(*origin)
    bone.tail=bone.head+Vector((.022,0,0))
    bone.align_roll(Vector((0,0,1)))
    if name!='Root':bone.parent=arm.edit_bones['Root']
bpy.ops.object.mode_set(mode='OBJECT')
arm.display_type='STICK'
bpy.context.view_layer.update()
for o in parts:
    world=o.matrix_world.copy()
    o.parent=rig
    o.parent_type='BONE'
    o.parent_bone=group(o)
    bpy.context.view_layer.update()
    o.matrix_world=world
for name,x,y in [('Grip_Primary',445,122),('Grip_Secondary',287,119),('Belt',585,121.5)]:
    o=bpy.data.objects.new(name,None)
    scene.collection.objects.link(o)
    o.empty_display_type='ARROWS'
    o.empty_display_size=.018
    o.parent=rig
    o.location=pt(x,y)
slide=rig.pose.bones['Slide']
dial=rig.pose.bones['Dial']
dial.rotation_mode='QUATERNION'
rig.animation_data_create()
for clip,n in [('Open',60),('Close',60),('AdjustmentLoop',120)]:
    action=bpy.data.actions.new(clip)
    action.use_fake_user=True
    rig.animation_data.action=action
    prev=None
    for i in range(n+1):
        amount=.5-.5*cos(i*pi/60)
        if clip=='Close':amount=1-amount
        shift=16-48*amount
        slide.location=(0,shift*S,0)
        slide.keyframe_insert('location',frame=i,group='Slide')
        q=Matrix.Rotation(-tau*shift/PITCH,3,'Y').to_quaternion()
        if prev:q.make_compatible(prev)
        dial.rotation_quaternion=q
        dial.keyframe_insert('rotation_quaternion',frame=i,group='Dial')
        prev=q
    rig.animation_data.action=None
    slide.matrix_basis=dial.matrix_basis=Matrix.Identity(4)
bpy.context.view_layer.update()
scene.frame_start=0
scene.frame_end=119
focus(rig)
for area in bpy.context.screen.areas:
    if area.type!='VIEW_3D':continue
    view=area.spaces.active
    view.overlay.show_overlays=False
    view.shading.color_type='MATERIAL'
    view.shading.show_cavity=True
    view.clip_start=.001
    view.region_3d.view_location=pt(318,76)
    view.region_3d.view_rotation=Euler((radians(72),0,radians(20))).to_quaternion()
    view.region_3d.view_perspective='ORTHO'
    view.region_3d.view_distance=.44
with tempfile.TemporaryDirectory(dir='/tmp' if Path('/tmp').exists() else None) as tmp:
    tmp=Path(tmp)
    options=dict(export_apply=True,export_format='GLB',export_animation_mode='ACTIONS',export_force_sampling=True,export_yup=True)
    bpy.ops.export_scene.gltf(filepath=str(tmp/'model.glb'),**options)
    import subprocess
    subprocess.run(['node',str(base/'src/compress.js'),str(tmp)],cwd=base,check=True)
    bpy.ops.export_scene.fbx(filepath=str(tmp/'Stillson.fbx'),axis_forward='-Z',axis_up='Y',use_mesh_modifiers=True,add_leaf_bones=False,
        bake_anim=True,bake_anim_use_nla_strips=False,bake_anim_use_all_actions=True,bake_anim_simplify_factor=0,path_mode='STRIP')
    rig.animation_data.action=bpy.data.actions['AdjustmentLoop']
    scene.frame_set(24)
    bpy.ops.wm.save_as_mainfile(filepath=str(tmp/'Stillson.blend'))
    for f in tmp.iterdir():
        if f.suffix in ('.glb','.fbx','.blend'):shutil.copyfile(f,base/('blender' if f.suffix=='.blend' else 'assets')/f.name)
