from math import sin, cos, pi, tau, radians
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).parent))
import bpy
from mathutils import Vector
from kit import *

bpy.ops.wm.read_factory_settings(use_empty=True)
# Saddle bags for the hatchling. The origin sits on her spine.
for s in (-1, 1):
    block((s*0.2, -0.08, 0), (0.12, 0.19, 0.24), leather, bevel=0.035)
    block((s*0.215, -0.01, 0), (0.125, 0.07, 0.25), 'a34d29', bevel=0.02)
    ball((s*0.282, -0.04, 0), (0.016, 0.024, 0.024), gold, 8)
tube([(-0.17, 0, 0), (-0.09, 0.055, 0), (0.09, 0.055, 0), (0.17, 0, 0)], 0.022, trim, 8)
finish('harness')
export('harness.glb')
