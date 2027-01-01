"""Bridge between an already authorized Galaxy, a lesson and a draft episode.
Only the fixed lesson URLs can be opened. No shell text from a model or website.
"""
import argparse
from hashlib import sha256
from html import escape
import json
from pathlib import Path
from urllib.parse import urlsplit
import re
import subprocess

ROOT=Path(__file__).resolve().parent.parent
PUBLIC='https://dimas-40.github.io/lfai-gamebook/'
PRIVATE='http://127.0.0.1:17862/'
TITLES={'cafe':'카페에서 주문하기','rail':'기차표 예매하기','hotel':'호텔 체크인','office':'회의 일정 조율'}
OBJECTS={
    'cafe':('아이스 라테','작은 컵','포장 가방','초콜릿 쿠키 두 개','영수증'),
    'rail':('런던행 안내판','기차표 한 장','정오를 앞둔 시계','창가 좌석','승강장 표지'),
    'hotel':('예약 명부','이틀 일정이 표시된 달력','조용한 객실','가방 하나','아침 일곱 시 알람'),
    'office':('금요일 달력','오후 세 시 시계','로비 입구','보고서 두 부','메일 보관함')}
ANGLES=('정면 상반신','측면 근접','전신','뒤통수 너머','뒷모습 전신')
def url(scene,local=False):
    if scene=='train':
        return ('http://127.0.0.1:17861/' if local else PUBLIC)+'lingua/train/'
    if scene not in TITLES:raise ValueError('unknown scene')
    return (PRIVATE if local else PUBLIC)+'lingua/live.html#'+scene

def adb_failure(error):
    # Never treat a missing transport as proof that the tablet refused access.
    if isinstance(error,FileNotFoundError):return 'adb_not_installed'
    if isinstance(error,subprocess.TimeoutExpired):return 'adb_timeout'
    if isinstance(error,subprocess.CalledProcessError):
        detail=str(error.stderr or '').lower()
        if 'unauthorized' in detail:return 'adb_unauthorized'
        if 'offline' in detail:return 'adb_offline'
        if 'not found' in detail or 'no devices' in detail:return 'adb_not_connected'
    return 'adb_command_failed'

def target(serial,scene,local=False,launch=False):
    address=url(scene,local)
    if not re.fullmatch(r'[a-zA-Z0-9_.:\[\]-]{1,96}',serial) or serial.startswith('-'):
        raise ValueError('explicit device serial required')
    try:
        return _inspect(serial,address,local,launch)
    except (OSError,subprocess.SubprocessError) as error:
        return dict(ready=False,launched=False,url=address,reason=adb_failure(error))

def _inspect(serial,address,local,launch):
    def adb(*args):
        return subprocess.check_output(['adb','-s',serial,*args],text=True,timeout=12,
                                       stderr=subprocess.PIPE).strip()
    state=adb('get-state')
    if state!='device':
        reason={'unauthorized':'adb_unauthorized','offline':'adb_offline'}.get(state,'not_ready')
        return dict(ready=False,launched=False,url=address,reason=reason)
    user=adb('shell','am','get-current-user')
    if not user.isdigit():raise RuntimeError('unknown Android user')
    def installed(package):
        try:return 'package:' in adb('shell','pm','path','--user',user,package)
        except subprocess.CalledProcessError:return False
    checks={'model':adb('shell','getprop','ro.product.model'),'url':address,
            'chrome':installed('com.android.chrome'),'internet':installed('com.sec.android.app.sbrowser'),
            'gallery':installed('com.sec.android.gallery3d'),'launched':False}
    checks['ready']=checks['chrome'] or checks['internet']
    if local:
        # Check the server on the Android target, never a workstation's own loopback.
        page=urlsplit(address)
        checks['deviceServer']='200 OK' in adb('shell','sh','-c',
            f"'printf \"GET {page.path} HTTP/1.0\\r\\nHost: {page.netloc}\\r\\n\\r\\n\" | toybox nc -w 3 127.0.0.1 {page.port} | head -1'")
        checks['ready']=checks['ready'] and checks['deviceServer']
    if launch and checks['ready']:
        result=adb('shell','am','start','-W','-a','android.intent.action.VIEW','-d',address)
        checks['launched']='Status: ok' in result
    return checks

def draft(scene,root=None):
    if scene not in TITLES:raise ValueError('no draft for this scene')
    address=url(scene)
    title=TITLES[scene]
    rows=json.loads((ROOT/'lingua/dialogue.json').read_text())[scene]
    if len(rows)!=5:raise ValueError('Incomplete episode')
    cuts=[]
    lines=['<section lang="ko">','<h2>'+title+' · 영어 다섯 마디</h2>']
    for n,row in enumerate(rows):
        call,reply=row['question'],row['target']
        if not all(isinstance(s,str) and s.strip() and len(s)<=100 for s in (call,reply)):
            raise ValueError('Empty or oversize line')
        prompt=f'한국 생활 영어 웹툰, {title}, {OBJECTS[scene][n]}, 대화 중인 성인 두 명, {ANGLES[n]}, 자연광, 글자 없음'
        if len(prompt)>100:raise ValueError('Prompt exceeds the studio budget')
        cuts.append({'n':n+1,'angle':ANGLES[n],'prompt':prompt,'narr':call,'speech':reply})
        lines.extend([f'<h3>{n+1}. {escape(OBJECTS[scene][n])}</h3>',
                      '<p lang="en">'+escape(call)+'</p>','<p lang="en">'+escape(reply)+'</p>'])
    lines.extend(['<p><a href="'+address+'">직접 대화하기 →</a></p>','</section>'])
    book={'summary':{'title':title,'n_cuts':5},'cuts':cuts}
    files={'conti.json':json.dumps(book,ensure_ascii=False,indent=2)+'\n',
           'tistory.html':'\n'.join(lines)+'\n'}
    digest=sha256(''.join(files.values()).encode()).hexdigest()[:16]
    directory=(root or Path.home()/'lfai-lingua-drafts')/scene/digest
    directory.mkdir(exist_ok=True,parents=True,mode=0o700)
    made=[]
    for name,content in files.items():
        file=directory/name
        if not file.exists():
            with file.open('x',encoding='utf-8') as out:out.write(content)
            made.append(name)
        if file.read_bytes()!=content.encode():raise ValueError('Edited file kept. Resolve before handoff.')
    return {'path':str(directory),'new':made,'digest':digest,'cuts':len(cuts),'published':False,'url':address}

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('action',choices=('status','open','draft'))
    parser.add_argument('scene',choices=(*TITLES,'train'))
    parser.add_argument('--serial')
    parser.add_argument('--local',action='store_true')
    args=parser.parse_args()
    if args.action=='draft' and args.scene not in TITLES:parser.error('Only dialogue scenes have drafts.')
    if args.action=='draft':result=draft(args.scene)
    elif not args.serial:parser.error('Choose an authorized device with --serial')
    else:result=target(args.serial,args.scene,args.local,args.action=='open')
    print(json.dumps(result,ensure_ascii=False))
