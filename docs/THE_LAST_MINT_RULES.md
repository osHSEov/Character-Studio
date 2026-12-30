# AGENTS.md

This file is the single source of truth for agent behavior in this repository.

## Purpose and Reporting

- Work on **The Last Mint**.
- Read `docs/HANDOFF.md` and the assigned prompt before making edits.
- Report all results in Russian.
- Inspect `git status` before work and preserve existing user changes.
- Only one primary agent may modify the working tree at a time.
- Only one agent may submit paid generation jobs at a time.

## Project Baseline and Current Phase

- The current implementation is an existing, functional, visually polished and technically reviewed game.
- The current implementation is the protected baseline.
- Preserve successful gameplay, progression, save compatibility, controls, performance and artistic identity.
- The current development phase is visual production, asset refinement and presentation quality.

## Environment and Stack

- Development environment: VS Code, TypeScript, Three.js, Vite, Python managed through `uv`, Blender through Python, Playwright, Vitest, Higgsfield CLI and/or MCP, Git.
- Use plain TypeScript, Vite, Three.js WebGL2 and Web Audio.
- Use `uv` for offline Python utilities.
- Use Blender's interpreter for `bpy`.
- No runtime calls to generation services.
- Keep the game playable with local assets.

## Git and File Hygiene

- No push, deploy or destructive Git operations.
- Commit only if explicitly asked.
- Keep generation scripts, small release assets, `package-lock.json` and `uv.lock` reproducible.
- Exclude private data, source renders and caches from Git.
- No credentials in client code or prompts.

## Implementation and Verification

- For implementation work, run `npm run build`, `npm test` and `npm run e2e` once configured.
- Inspect actual captures.
- Record hardware, resolution, browser, scene and render backend for measured performance.
- Label unavailable tests and software rendering honestly.
- Update `docs/HANDOFF.md` with changes, verification, remaining defects and next task.
- Never reset a save to hide migration failures.

## Creative Tools and Capability Use

Use available Higgsfield tools for:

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
- Check `docs/assets.json` before generating and check existing assets for suitable alternatives.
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

- Maintain the established visual identity of The Last Mint.
- Study existing screenshots, assets, lighting, proportions, color palettes and camera composition before generating.
- All new assets must belong to the same fictional universe.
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
- `docs/GENERATION_LOG.json`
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
- Ensure runtime gameplay does not depend on Higgsfield.
- No credentials in client code or prompts.
- If a tool is unavailable, keep working locally.

## Quality Assurance

- Every visual modification must be evaluated inside the actual running game.
- Standalone generated images are not sufficient evidence of successful implementation.
- Capture comparable before-and-after screenshots using identical camera positions, resolution, world seed, graphics settings and game state.
- Reject assets that:
  - Reduce gameplay readability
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
- Report all results in Russian.