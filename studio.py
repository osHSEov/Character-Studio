"""Character Studio. Run with uv run studio.py."""
import argparse
import hashlib
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

from pygltflib import GLTF2

ROOT = Path(__file__).resolve().parent
CHARS = ROOT / 'characters'
OBJECTS = ROOT / 'objects'
REPORTS = ROOT / 'reports'


def folder(name, *, create_in=None):
    if not re.fullmatch(r'[a-z][a-z0-9-]{0,59}', name):
        raise ValueError("Use lowercase letters, digits and hyphens, starting with a letter")
    matches = [base/name for base in (CHARS, OBJECTS) if (base/name).exists() or (base/name).is_symlink()]
    if create_in and matches:
        raise FileExistsError(f'ID already in use: {name}')
    if len(matches)>1:
        raise ValueError(f'Ambiguous asset ID: {name}')
    p = matches[0] if matches else (create_in or CHARS)/name
    if not create_in and not p.is_dir():
        raise ValueError(f'Unknown asset: {name}')
    if p.is_symlink():
        raise ValueError("Symlinks are unsupported")
    return p


def create(p):
    refs = ROOT / 'references' / p.name
    if refs.exists() or p.exists():
        raise FileExistsError("Asset or references already exist")
    shutil.copytree(ROOT / 'templates/character', p, ignore=shutil.ignore_patterns(
        'node_modules', 'dist', 'work', '__pycache__', 'Viewer.html', '.*'))
    for d in [p/'assets', p/'preview', refs]:
        d.mkdir(parents=True)
    for f in [p/'index.html', p/'README.md']:
        f.write_text(f.read_text().replace('__NAME__', p.name.replace('-', ' ').title()))
    kind = 'object' if p.parent == OBJECTS else 'character'
    brief = 'OBJECT-BRIEF.md' if kind == 'object' else 'BRIEF.md'
    shutil.copyfile(ROOT/'templates'/brief, refs/'BRIEF.md')
    (p/'MANIFEST.json').write_text(json.dumps({'id':p.name, 'kind':kind},indent=2)+'\n')
    print(p, refs/'BRIEF.md', sep='\n')


def inspect(p):
    glbs = sorted((p/'assets').glob('*.glb'))
    if not glbs:
        raise ValueError(f'{p.name} — add a GLB to assets')
    for f in glbs:
        g = GLTF2().load_binary(str(f))
        if not g.meshes or any(r.uri and not r.uri.startswith('data:') for r in g.images+g.buffers):
            raise ValueError(f'{f} — empty GLB or external dependency')
        triangles = sum(g.accessors[a.indices if a.indices is not None else a.attributes.POSITION].count//3
                        for mesh in g.meshes for a in mesh.primitives if a.mode in (None,4))
        joints = len({i for skin in g.skins for i in skin.joints})
        print(p.name, f.name, triangles, 'triangles,', joints, 'bones, clips', [a.name for a in g.animations])


def check(p, rebuild=False):
    inspect(p)
    if rebuild or not (p/'node_modules/.bin/vite').is_file():
        subprocess.run(['npm','ci','--no-audit','--no-fund'],cwd=p,check=True)
    subprocess.run(['node','--experimental-strip-types','check.mjs'],cwd=p,check=True)
    if rebuild:
        subprocess.run(['npm','run','build'],cwd=p,check=True)
    (p/'work').mkdir(exist_ok=True)
    subprocess.run(['node','qa/qa-view.mjs'],cwd=p,check=True)


def deliverables(p):
    for name in ['README.md','LICENSE','THREE-LICENSE.txt','index.html','package.json','package-lock.json',
                 'vite.config.js','tsconfig.json','check.mjs','inline.mjs','preview.mjs', viewer(p)]:
        f=p/name
        if f.is_file() and not f.is_symlink():
            yield f
    for name, extensions in {
        'assets':{'.glb','.fbx','.png','.webp'},
        'blender':{'.blend','.py','.txt'},
        'src':{'.ts','.css','.js'},
        'qa':{'.py','.mjs'},
        'preview':{'.mp4','.png','.webp','.jpg'}
    }.items():
        directory = p/name
        for f in sorted(directory.rglob('*')):
            if (f.is_file() and f.resolve()==f and f.suffix in extensions
                and not any(part.startswith('.') or part in {'work','references','node_modules'}
                            for part in f.relative_to(directory).parts)):
                yield f


def viewer(p):
    if p.parent == OBJECTS:
        return 'Viewer.html'
    return {'iskorka':'Iskorka.html','lumen-zombie':'Zombie.html'}.get(p.name,'Viewer.html')


def pack(p):
    check(p,True)
    files={str(f.relative_to(p)):f for f in deliverables(p)}
    if viewer(p) not in files or not any(k.endswith('.glb') for k in files):
        raise ValueError('Missing offline viewer or model')
    manifest=p/'MANIFEST.json'
    data=json.loads(manifest.read_text()) if manifest.exists() else {'id':p.name}
    data['sha256']={k:hashlib.sha256(f.read_bytes()).hexdigest() for k,f in files.items()}
    manifest.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
    files[manifest.name]=manifest
    REPORTS.mkdir(exist_ok=True)
    path=REPORTS/(p.name+'.zip')
    tmp=path.with_suffix('.zip.tmp')
    with ZipFile(tmp,'w',compression=ZIP_DEFLATED) as z:
        for name,f in files.items():
            z.write(f,p.name+'/'+name)
    with ZipFile(tmp) as z:
        if z.testzip() or any(z.read(p.name+'/'+name)!=f.read_bytes() for name,f in files.items()):
            raise ValueError('ZIP validation failed')
    tmp.replace(path)
    print(path)


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('action', choices=['new','new-object','inspect','check','build','pack'])
    cli.add_argument('name', nargs='?')
    args=cli.parse_args()
    if args.action in ['new','new-object','pack','build'] and not args.name:
        cli.error('Provide an asset ID')
    if args.action in ('new','new-object'):
        create(folder(args.name,create_in=OBJECTS if args.action=='new-object' else CHARS))
        return
    if args.name:
        targets=[folder(args.name)]
    else:
        targets=[]
        for base in (CHARS, OBJECTS):
            for d in sorted(base.glob('*')):
                if not d.is_dir() or d.name.startswith('.'):
                    continue
                p=folder(d.name)
                if not any((p/'assets').glob('*.glb')) and not (p/viewer(p)).exists():
                    print(f'Skipping draft {p.name}: no GLB or viewer yet',flush=True)
                    continue
                targets.append(p)
        if not targets:
            cli.error('No assets ready for inspection')
    for p in targets:
        if args.action=='pack':
            pack(p)
        elif args.action=='inspect':
            inspect(p)
        else:
            check(p,args.action=='build')


if __name__=='__main__':
    try:
        main()
    except (OSError, ValueError, subprocess.CalledProcessError) as err:
        sys.exit(str(err))
