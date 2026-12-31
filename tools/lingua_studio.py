"""Optional, workstation-only connection to the existing Samsung webtoon studio.
Inspection does not import the studio or trigger its boot automation.
"""
import argparse
import ast
from hashlib import sha256
import importlib.util
import json
import os
from pathlib import Path
import re
import subprocess
import sys
from lingua_device import draft, TITLES

REQUIRED={'webtoon_generate','webtoon_qa','_tablet_busy','_lease_read','_lease_hold','_lease_release'}
def inspect_studio(path):
    source=path.read_bytes()
    tree=ast.parse(source)
    funcs={n.name for n in tree.body if isinstance(n,ast.FunctionDef)}
    if REQUIRED-funcs:raise ValueError('Studio contract changed')
    tab=next((n.value.value for n in tree.body if isinstance(n,ast.Assign)
              and isinstance(n.value,ast.Constant) and any(isinstance(x,ast.Name) and x.id=='TAB' for x in n.targets)),None)
    if not isinstance(tab,str) or not re.fullmatch('[A-Za-z0-9_.:]+',tab):raise ValueError('Check studio tablet setting')
    return sha256(source).hexdigest(),tab

def pull(serial,remote,dest):
    if not re.fullmatch(r'/(?:sdcard|storage/emulated/0)/[^\r\n]+\.(?:png|jpg|jpeg)',remote,re.I) or '..' in Path(remote).parts:
        raise ValueError('Invalid studio output')
    subprocess.run(['adb','-s',serial,'pull',remote,str(dest)],check=True,timeout=90,
                   stdin=subprocess.DEVNULL,stdout=subprocess.DEVNULL)

def render(studio,serial,folder,copy=pull):
    """One bounded pass. Save verified cuts. Leave rejected positions pending."""
    cuts=json.loads((folder/'conti.json').read_text())['cuts']
    if studio.TAB!=serial:raise ValueError('Wrong studio tablet')
    if studio._tablet_busy().get('busy',True):raise RuntimeError('Tablet busy')
    lease=studio._lease_hold('lingua',folder.name)
    def owned():
        return lease.get('pid')==os.getpid() and studio._lease_read()==lease
    if not owned():raise RuntimeError('Cannot reserve tablet')
    try:
        images=[]
        for n,cut in enumerate(cuts,1):
            if not owned():raise RuntimeError('Lost tablet reservation')
            dest=folder/f'panel-{n}.jpg'
            src=dest.with_suffix('.png')
            if not dest.exists() and not src.exists():
                result=studio.webtoon_generate(cuts=[cut])
                if not result.get('ok'):raise RuntimeError(f'Stopped at panel {n}. Check the tablet and repeat.')
                remote=result['results'][0]['path']
                tmp=folder/f'.panel-{n}.part'
                copy(serial,remote,tmp)
                header=tmp.read_bytes()[:8]
                if header==b'\x89PNG\r\n\x1a\n':dest=src
                elif not header.startswith(b'\xff\xd8\xff'):raise ValueError('Invalid image')
                tmp.replace(dest)
            images.append(str(src if src.exists() else dest))
        report=studio.webtoon_qa(images=images,cuts=cuts,strict=True,sheet=str(folder/'check.png'))
        if not report.get('ok_all'):
            for n in report.get('bad',[]):
                if type(n)==int and 1<=n<=len(images):
                    item=Path(images[n-1])
                    name=sha256(item.read_bytes()).hexdigest()[:12]
                    item.rename(item.with_name('rejected-'+name+'-'+item.name))
            return {'qa':False,'retry':report.get('bad',[]),'published':False}
        body=(folder/'tistory.html').read_text()
        for n,image in enumerate(images,1):
            tag=f'<h3>{n}. '
            body=body.replace(tag,f'<figure><img src="{Path(image).name}" alt="장면 {n}"></figure>\n'+tag)
        name='preview-'+sha256(b''.join(Path(i).read_bytes() for i in images)).hexdigest()[:12]+'.html'
        preview=folder/name
        if not preview.exists():
            preview.write_text('<!doctype html><meta charset="utf-8"><style>img{max-width:100%}</style>'+body)
        return {'qa':True,'preview':str(preview),'published':False}
    finally:
        if owned():studio._lease_release()

def run(scene,execute=False):
    path=Path(os.environ['LINGUA_WEBTOON_SCRIPT']).expanduser().resolve(strict=True)
    digest,device=inspect_studio(path)
    episode=draft(scene)
    serial=os.environ.get('LINGUA_TABLET_SERIAL','')
    info={'studio_sha256':digest,'matched':serial==device,'draft':episode,'rendered':False}
    if not execute:return info
    if serial!=device or digest!=os.environ.get('LINGUA_STUDIO_SHA256'):
        raise ValueError('Verify tablet and reviewed studio version first')
    def adb(*args):
        return subprocess.check_output(['adb','-s',serial,*args],timeout=8,text=True).strip()
    if adb('get-state')!='device' or not adb('shell','getprop','ro.product.model').startswith(('SM-T','SM-X')):
        raise RuntimeError('The selected Galaxy tablet must be authorized and online')
    sys.path.insert(0,str(path.parent))
    spec=importlib.util.spec_from_file_location('tablet_webtoon_mcp',path)
    studio=importlib.util.module_from_spec(spec)
    sys.modules[spec.name]=studio
    spec.loader.exec_module(studio)
    return render(studio,serial,Path(episode['path']))

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('scene',choices=TITLES)
    parser.add_argument('--render',action='store_true',help='Use the reviewed Galaxy studio and move its tablet screen')
    args=parser.parse_args()
    print(json.dumps(run(args.scene,args.render),ensure_ascii=False))
