# Object production guide

Use this guide for architecture, furniture, tools, fictional weapons, wearables, props and machinery. Read the project rules and the asset’s private brief first. If a character uses the object, also consult the character’s import notes and inspect the actual attachment pose.

## 1. Define the asset in its scene

Identify the primary reference and the features that make the object recognizable. Record one scale anchor, the camera distance, the intended interaction and any unknowns. When dimensions are missing, state a reasonable assumption and keep it easy to revise. Example defaults are metres, GLB +Y up and +Z forward. Follow the target engine’s conventions where specified.

Decide whether the player sees the back, underside, interior or first-person view. Assign geometry to visible outlines and functional seams. Reserve fine scratches and repeated surface detail for materials. Check the silhouette at the smallest intended screen size.

## 2. Block out the fit before detailing

| Type | Origin and structure | Acceptance check |
|---|---|---|
| House or modular building | Put the origin on the foundation at a documented grid corner or centre. Separate roof, walls, openings and moving doors as needed. | Place a character proxy next to it. Check door height, steps, wall thickness, roof overhang, snapping and camera clearance. For a playable interior, walk through entrances and test collision. |
| Handheld tool or fictional weapon | Choose the primary grip as the attachment origin or add a named grip socket. Mark the support hand and stowed orientation when needed. | Fit a copy to the intended hand. Check finger clearance, wrist angle, reach, silhouette and clipping in idle, carry and use poses. Include a first-person view if relevant. |
| Wearable or carried item | Name the attachment bone and offset. Keep rigid pieces separate from deforming straps. | Inspect shoulders, elbows, hips and clothing in motion. Test both equipped and removed states. |
| Machinery or furniture | Keep a stable placement root. Give each moving child its own hinge or slide pivot. Separate collision proxies if requested. | Test the full range, stops, contact points and swept clearance. Open and close after reimport. |

For a static prop, a named transform hierarchy is usually sufficient. Add a rig only when animation or deformation requires it. If no target character or engine is available, label proxy-based checks clearly.

## 3. Build and finish

- Use editable Blender geometry with consistent units, deliberate bevel widths, clean normals and meaningful part names. Check mirrored pieces for flipped faces. Keep intentional openings and remove accidental internal faces.
- Test the blockout in context before polishing. Match the project’s proportions, surface response and lighting. Give materials distinct roughness and value. Place wear where the object contacts hands, weather or the ground.
- Choose vertex colours or UV textures to match the destination. Check texel density, seams, normal maps and texture colour space. Embed resources in the primary GLB.
- Keep the editable scene separate from the optimized export. Apply scale carefully around animated pivots. Use instancing, simplified geometry, collision meshes or LODs where the target benefits. Record measured triangles, material count and texture sizes.

## 4. Validate and deliver

Export assets/model.glb. Run the studio build, inspect the four saved angles, then capture an additional view in use. For buildings include an entrance or interior view. For equipment include a grip or attachment view. Inspect wireframe, shadows, backfaces, scale, pivots and material response. Compare at identical camera settings after fixes.

Reimport into a clean scene. Confirm hierarchy, dimensions, orientation, sockets and clips. Check the target engine where available. The web viewer alone cannot validate engine collision or a character’s grip. Record limitations and integration instructions in README.md. Include only approved models and previews in the package. Keep borrowed test rigs and reference sheets private.

## Optional image direction

Use only with approved references and the generation rules in AGENTS.md. Replace every bracketed field.

> Original [object] for [setting], designed for [use]. Preserve [silhouette landmarks], [scale anchor], [material boundaries] and [asymmetric features]. Show one complete [view] with the same lens, proportions and neutral lighting as the approved design. Clearly separate [functional parts]. Plain background, no labels, no watermark, no unrelated props.

Use one view per input unless the selected tool explicitly supports multiple views. Verify model geometry independently of concept images.
