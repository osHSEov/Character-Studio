# Character Studio

Build game characters and props in Blender, inspect them in a browser and share a self-contained ZIP. This workshop includes three editable examples, a reusable Three.js viewer and production prompts for coding assistants.

**[Try your first prop](prompts/examples/01-first-prop.md)** · **[Browse 11 prompts](prompts/examples/README.md)** · **[Download the project](https://github.com/osHSEov/Character-Studio/archive/refs/heads/main.zip)**

| Iskorka | Lumen Zombie | Stillson wrench |
|:---:|:---:|:---:|
| ![Iskorka in the browser](characters/iskorka/preview/Iskorka.png) | ![Lumen in a purple hoodie](characters/lumen-zombie/preview/Lumen.png) | ![Red adjustable pipe wrench](objects/stillson-wrench/preview/Stillson.png) |
| [Procedural companion](characters/iskorka/) | [Six animation clips](characters/lumen-zombie/) | [Interactive mechanism](objects/stillson-wrench/) |

## Open a model in one minute

1. Download the ZIP above and extract it, or clone the repository.
2. Open one of the files below **from your computer** in a WebGL 2 browser. GitHub's file view shows the HTML source.
3. Drag to rotate and scroll to zoom. Try the animation buttons on Lumen or the jaw slider on Stillson.

| Example | Double-click this file | Import into a 3D editor |
|---|---|---|
| Iskorka | `characters/iskorka/Iskorka.html` | [drake.glb](characters/iskorka/assets/drake.glb) |
| Lumen | `characters/lumen-zombie/Zombie.html` | [zombie.glb](characters/lumen-zombie/assets/zombie.glb) |
| Stillson | `objects/stillson-wrench/Viewer.html` | [model.glb](objects/stillson-wrench/assets/model.glb) |

All three viewers run offline. The original demos have Russian controls. Iskorka moves through TypeScript, so importing the GLB alone gives you the rig. Lumen and Stillson include animation clips. The editable Blender scenes and generators live in each example's `blender/` directory.

## Create something with Codex

Open the **repository root** as your project. Start a new session and paste a prompt from [the examples folder](prompts/examples/README.md). Attach only references you have permission to use. For a first test, the following prompt needs no attachments.

> Create a field lantern with ID field-lantern. Follow AGENTS.md and the object guide. Use a 28 cm brass body, folding handle and amber glass. Check hinge clearance. Build the GLB, Blender source, offline viewer and ZIP. Inspect the actual renders. Use local tools only.

The assistant can use the included scripts to create a workspace, model the asset and test the result. The CLI itself prepares files and runs checks. You or your assistant still need to create the geometry.

| Task | Start here |
|---|---|
| Make a rigged character from drawings | [Character prompt](prompts/examples/02-character.md) · [Brief](templates/BRIEF.md) |
| Build a creature with custom motion | [Companion](prompts/examples/03-creature.md) |
| Model architecture or machinery | [House](prompts/examples/04-house.md) · [Hand tool](prompts/examples/05-interactive-tool.md) · [Brief](templates/OBJECT-BRIEF.md) |
| Fit props to a character | [Equipment](prompts/examples/06-equipment.md) |
| Improve existing assets | [Animation](prompts/examples/07-animation.md) · [Optimization](prompts/examples/08-optimize.md) |
| Prepare a handoff | [Portfolio](prompts/examples/09-presentation.md) · [Review](prompts/examples/10-review.md) |

No API key, MCP connection or paid generation service is required for the local workflow. Use your own coding-assistant account if you choose to use one. Cloning this repository does not provide access to anyone else's accounts. Optional services require your own connection and explicit spending approval. [Request a quote first](prompts/examples/11-budget.md).

## Set up the development tools

Install [Git](https://git-scm.com/), [uv](https://docs.astral.sh/uv/), and [Node.js with npm](https://nodejs.org/). Tested on macOS with Python 3.12 and Node.js 26. Install [Blender](https://www.blender.org/) for modeling and running the supplied bpy scripts. The example scenes were created with Blender 5.3.1. FFmpeg is optional for video exports.

```sh
git clone https://github.com/osHSEov/Character-Studio.git
cd Character-Studio
uv sync --locked
uv run studio.py inspect
```

If you downloaded a ZIP, open a terminal in the extracted folder and run just the last two lines. To install the browser used by the automated checks, run these commands from the root.

```sh
cd characters/iskorka
npm ci
npx playwright install chromium
cd ../..
uv run studio.py check
```

Each asset has its own npm lockfile. The checker installs missing dependencies. The first installation needs network access. For an end-to-end check of both templates run `uv run tools/smoke.py`. It builds temporary projects from included assets and leaves screenshots in `reports/`.

## Make your own asset manually

Choose one command. IDs must start with a lowercase letter and use lowercase letters, digits and hyphens. IDs are unique across both asset types.

```sh
uv run studio.py new forest-keeper
uv run studio.py new-object field-lantern
```

1. Fill in `references/<id>/BRIEF.md`. Keep private drawings there. Follow the [character guide](prompts/character.md) or [object guide](prompts/object.md).
2. Work inside `characters/<id>/` or `objects/<id>/`. Save the editable scene and scripts in `blender/`. Export a self-contained GLB to `assets/model.glb`. Embed textures.
3. From the repository root, run `uv run studio.py build field-lantern`. Substitute your ID here and below. Open `Viewer.html` in the asset folder. Inspect four views in `work/` and copy approved images into `preview/`.
4. Document scale, orientation, materials, rigging or sockets and usage rights in the asset README. Update `MANIFEST.json`. Test the asset in its intended scene or engine.
5. Run `uv run studio.py pack field-lantern`. Extract `reports/field-lantern.zip` into a clean folder and check the included viewer before delivery.

Build and pack reinstall npm dependencies and rebuild the viewer from the current GLB. Export Blender edits first. Pack updates file checksums and replaces the previous ZIP of that name. It includes editable sources. Inspect the files and embedded media before sharing.

## Troubleshooting

- **No GLB yet** — new folders are drafts. Bulk checks skip empty drafts. Use `uv run studio.py inspect <id>` to check a specific asset.
- **Browser executable missing** — run the Chromium installation step above with the version of Playwright in the asset folder.
- **Blank model** — open the generated HTML locally, check WebGL 2 and inspect the browser console. Use the ordinary GLB if your importer lacks Meshopt support.
- **Large JavaScript bundle warning** — the offline viewer embeds Three.js and the model. A successful browser check confirms the resulting file can open independently.

## Privacy and usage

Keep credentials, reference drawings and production logs local. Read the [agent rules](AGENTS.md) before adding integrations. If you need a generation log, copy [the empty template](docs/GENERATION_LOG.example.json) to `docs/GENERATION_LOG.json`. That local file is ignored by Git.

Check the license and source notes for each asset. The [Iskorka license](characters/iskorka/LICENSE) applies to that package. Three.js notices are included with each viewer. No blanket license is granted for third-party artwork or the entire collection. Obtain permission before redistributing designs you do not own.
