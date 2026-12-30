"""Run both asset workflows in isolation using the supplied model and accessory."""
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import zipfile

root = Path(__file__).resolve().parents[1]
reports = root / "reports"
reports.mkdir(exist_ok=True)
with tempfile.TemporaryDirectory(dir=reports) as tmp:
    lab = Path(tmp)
    shutil.copy(root / "studio.py", lab)
    shutil.copytree(root / "templates", lab / "templates")

    def run(*args, succeeds=True):
        result = subprocess.run([sys.executable, "studio.py", *args], cwd=lab)
        if (result.returncode == 0) != succeeds:
            raise RuntimeError(args)

    for action, category, name, source in [
        ("new-object", "objects", "saddlebags", "iskorka/assets/harness.glb"),
        ("new", "characters", "courier", "lumen-zombie/assets/zombie.glb"),
    ]:
        run(action, name)
        folder = lab / category / name
        brief = lab / "references" / name / "BRIEF.md"
        assert brief.read_bytes() == (lab / "templates" / ("OBJECT-BRIEF.md" if category == "objects" else "BRIEF.md")).read_bytes()
        run("inspect", name, succeeds=False)
        run("new" if action == "new-object" else "new-object", name, succeeds=False)
        shutil.copy(root / "characters" / source, folder / "assets/model.glb")
        run("pack", name)
        for angle in (0,40,90,180):
            shutil.copy(folder / f"work/view-{angle}.png", reports / f"{name}-{angle}.png")
        with zipfile.ZipFile(lab / "reports" / (name+".zip")) as bundle:
            assert bundle.testzip() is None
            assert name+"/Viewer.html" in bundle.namelist()
            assert all(not set(Path(f).parts) & {"references","BRIEF.md","work",".env","node_modules"} for f in bundle.namelist())
    run("inspect")
    print("Both workflows passed.")
