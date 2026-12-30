# AGENTS.md

This file is the single source of truth for agent behavior in this repository.

## Scope and routing

- Work inside Character Studio. Read docs/HANDOFF.md, inspect git status and preserve existing user work. Respond in the user's language unless asked otherwise. Write shared project instructions in English.
- For a character, read prompts/character.md and use `uv run studio.py new <id>`. Work in characters/<id>/.
- For architecture, equipment, weapons, vehicles and other props, read prompts/object.md and use `uv run studio.py new-object <id>`. Work in objects/<id>/.
- For a character with equipment, use both guides. Test the parts together, including attachment offsets and motion. Keep separate IDs for independently reusable assets. Skip scaffolding when editing an existing asset.
- Read references/<id>/BRIEF.md and the relevant look references. Check the current README, manifest and viewer before revising an existing asset. Ask only about critical gaps. State reasonable assumptions about scale, style and target use.
- The Last Mint rules under docs are historical. Treat Iskorka and Lumen as protected examples. Reuse techniques without imposing their designs on unrelated assets.
- One primary agent may edit the working tree. One agent may submit paid jobs. Keep early experiments in the asset's work/ folder and originals in references/<id>/. Retain the last accepted version until its replacement passes review.

## Environment and stack

- Use uv for Python utilities and Blender's interpreter for bpy. Use Blender in background mode with --factory-startup and --python-exit-code 1 for reproducible scripts. Work on copies when a generator overwrites hand-edited scenes.
- Use the shared Blender primitives and Three.js viewer where appropriate. Keep editable sources in blender/, runtime assets in assets/ and approved captures in preview/. Generated viewers must work offline with local resources.
- Iskorka demonstrates procedural motion in src/drake.ts. Lumen demonstrates baked clips, clothing and custom shading in src/ink.ts. Use the asset's anatomy and function to choose an approach.

## Git and File Hygiene

- No push, deploy or destructive Git operations.
- Commit only if explicitly asked.
- Keep generation scripts, small release assets, `package-lock.json` and `uv.lock` reproducible.
- Exclude private data, source renders and caches from Git.
- No credentials in client code or prompts.

## Implementation and verification

- Run `uv run studio.py build <id>` after export. Review the actual viewer and captures. Test in the target engine when available. Report untested integrations and any software rendering. Record hardware, resolution, scene, browser and backend for performance measurements.
- Run `uv run studio.py check` for existing assets and `uv run tools/smoke.py` after shared tooling changes. An explicitly targeted draft must fail if the GLB is missing.
- Complete the asset README with scale, orientation, materials, controls, attachments, animation and known limitations. Check distribution rights. Prepare the requested deliverables with `uv run studio.py pack <id>` and verify the extracted archive. Check for private data embedded in models or textures.
- Update docs/HANDOFF.md with verification, open issues and next steps. Preserve prior progress and avoid unrelated changes.

## Creative Tools and Capability Use

Start with local tools. If the user has connected Higgsfield and approved the required uploads and costs, consider it for the following tasks.

- Concept art
- Character design
- Character reference images
- Multi-view references
- Image-to-image refinement
- 3D asset generation
- Environmental assets
- Material references
- Texture generation
- UI illustration
- Icon generation
- VFX source textures
- Sound effects

Rules:

- Only use capabilities actually available to this account.
- Never assume that a model supports a particular output format or operation without verifying it.
- If a tool is unavailable, keep working locally.

## Spending Authorization and Higgsfield

- Default generation budget: **0 credits**.
- Read only account capabilities, balance and quotes as needed.
- No paid calls without explicit approval of the model, asset, quantity and total cap.
- An explicitly user-approved phase budget authorizes autonomous generation within the approved scope and total spending cap.
- An approved phase budget does not authorize unrelated assets, additional purchases, subscription changes or spending beyond the approved limit.
- Check `docs/ASSET_MANIFEST.json` before generating and check existing assets for suitable alternatives.
- Do not upload private files without consent.
- Never purchase credits or change subscription settings.
- Never exceed the authorized budget.
- No automatic paid retries.
- Never automatically retry a paid generation after an uncertain response or timeout.
- Always inspect existing job status first.
- Record actual costs where known and approved job IDs where available.
- Never record temporary signed links.

Before every paid generation:

1. Identify the asset being created.
2. Check existing assets for suitable alternatives.
3. Select the appropriate model.
4. Determine the expected credit cost.
5. Verify the remaining authorized budget.
6. Record the planned operation.
7. Execute only if the total cost remains within budget.
8. Record the result and actual cost where available.

If the cost cannot be determined reliably, do not submit the paid generation until clarified.

## Generation Limits

- Maximum 3 initial concept candidates per asset family.
- Maximum 3 paid generation attempts per individual asset unless additional attempts are explicitly authorized.
- No paid video generation unless explicitly authorized.
- No unnecessary upscaling.
- No redundant model comparisons.
- No paid generation for simple procedural geometry.
- No blind regeneration loops.

## Asset Production Philosophy

- Use generative AI where it provides meaningful artistic value.
- Use Blender for geometry requiring precise topology, consistent proportions, optimization and animation.
- Use shaders for dynamic materials, lighting and runtime VFX.
- Use procedural systems for repeated environmental elements.
- Use handcrafted TypeScript and CSS for interactive interfaces.
- Always preserve editable source assets.

## Artistic Direction and Consistency

- Follow the approved visual direction of the current brief.
- Study existing screenshots, assets, lighting, proportions, color palettes and camera composition before generating.
- Match assets that share a setting or must fit together.
- Maintain consistent:
  - Character proportions
  - Material response
  - Color relationships
  - Architectural language
  - Shape language
  - Surface detail
  - Lighting hierarchy
  - Visual density
  - Ornamentation
  - Iconography
- Create original characters and environments.
- Do not introduce recognizable copyrighted characters, copied game assets or replicated movie environments.
- All designs, names, models, sounds and UI must be original.

## Asset Management and Documentation

Maintain:

- `docs/ART_DIRECTION.md`
- `docs/ASSET_MANIFEST.json`
- Local `docs/GENERATION_LOG.json` for external jobs only. Initialize from `docs/GENERATION_LOG.example.json` when needed. Keep it out of Git.
- `docs/VISUAL_REVIEW.md`
- `docs/HANDOFF.md`

If existing equivalent files already exist, extend them rather than creating competing sources of truth.

For every generated asset, record:

- Asset ID
- Asset category
- Generation model
- Generation prompt
- Reference asset IDs
- Generation parameters
- Seed where available
- Job ID where available
- Estimated cost
- Actual cost where available
- Processing steps
- Source file location
- Optimized file location
- Integration status
- Acceptance status

## Security

- Never commit credentials, API keys, authentication tokens, browser cookies or signed generation URLs.
- Never embed generation credentials into browser code.
- Never upload the entire repository to external services.
- Only upload project-owned or explicitly approved reference assets required for the current task.
- Do not upload unrelated files, private information, source code, configuration files or environment variables.
- Keep all exported assets and viewers independent of Higgsfield.
- No credentials in client code or prompts.
- If a tool is unavailable, keep working locally.

## Quality Assurance

- Evaluate visual changes in the running viewer and their intended context.
- Standalone generated images are not sufficient evidence of successful implementation.
- Capture comparable before-and-after screenshots using identical camera positions, resolution, lighting, graphics settings and pose.
- Reject assets that:
  - Reduce readability at the target viewing distance
  - Break established visual identity
  - Introduce obvious AI artifacts
  - Cause unacceptable performance regressions
  - Increase detail without visible benefit
  - Create inconsistent scale or proportions
  - Degrade existing animation quality
- Retain the previous implementation until the replacement has been successfully integrated and verified.

## Agent Collaboration

- Read `docs/HANDOFF.md` before modifying the project.
- Only one primary agent may modify the working tree at a time.
- Only one agent may submit paid generation jobs at a time.
- Update all relevant documentation after each phase.
- Do not push to remote repositories, merge branches, delete existing assets or perform destructive Git operations without explicit authorization.
