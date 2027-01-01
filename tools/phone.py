#!/usr/bin/env python3
"""Only inspect the selected Android GPU or open a Ghost activity by URL."""
import argparse,json,subprocess

def report(payload):
    cards=[]
    for item in json.loads(payload)['devices']:
        props=item['properties'];v=int(props['apiVersion'])
        cards.append({'gpu':props['deviceName'],'vulkan':f'{(v>>22)&127}.{(v>>12)&1023}.{v&4095}'})
    return cards

def main():
    p=argparse.ArgumentParser()
    p.add_argument('serial',help='already authorized adb serial')
    p.add_argument('action',choices=['check','arena','vocal','go','home','lingua','train'],default='check',nargs='?')
    p.add_argument('--local',action='store_true',help='Use a local instance running on the selected device')
    p.add_argument('--scene',choices=['cafe','rail','hotel','office'],default='cafe')
    opt=p.parse_args()
    if opt.action=='lingua':
        from lingua_device import target
        state=target(opt.serial,opt.scene,opt.local,True)
        print(json.dumps(state,ensure_ascii=False))
        if not state['launched']:raise SystemExit(1)
        return
    def device(*args):
        return subprocess.check_output(['adb','-s',opt.serial,*args],timeout=12,text=True).strip()
    if device('get-state')!='device':raise SystemExit('ADB 연결과 기기 승인을 확인하세요.')
    if opt.action=='check':
        try:cards=report(device('shell','cmd','gpu','vkjson'))
        except (ValueError,KeyError,subprocess.SubprocessError):cards=[]
        print(json.dumps({'model':device('shell','getprop','ro.product.model'),'graphics':cards},ensure_ascii=False))
        return
    root='http://127.0.0.1:17861/' if opt.local else 'https://dimas-40.github.io/lfai-gamebook/'
    page={'arena':'arena/','vocal':'vocal/','go':'lesson/pair.html?auto=1','home':'','train':'lingua/train/'}[opt.action]
    print(device('shell','am','start','-a','android.intent.action.VIEW','-d',root+page))
if __name__=='__main__':main()
