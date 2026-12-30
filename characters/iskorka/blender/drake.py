"""Build Iskorka: one continuous skinned body with a full skeleton. Run in Blender, in background.

Every bone rests pointing straight up, so the game can drive it with plain rotations:
x nods, y turns, z leans. Weights come from the distance to each limb segment.
"""
from math import sin, cos, pi, tau, exp
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).parent))
import bpy
import bmesh
from mathutils import Vector
import kit
from kit import *

bpy.ops.wm.read_factory_settings(use_empty=True)
S = (-1, 1)
tail_points = [Vector((0, 0.43 + 0.012*i*i, -0.43 - 0.155*i)) for i in range(8)]
# name: (parent, head, end of the limb it controls)
bones = {
    'root': (None, (0, 0, 0), None),
    'hips': ('root', (0, 0.44, -0.26), (0, 0.45, -0.06)),
    'chest': ('hips', (0, 0.47, 0.0), (0, 0.54, 0.22)),
    'neck': ('chest', (0, 0.58, 0.24), (0, 0.78, 0.33)),
    'head': ('neck', (0, 0.83, 0.33), (0, 0.98, 0.42)),
    'jaw': ('head', (0, 0.83, 0.42), None),
    'horns': ('head', (0, 1.16, 0.26), None),
}
for s in S:
    n = 'R' if s > 0 else 'L'
    bones |= {
        'eye'+n: ('head', (s*0.196, 0.975, 0.555), None),
        'lid'+n: ('head', (s*0.196, 0.975, 0.555), None),
        'ear'+n: ('head', (s*0.27, 1.06, 0.27), None),
        'earTip'+n: ('ear'+n, (s*0.46, 1.24, 0.16), None),
        'wing'+n: ('chest', (s*0.15, 0.67, 0.06), None),
        'wingMid'+n: ('wing'+n, (s*0.37, 0.90, -0.10), None),
        'wingTip'+n: ('wingMid'+n, (s*0.62, 0.86, -0.36), None),
        'armA'+n: ('chest', (s*0.185, 0.47, 0.2), (s*0.215, 0.27, 0.15)),
        'armB'+n: ('armA'+n, (s*0.215, 0.27, 0.15), (s*0.215, 0.1, 0.2)),
        'armC'+n: ('armB'+n, (s*0.215, 0.1, 0.2), (s*0.215, 0.055, 0.28)),
        'legA'+n: ('hips', (s*0.19, 0.44, -0.3), (s*0.245, 0.27, -0.2)),
        'legB'+n: ('legA'+n, (s*0.245, 0.27, -0.2), (s*0.23, 0.1, -0.31)),
        'legC'+n: ('legB'+n, (s*0.23, 0.1, -0.31), (s*0.23, 0.055, -0.22)),
    }
for i in range(7):
    bones[f'tail{i}'] = ('hips' if i == 0 else f'tail{i-1}', tail_points[i], tail_points[i+1])


def swap(p):
    return Vector((p[0], -p[2], p[1]))


# --- Flesh: overlapping volumes fused by a voxel remesh, then relaxed.
def volume(p, scale):
    ball(p, scale, charcoal, 20)


volume((0, 0.45, -0.24), (0.245, 0.235, 0.27))
volume((0, 0.45, -0.03), (0.235, 0.225, 0.27))
volume((0, 0.49, 0.17), (0.235, 0.25, 0.225))
tube([(0, 0.52, 0.2), (0, 0.67, 0.3), (0, 0.84, 0.34)], [0.18, 0.145, 0.16], charcoal, 16)
volume((0, 0.975, 0.35), (0.315, 0.265, 0.285))
volume((0, 0.89, 0.52), (0.225, 0.145, 0.2))
volume((0, 0.895, 0.66), (0.165, 0.105, 0.115))
for s in S:
    volume((s*0.205, 0.905, 0.42), (0.14, 0.13, 0.16))
    volume((s*0.075, 0.955, 0.715), (0.06, 0.047, 0.055))
    tube([(s*0.325, 1.055, 0.4), (s*0.23, 1.145, 0.5), (s*0.12, 1.15, 0.53)], [0.028, 0.034, 0.018], charcoal, 10)
    volume((s*0.15, 0.48, 0.17), (0.13, 0.16, 0.14))
    tube([(s*0.185, 0.47, 0.2), (s*0.215, 0.27, 0.15), (s*0.215, 0.1, 0.2)], [0.105, 0.078, 0.07], charcoal, 12)
    volume((s*0.215, 0.068, 0.245), (0.095, 0.066, 0.12))
    volume((s*0.175, 0.4, -0.27), (0.145, 0.185, 0.18))
    tube([(s*0.2, 0.4, -0.28), (s*0.245, 0.27, -0.2), (s*0.23, 0.1, -0.31)], [0.13, 0.095, 0.072], charcoal, 12)
    volume((s*0.23, 0.068, -0.265), (0.1, 0.066, 0.13))
    # Three toe pads per paw, so the claws grow out of toes instead of a mitten.
    for x0, z0 in ((0.215, 0.318), (0.23, -0.182)):
        for d in (-0.052, 0, 0.052):
            volume((s*x0 + d, 0.046, z0 - abs(d)*0.35), (0.029, 0.04, 0.042))
tube([(0, 0.44, -0.34), *tail_points[1:]], [0.17, 0.135, 0.112, 0.092, 0.075, 0.06, 0.048, 0.037], charcoal, 14)
finish('Body')
body = bpy.data.objects['Body']
bpy.context.view_layer.objects.active = body
body.select_set(True)
for kind, values in [('REMESH', dict(mode='VOXEL', voxel_size=0.0165)), ('SMOOTH', dict(factor=0.6, iterations=7)),
                     ('DECIMATE', dict(ratio=0.2))]:
    m = body.modifiers.new(kind, kind)
    for k, v in values.items():
        setattr(m, k, v)
    bpy.ops.object.modifier_apply(modifier=m.name)


def mix(a, b, t):
    t = max(0, min(1, t))
    return [x + (y-x)*t for x, y in zip(a, b)]


def rgb(c):
    return [(int(c[i:i+2], 16)/255)**2.2 for i in (0, 2, 4)]


def smoothstep(a, b, x):
    t = max(0, min(1, (x-a)/(b-a)))
    return t*t*(3-2*t)


def segment(p, a, b):
    ab = b-a
    t = max(0, min(1, (p-a).dot(ab)/max(1e-9, ab.dot(ab))))
    return (p-a-ab*t).length


limbs = {k: (Vector(v[1]), Vector(v[2])) for k, v in bones.items() if v[2] is not None}


def weights(p):
    found = []
    for name, (a, b) in limbs.items():
        side = name[-1] if name[:3] in ('arm', 'leg') else ''
        if (side == 'L' and p.x > 0.02) or (side == 'R' and p.x < -0.02):
            continue
        d = segment(p, a, b)
        # Thick parts own more of the surface around them.
        reach = {'head': 0.3, 'hips': 0.2, 'chest': 0.22, 'neck': 0.14}.get(name, 0.085 if side else 0.11)
        if name[:4] in ('armA', 'legA'):
            reach = 0.1
        found.append((max(1e-4, d/reach)**-5, name))
    if p.y > 0.8 and p.z > 0.12:
        return [(1.0, 'head')]
    found.sort(reverse=True)
    found = found[:4]
    total = sum(w for w, _ in found)
    return [(w/total, n) for w, n in found if w/total > 0.02]


mesh = body.data
color = mesh.color_attributes.get('Color') or mesh.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
mesh.color_attributes.active_color = color
for f in mesh.polygons:
    f.use_smooth = True
night, plum, ember, hot = rgb('1d1a2c'), rgb('3b3150'), rgb('c8692f'), rgb('ffb04a')
for v, c in zip(mesh.vertices, color.data):
    p = Vector((v.co.x, v.co.z, -v.co.y))
    nrm = Vector((v.normal.x, v.normal.z, -v.normal.y))
    tone = mix(night, plum, 0.35 + 0.5*nrm.y + 0.22*sin(p.z*31)*sin(p.x*27 + p.y*22))
    # Warm belly and throat, hottest where the ember sits.
    front = smoothstep(0.1, 0.75, -nrm.y*0.75 + nrm.z*0.62) * smoothstep(0.2, 0.07, abs(p.x))
    if 0.3 < p.y < 0.86 and p.z > -0.45:
        tone = mix(tone, ember, front)
        tone = mix(tone, hot, front*exp(-((p.y-0.66)**2 + (p.z-0.36)**2)*38))
    # Deeper indigo down the spine, a little violet on the flanks.
    ridge = smoothstep(0.16, 0.02, abs(p.x)) * smoothstep(0.25, 0.85, nrm.y) * smoothstep(0.75, 0.6, p.y + 0.3*max(0, p.z - 0.3))
    tone = mix(tone, rgb('16132e'), 0.55*ridge)
    tone = mix(tone, rgb('4b3566'), 0.3*smoothstep(0.35, 0.95, abs(nrm.x))*smoothstep(0.75, 0.5, p.y))
    # Soft blush under the eyes.
    for sx in S:
        tone = mix(tone, rgb('9c4f6e'), 0.42*exp(-((p.x - sx*0.215)**2*90 + (p.y - 0.865)**2*160 + (p.z - 0.5)**2*60)))
    # Muzzle fades to a softer mask.
    tone = mix(tone, rgb('564a63'), smoothstep(0.56, 0.75, p.z)*0.55)
    if p.y < 0.1:
        tone = mix(tone, rgb('4c3a4a'), 0.6)
    c.color = (*tone, 1)

parts = [(body, None)]

from mathutils.bvhtree import BVHTree
hull = BVHTree.FromObject(body, bpy.context.evaluated_depsgraph_get())


def surface(origin, direction):
    """First hit on the fused body from an inner point, as (point, normal) in +Y up space."""
    o, d = swap(Vector(origin)), swap(Vector(direction).normalized())
    hit, nrm, _, _ = hull.ray_cast(o, d)
    if hit is None:
        raise ValueError(f'No surface from {origin} along {direction}')
    back = lambda v: Vector((v.x, v.z, -v.y))
    nrm = back(nrm)
    if nrm.dot(Vector(direction)) < 0:
        nrm = -nrm
    return back(hit), nrm.normalized()


def frame(n, up=Vector((0, 1, 0))):
    u = (up - n*up.dot(n))
    u = u.normalized() if u.length > 1e-4 else Vector((0, 0, 1))
    return n.cross(u).normalized(), u


def star(c, n, r_out, r_in, ink, core, lift=0.004, bulge=0.006, up=Vector((0, 1, 0)), spin=0.0):
    """Four-point star lying on the skin: the house mark of the mint, on the brow and along the flanks."""
    side, top = frame(n, up)
    c = c + n*lift
    ring = []
    for i in range(8):
        a = spin + tau*i/8
        r = r_out if i % 2 == 0 else r_in
        ring.append(kit.vertex(c + (side*cos(a) + top*sin(a))*r, ink))
    front = kit.vertex(c + n*bulge, core)
    back = kit.vertex(c - n*0.006, ink)
    for i in range(8):
        kit.face((front, ring[i], ring[(i+1) % 8]))
        kit.face((back, ring[(i+1) % 8], ring[i]))


def blend(a, b, t):
    return ''.join(f'{int(int(a[i:i+2], 16) + (int(b[i:i+2], 16) - int(a[i:i+2], 16))*t):02x}' for i in (0, 2, 4))


def plate(c, n, along, w, l, h, core, rim):
    """Soft shield scale. The trailing edge lifts a little so overlapping plates read as rows."""
    side = n.cross(along).normalized()
    along = side.cross(n).normalized()
    rows = []
    for i in range(5):
        lat = (i/4)*pi/2
        row = []
        for k in range(12):
            a = tau*k/12
            x, y = cos(a)*sin(lat), sin(a)*sin(lat)
            lift = 0.012*max(0, y)*sin(lat)
            q = c + side*(w*x) + along*(l*y) + n*(h*cos(lat) + lift - 0.004)
            row.append(kit.vertex(q, blend(core, rim, (i/4)**1.5)))
        rows.append(row)
    kit.rings(rows, True, False)
    center = kit.vertex(c + n*(h - 0.003), core)
    for k in range(12):
        kit.face((center, rows[0][k], rows[0][(k+1) % 12]), True)
    rim_ = rows[-1]
    base = kit.vertex(c - n*0.01, rim)
    for k in range(12):
        kit.face((base, rim_[(k+1) % 12], rim_[k]), True)


def rigid(name, owner):
    """Finish the pending mesh. `owner` names a bone or maps a point to weights."""
    finish(name)
    parts.append((bpy.data.objects[name], owner))


# --- Jaw, teeth and tongue live inside the muzzle and show when the mouth opens.
rows = []
for x, y, z, w in [(0, 0.825, 0.44, 0.16), (0, 0.812, 0.56, 0.158), (0, 0.818, 0.67, 0.118), (0, 0.836, 0.725, 0.05)]:
    rows.append([kit.vertex((x + w*cos(a), y + (0.034 if sin(a) > 0 else 0.045)*sin(a), z), '352b40' if sin(a) < 0.3 else '7c3038')
                 for a in [tau*i/16 for i in range(16)]])
kit.rings(rows)
ball((0, 0.838, 0.59), (0.065, 0.016, 0.1), 'e0675e', 10)
for s in S:
    tube([(s*0.083, 0.838, 0.675), (s*0.087, 0.88, 0.688)], [0.013, 0.002], 'fff3d6', 6)
rigid('Jaw', 'jaw')

# --- Eyes with a gaze of their own, and shells for blinking.
for s in S:
    n = 'R' if s > 0 else 'L'
    c = Vector((s*0.196, 0.975, 0.555))
    look = Vector((s*0.36, 0.06, 0.93)).normalized()
    ball(c, (0.125, 0.139, 0.11), '171024', 22)
    u = Vector((0, 1, 0)).cross(look).normalized()
    v = look.cross(u)
    def disc(r, lift, ink, inner=None, offset=(0, 0), squash=1.0):
        center = kit.vertex(c + look*(0.124+lift) + u*offset[0] + v*offset[1], inner or ink)
        ring = []
        for i in range(24):
            a = tau*i/24
            q = u*(r*squash*cos(a)) + v*(r*1.12*sin(a))
            bend = (q.length_squared)*3.4
            ring.append(kit.vertex(c + look*(0.124+lift-bend) + q + u*offset[0] + v*offset[1], ink))
        for i in range(24):
            kit.face((center, ring[i], ring[(i+1) % 24]), True)
    disc(0.098, 0.0, '064346', '0b8f86')
    disc(0.084, 0.0015, '0c9d92', '7dffe2')
    disc(0.056, 0.006, '0a0716', squash=0.74)
    disc(0.024, 0.014, 'fffbe6', offset=(-0.028, 0.038))
    disc(0.011, 0.014, 'd9fff4', offset=(0.03, -0.034))
    rigid('Eye'+n, 'eye'+n)
    # Upper shell. Tucked behind the brow at rest, rotates down over the eye.
    rows = []
    for i in range(8):
        lat = (i/7)*pi*0.56
        rows.append([kit.vertex(c + Vector((0.139*cos(a)*sin(max(0.02, lat)), 0.151*cos(lat), 0.139*sin(a)*sin(max(0.02, lat)))),
                                '2c2540' if i < 6 else 'b06a3c') for a in [tau*j/22 for j in range(22)]])
    kit.rings(rows, True, False)
    rigid('Lid'+n, 'lid'+n)

# --- Ear fins: pleated fans on five gold ribs, scalloped between the ribs, lit through from behind.
for s in S:
    n = 'R' if s > 0 else 'L'
    root = Vector((s*0.25, 1.04, 0.28))
    tips = [Vector((s*0.36, 1.43, 0.22)), Vector((s*0.55, 1.38, 0.12)), Vector((s*0.69, 1.23, 0.05)),
            Vector((s*0.69, 1.05, 0.03)), Vector((s*0.55, 0.92, 0.07))]
    # Fan plane normal, used for the accordion pleat and the two skins.
    normal = (tips[0]-root).cross(tips[-1]-root).normalized()
    ramp = [(0.0, '8f3f22'), (0.3, 'd8783a'), (0.72, 'f0a24c'), (1.0, 'ffc872')]
    def shade(r, a):
        for (r0, c0), (r1, c1) in zip(ramp, ramp[1:]):
            if r <= r1:
                t = (r-r0)/(r1-r0)
                break
        a0 = [int(c0[i:i+2], 16) for i in (0, 2, 4)]; a1 = [int(c1[i:i+2], 16) for i in (0, 2, 4)]
        k = 1 - 0.14*(1-sin(pi*a))  # a touch darker beside each rib
        return ''.join(f'{max(0, min(255, int((x + (y-x)*t)*k))):02x}' for x, y in zip(a0, a1))
    R, A = 6, 6
    for j in range(4):
        a, b = tips[j], tips[j+1]
        fold = 0.035*(1 if j % 2 else -1)
        for skin in (0.006, -0.006):
            grid = []
            for i in range(R+1):
                r = i/R
                row = []
                for k in range(A+1):
                    t = k/A
                    edge = a.lerp(b, t)
                    out = (edge - root)
                    # Rounded scallop beyond the chord between two rib tips.
                    edge = edge + out.normalized()*0.07*sin(pi*t)*(1 - 0.35*abs(j-1.5)/1.5)
                    q = root.lerp(edge, r) + normal*(fold*sin(pi*t)*r + skin)
                    row.append(kit.vertex(q, shade(r, t)))
                grid.append(row)
            for i in range(R):
                for k in range(A):
                    kit.face((grid[i][k], grid[i+1][k], grid[i+1][k+1], grid[i][k+1]), True)
    for t in tips:
        tube([root, root.lerp(t, 0.5) + normal*0.012, t + (t-root).normalized()*0.02], [0.038, 0.026, 0.011], 'd8963c', 7)
    ball(root, (0.064, 0.064, 0.054), copper, 12)
    rigid('Ear'+n, lambda p, n=n, root=root: [(1-smoothstep(0.16, 0.36, (p-root).length), 'ear'+n),
                                              (smoothstep(0.16, 0.36, (p-root).length), 'earTip'+n)])

# --- Wings: a folded hand with a translucent web.
for s in S:
    n = 'R' if s > 0 else 'L'
    A = Vector(bones['wing'+n][1]); B = Vector(bones['wingMid'+n][1]); C = Vector(bones['wingTip'+n][1])
    ends = [C + Vector((s*0.23, -0.07, -0.27)), Vector((s*0.64, 0.56, -0.56)), Vector((s*0.42, 0.43, -0.52)), Vector((s*0.2, 0.46, -0.33))]
    ends = [A + (e - A)*1.12 for e in ends]
    tube([A, (A+B)/2 + Vector((0, 0.02, 0)), B], [0.048, 0.036, 0.034], bronze, 8)
    tube([B, (B+C)/2 + Vector((0, 0.025, 0)), C, ends[0]], [0.034, 0.022, 0.018, 0.004], bronze, 8)
    ball(B, (0.041, 0.041, 0.041), gold, 10)
    tube([B, B + Vector((s*0.015, 0.1, 0.04))], [0.02, 0.002], 'ffe2a0', 6)
    joints = [C, B, B, A]
    for e, j in zip(ends[1:3], (B, B)):
        tube([j, (j+e)/2 + Vector((0, 0.03, 0)), e], [0.02, 0.013, 0.003], gold, 6)
    web = [(C, ends[0], ends[1], B), (B, ends[1], ends[2], B), (B, ends[2], ends[3], A)]
    for (p, a, b, q), tone in zip(web, ('c9542c', 'a8402a', '8a2f2c')):
        grid = []
        for i in range(5):
            row = []
            for k in range(5):
                f, g = i/4, k/4
                top = p.lerp(q, g)
                low = a.lerp(b, g)
                # Scalloped trailing edge.
                low = low.lerp(top, 0.16*sin(pi*g))
                pt = top.lerp(low, f) + Vector((0, -0.035*sin(pi*g)*sin(pi*f), 0))
                row.append(kit.vertex(pt, 'ff9a55' if i == 4 else tone))
            grid.append(row)
        for i in range(4):
            for k in range(4):
                kit.face((grid[i][k], grid[i+1][k], grid[i+1][k+1], grid[i][k+1]), True)

    def wing(p, n=n, s=s):
        out_ = abs(p.x)
        mid = smoothstep(0.26, 0.44, out_)
        tip = smoothstep(0.56, 0.7, out_)
        return [(1-mid, 'wing'+n), (mid*(1-tip), 'wingMid'+n), (mid*tip, 'wingTip'+n)]
    rigid('Wing'+n, wing)

# --- Horns, crest and cheek scales.
for s in S:
    tube([(s*0.13, 1.17, 0.28), (s*0.175, 1.3, 0.2), (s*0.2, 1.385, 0.07), (s*0.19, 1.44, -0.06)],
         [0.052, 0.042, 0.026, 0.003], 'e6b877', 10)
    for t, r in ((0.35, 0.047), (0.7, 0.041)):
        loop((s*(0.13+0.045*t), 1.17+0.13*t, 0.28-0.08*t), r, 0.008, bronze, Vector((s*0.3, 0.83, -0.45)).normalized(), 10)
rigid('Horns', 'horns')
brow, brow_n = surface((0, 1.06, 0.35), (0, 0.62, 0.78))
star(brow, brow_n, 0.072, 0.024, 'e9a644', 'fff0b8', lift=0.006, bulge=0.014)
for s in S:
    for j in range(3):
        ball((s*(0.3-0.02*j), 0.9-j*0.035, 0.47-j*0.055), (0.02, 0.022, 0.018), gold, 8)
    ball((s*0.052, 0.965, 0.765), (0.019, 0.013, 0.01), '07050d', 8)
rigid('Mask', 'head')
# Dorsal plates ride the spine and the tail.
spine = [((0, 0.725, 0.13), 'chest', 0.1), ((0, 0.715, -0.01), 'chest', 0.11), ((0, 0.69, -0.15), 'hips', 0.1), ((0, 0.655, -0.28), 'hips', 0.09)]
# Two soft plates on the back of the head and the nape carry the dorsal row up to the crown.
for origin, d, owner, h in [((0, 0.99, 0.33), (0, 0.55, -1), 'head', 0.075), ((0, 0.74, 0.3), (0, 0.35, -1), 'neck', 0.07)]:
    c, _ = surface(origin, d)
    spine.insert(0, ((0, c.y + 0.035, c.z + 0.01), owner, h))
for i in range(6):
    p = tail_points[i]
    spine.append(((0, p.y + 0.145 - i*0.017, p.z - 0.05), f'tail{i}', 0.08 - i*0.007))
for k, (p, owner, h) in enumerate(spine):
    x, y, z = p
    fin([(0, y-0.035, z+h*0.75), (0.034, y-0.02, z), (0, y-0.03, z-h*0.7), (-0.034, y-0.02, z)], bronze, None, 0.0)
    for s in S:
        ids = [kit.vertex(q, c) for q, c in [((s*0.034, y-0.03, z), bronze), ((0, y-0.04, z+h*0.8), copper),
                                              ((0, y+h, z-h*0.45), 'ffc46e'), ((0, y-0.04, z-h*0.8), bronze)]]
        kit.face((ids[0], ids[1], ids[2])); kit.face((ids[0], ids[2], ids[3]))
    rigid(f'Plate{k}', owner)
# Belly: overlapping amber plates from the throat to the hind legs.
belly = [((0, 0.76, 0.33), (0, -0.3, 1)), ((0, 0.69, 0.3), (0, -0.4, 1)), ((0, 0.62, 0.26), (0, -0.55, 1)),
         ((0, 0.55, 0.21), (0, -0.75, 0.8)), ((0, 0.5, 0.14), (0, -1, 0.5)), ((0, 0.47, 0.05), (0, -1, 0.15)),
         ((0, 0.46, -0.05), (0, -1, 0)), ((0, 0.46, -0.15), (0, -1, -0.05)), ((0, 0.46, -0.25), (0, -1, -0.12))]
hits = [surface(o, d) for o, d in belly]
for i, (c, nrm) in enumerate(hits):
    a = hits[max(0, i-1)][0]; b = hits[min(len(hits)-1, i+1)][0]
    w = 0.07 + 0.06*smoothstep(0, 4, i) - 0.03*smoothstep(6, 8, i)
    plate(c, nrm, b - a, w, 0.058, 0.014, 'f5a548', 'c8662c')
rigid('Belly', None)
# Constellation marks: they wake as the hatchling grows.
for s in S:
    for (x, y, z), r, owner in [((0.222, 0.56, 0.13), 0.023, 'chest'), ((0.238, 0.49, 0.02), 0.029, 'chest'),
                               ((0.236, 0.53, -0.11), 0.021, 'hips'), ((0.262, 0.48, -0.25), 0.032, 'hips'),
                               ((0.236, 0.6, -0.24), 0.018, 'hips')]:
        at, nrm = surface((s*x*0.3, y, z), (s, 0, 0))
        star(at, nrm, r*1.75, r*0.5, '12e8d4', '9dfff2', spin=0.18*s)
        rigid(f'Mark{s}{int(z*100)}{int(y*100)}', owner)
    for i in range(5):
        p = tail_points[i+1]
        at, nrm = surface((0, p.y+0.01, p.z), (s, 0.25, 0))
        star(at, nrm, 0.027 - 0.002*i, 0.009, '12e8d4', '9dfff2')
        rigid(f'Dot{s}{i}', f'tail{i}')
# Claws
for s in S:
    for x0, z0, owner in [(0.215, 0.345, 'armC'), (0.23, -0.155, 'legC')]:
        for d in (-0.052, 0, 0.052):
            tube([(s*x0+d, 0.052, z0-0.015-abs(d)*0.35), (s*x0+d*1.15, 0.012, z0+0.034-abs(d)*0.3)], [0.021, 0.003], 'ffd79a', 7)
        rigid(f'Claw{owner}{s}', owner + ('R' if s > 0 else 'L'))
# The bell bud
p = tail_points[7]
lathe(p + Vector((0, -0.07, -0.05)), [(0, 0.078), (0.016, 0.081), (0.045, 0.062), (0.1, 0.049), (0.13, 0.026), (0.145, 0.004)], gold, 18)
loop(p + Vector((0, -0.062, -0.05)), 0.079, 0.009, 'ffe9ab', n=18)
ball(p + Vector((0, -0.075, -0.05)), (0.03, 0.03, 0.03), 'fff0b8', 10)
rigid('Bud', 'tail6')

# --- Skeleton and binding.
armature = bpy.data.armatures.new('Skeleton')
rig = bpy.data.objects.new('Skeleton', armature)
bpy.context.scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode='EDIT')
for name, (parent, head, _) in bones.items():
    b = armature.edit_bones.new(name)
    b.head = swap(head)
    b.tail = b.head + Vector((0, 0, 0.08))
    b.roll = 0
    if parent:
        b.parent = armature.edit_bones[parent]
bpy.ops.object.mode_set(mode='OBJECT')
for obj, owner in parts:
    groups = {}
    for v in obj.data.vertices:
        p = Vector((v.co.x, v.co.z, -v.co.y))
        row = weights(p) if owner is None else owner(p) if callable(owner) else [(1.0, owner)]
        for w, name in row:
            if w <= 0:
                continue
            g = groups.get(name) or groups.setdefault(name, obj.vertex_groups.new(name=name))
            g.add([v.index], w, 'REPLACE')
bpy.ops.object.select_all(action='DESELECT')
for obj, _ in parts:
    obj.select_set(True)
bpy.context.view_layer.objects.active = body
bpy.ops.object.join()
body.name = body.data.name = 'Iskorka'
body.parent = rig
body.modifiers.new('Skeleton', 'ARMATURE').object = rig
print('Iskorka', len(body.data.vertices), 'vertices', len(body.data.polygons), 'faces', len(bones), 'bones')
kit.export('drake.glb', export_skins=True, export_influence_nb=4)
