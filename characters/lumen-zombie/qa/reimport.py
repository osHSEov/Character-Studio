import bpy
from pathlib import Path
for name in ['zombie.glb','zombie.fbx']:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    file=str(Path('assets',name).resolve())
    if 'fbx' in name:bpy.ops.import_scene.fbx(filepath=file,use_image_search=False)
    else:bpy.ops.import_scene.gltf(filepath=file)
    print(name,[(a.name,len(a.bones)) for a in bpy.data.armatures],len(bpy.data.meshes),[a.name for a in bpy.data.actions],[(i.name,tuple(i.size)) for i in bpy.data.images])
    assert len(bpy.data.armatures[0].bones)==17
    assert len(bpy.data.actions)>=6
