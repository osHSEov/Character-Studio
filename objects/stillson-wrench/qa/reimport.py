"""Blender round-trip checks using animated world transforms."""
from pathlib import Path
import bpy
from mathutils import Vector
base=Path(__file__).resolve().parents[1]
for filename in ('model.glb','model-meshopt.glb','Stillson.fbx'):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    scene.render.fps=30
    f=str(base/'assets'/filename)
    if f.endswith('glb'):bpy.ops.import_scene.gltf(filepath=f)
    else:bpy.ops.import_scene.fbx(filepath=f,anim_offset=0)
    parts=list(scene.objects)
    meshes=[o for o in parts if o.type=='MESH' and o.name!='Icosphere']
    print(filename,len(meshes),len(bpy.data.materials),[a.name for a in bpy.data.actions])
    print('actors',[(o.name,o.type,o.animation_data.action.name if o.animation_data and o.animation_data.action else None) for o in parts if o.type!='MESH'])
    print('bounds',sum(len(o.data.polygons) for o in meshes),[(o.name,tuple(round(v,5) for v in o.matrix_world.translation)) for o in parts if o.name in ('Grip_Primary','Belt','Grip_Secondary','Adjustable_Jaw','Adjustment_Nut')])
    for a in bpy.data.actions:
        print(a.name,list(a.frame_range),[s.identifier for s in a.slots])
    print('palette',[(m.name,tuple(round(v,3) for v in m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value)) for m in bpy.data.materials if m.node_tree])
    import math
    assert len(bpy.data.materials)==6 and len(bpy.data.actions)==3
    tri=sum(len(p.vertices)-2 for o in meshes for p in o.data.polygons)
    print('Triangles',tri)
    assert len(meshes)==28 and tri==20596
    for m in bpy.data.materials:
        key=int(m.name[:2])-1
        col=m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value
        rgb=['e6090d','746f70','ccc6c1','989391','373236','d40407'][key]
        assert all(abs(col[i]-(int(rgb[2*i:2*i+2],16)/255)**2.2)<.005 for i in range(3)),m.name
    assert all(abs(v.normal.length-1)<.005 for o in meshes for v in o.data.vertices)
    obj=scene.objects
    rig=obj['Stillson']
    S=.45/637
    for name,x,z in [('Grip_Primary',0,0),('Grip_Secondary',-158,3),('Belt',140,.5)]:
        assert (obj[name].matrix_world.translation-Vector((x*S,0,z*S))).length<1e-5
    for a in bpy.data.actions:
        if rig.animation_data:
            for t in rig.animation_data.nla_tracks:t.mute=True
        rig.animation_data.action=a
        rig.animation_data.action_slot=a.slots[0]
        start,end=map(round,a.frame_range)
        prev=None
        turns=0
        for i in range(start,end+1):
            scene.frame_set(i)
            expected=.5-.5*math.cos((i-start)*math.pi/60)
            if a.name.endswith('Close'):expected=1-expected
            move=16-48*expected
            for name,x,z in [('Adjustable_Jaw',-395+move,72),('Threaded_Shaft',-383+move,72),('Adjustment_Nut',-266.5,72),('Diamond_Knurl',-266.5,72)]:
                w=obj[name].matrix_world
                assert (w.translation-Vector((x*S,0,z*S))).length<.00004,(a.name,name,i,w.translation)
            q=obj['Adjustment_Nut'].matrix_world.to_quaternion()
            if prev:
                step=q@prev.inverted()
                if step.w<0:step.negate()
                assert abs(step.y)+abs(step.z)<.0001
                turns+=2*math.atan2(step.x,step.w)/math.tau
            prev=q
            if i==start:initial=move
            assert abs(turns+(move-initial)/10)<.002,(a.name,i,turns,move)
        print('Verified',a.name,'net turns',round(turns,4))
