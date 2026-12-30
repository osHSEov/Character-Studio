"""Shared mesh helpers for the Blender asset scripts. Points use +Y up and +Z forward."""
from math import sin, cos, pi, tau
from pathlib import Path
import bpy
import bmesh
from mathutils import Vector, Matrix

out = Path(__file__).resolve().parent.parent / 'assets'
out.mkdir(exist_ok=True, parents=True)
verts, faces, colors, smooth = [], [], [], []
Y = Vector((0, 1, 0))
X = Vector((1, 0, 0))
Z = Vector((0, 0, 1))
stone = '425064'
slate = '253246'
black = '171826'
gold = 'edaa47'
light = 'ffe292'
bronze = '9b562c'
copper = 'd77a40'
teal = '247679'
aqua = '51e3d1'
leather = '622f23'
cloak = 'ff9914'
trim = 'f7460c'
charcoal = '262237'
ash = '504661'


def vertex(p, c):
    verts.append((p[0], -p[2], p[1]))
    colors.append(tuple((int(c[i:i+2], 16) / 255) ** 2.2 for i in (0,2,4)) + (1,))
    return len(verts)-1


def face(ids, soft=False):
    faces.append(ids)
    smooth.append(soft)


def finish(name):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    for f, shading in zip(mesh.polygons, smooth):
        f.use_smooth = shading
    col = mesh.color_attributes.new(name='Color', type='FLOAT_COLOR', domain='POINT')
    for v, c in zip(col.data, colors):
        v.color = c
    mesh.color_attributes.active_color = col
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    for values in (verts, faces, colors, smooth):
        values.clear()


def rings(rows, soft=True, close=True):
    n = len(rows[0])
    for a,b in zip(rows, rows[1:]):
        for i in range(n):
            j = (i+1) % n
            face((a[i], b[i], b[j], a[j]), soft)
    if close:
        face(rows[0])
        face(rows[-1][::-1])


def lathe(p, profile, c, n=24, scale=(1,1,1), yaw=0, soft=True, warp=None):
    rows = []
    for h,r in profile:
        row = []
        for i in range(n):
            a = tau * i/n + yaw
            v = (r*cos(a)*scale[0], h*scale[1], r*sin(a)*scale[2])
            if warp:
                v = warp(*v, a)
            row.append(vertex(Vector(v) + Vector(p), c))
        rows.append(row)
    rings(rows,soft)


def ball(p, scale, c, n=14):
    k = n//2
    lathe(p, [(sin(a),cos(a)) for a in [pi*(i/k-0.5)*0.999 for i in range(k+1)]], c, n, scale)


def tube(path, radii, c, n=8, soft=True):
    rows = []
    points = list(map(Vector,path))
    prev = None
    for j, p in enumerate(points):
        axis = (points[min(j+1,len(points)-1)]-points[max(0,j-1)]).normalized()
        u = prev if prev is not None else (X if abs(axis.dot(X)) < 0.85 else Y)
        v = axis.cross(u).normalized()
        u = v.cross(axis).normalized()
        prev = u
        r = radii[j] if isinstance(radii,list) else radii
        rows.append([vertex(p + r*(cos(tau*i/n)*u+sin(tau*i/n)*v), c) for i in range(n)])
    rings(rows,soft)


def loop(p, r, width, c, axis=Y, n=24, ratio=1):
    u = Z if axis == X else X
    v = axis.cross(u)
    tube([Vector(p)+r*(cos(tau*i/n)*u+sin(tau*i/n)*ratio*v) for i in range(n+1)], width,c,6)


def block(p, size, c, yaw=0, bevel=0.03, tilt=0):
    w,h,d = (s/2 for s in size)
    b = min(w*0.5,h*0.5,d*0.5,bevel)
    matrix = Matrix.Rotation(yaw, 3, 'Y') @ Matrix.Rotation(tilt,3,'Z')
    rows = []
    for y,s in ((-h,b*0.65),(-h+b,0),(h-b,0),(h,b*0.65)):
        path = [(w-s,d-b),(w-b,d-s),(-w+b,d-s),(-w+s,d-b),(-w+s,-d+b),(-w+b,-d+s),(w-b,-d+s),(w-s,-d+b)]
        rows.append([vertex(Vector(p) + matrix @ Vector((x,y,z)),c) for x,z in path])
    rings(rows,False)


def fin(points, c, edge=None, bulge=0.03):
    pts = list(map(Vector, points))
    mid = sum(pts,Vector()) / len(pts)
    normal = (pts[1]-pts[0]).cross(pts[-1]-pts[0]).normalized()
    ids = [vertex(p,c) for p in pts]
    for sign in (-1,1):
        center = vertex(mid + sign*normal*bulge, c)
        for i,a in enumerate(ids):
            face((center, a, ids[(i+1)%len(ids)]))
    if edge:
        tube(points+[points[0]],0.012,edge,5)




def export(name, **options):
    """Write everything built so far and start again with an empty scene."""
    path = out / name
    bpy.ops.export_scene.gltf(filepath=str(path), export_format='GLB', export_attributes=True,
        export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_meshopt_compression_enable=False,
        export_normals=True, export_materials='NONE', export_yup=True, export_animations=False, **options)
    if name == 'drake.glb':
        bpy.ops.export_scene.gltf(filepath=str(out/'drake-meshopt.glb'), export_format='GLB',
            export_attributes=True, export_vertex_color='ACTIVE', export_all_vertex_colors=True,
            export_meshopt_compression_enable=True, export_normals=True, export_materials='NONE',
            export_yup=True, export_animations=False, **options)
        bpy.ops.wm.save_as_mainfile(filepath=str(out.parent/'blender'/'Iskorka.blend'))
    print(name, path.stat().st_size, 'bytes')
    bpy.ops.wm.read_factory_settings(use_empty=True)
