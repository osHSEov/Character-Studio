# Optimize an existing GLB

```text
Audit the attached GLB in a separate workspace. Record file size, triangle counts, draw calls if measurable, materials, texture dimensions, joints and clips. Render a baseline in the viewer. Optimize the largest bottleneck first. Aim for a 30% smaller download without making faces, silhouettes or motion visibly worse.

Keep a standard GLB for compatibility. For a compressed variant, supply decoder requirements and verify it in the target viewer. Compare both at identical camera, lighting and animation time. Reject changes that damage the model. Report actual differences and any unmet targets. Do not overwrite the supplied file. Local tools only.
```
