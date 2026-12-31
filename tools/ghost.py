#!/usr/bin/env python3
"""Loopback only. Fixed, bounded actions. Nothing is executed from a model answer."""
from pathlib import Path
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from http.client import HTTPConnection
from urllib.parse import urlsplit,unquote
import argparse,json,mimetypes,os,re,secrets,shutil,socket,subprocess,tempfile,threading,time

ROOT=Path(__file__).resolve().parents[1]
DEFAULT=Path(os.getenv('XDG_DATA_HOME',Path.home()/'.local/share'))/'lfai-ghost/qwen2.5-0.5b-instruct-q4_k_m.gguf'
CHOICES={'guard':'골문 가까이서 받아칠게요.','attack':'먼저 중앙으로 나가서 기회를 잡을게요.',
         'bank':'벽을 이용해서 대각선으로 노려 볼게요.','adaptive':'자주 날아오는 쪽에 먼저 자리를 잡을게요.'}
KEYS={'hits','left','right','rush','bank','longest'}
def validate(data):
    if type(data)!=dict or set(data)!=KEYS|{'turn','score','mode'} or data['mode'] not in ('duel','watch','team'):
        raise ValueError()
    if not re.fullmatch('[a-f0-9-]{36}',str(data['turn'])):raise ValueError()
    if type(data['score'])!=list or len(data['score'])!=2:raise ValueError()
    if any(type(n)!=int or not 0<=n<=5 for n in data['score']):raise ValueError()
    if any(type(data[k])!=int or not 0<=data[k]<=1000000 for k in KEYS):raise ValueError()
    if max(data['left']+data['right'],data['rush'],data['bank'])>data['hits']:raise ValueError()
    return {k:data[k] for k in sorted(data) if k!='turn'}

class UnixClient(HTTPConnection):
    def connect(self):
        self.sock=socket.socket(socket.AF_UNIX,socket.SOCK_STREAM)
        self.sock.settimeout(self.timeout)
        self.sock.connect(self.host)

class Model:
    def __init__(self,path,temp):
        self.path=path;self.sock=str(Path(temp)/'m.sock');self.p=None
        self.lock=threading.Lock();self.timer=None
    def query(self,path,body=None):
        conn=UnixClient(self.sock,timeout=28)
        try:
            conn.request('GET' if body is None else 'POST',path,body=None if body is None else json.dumps(body).encode(),
                         headers={'Content-Type':'application/json','Authorization':'Bearer '+self.key})
            r=conn.getresponse()
            if r.status!=200:raise OSError('model unavailable')
            return json.loads(r.read(65536))
        finally:conn.close()
    def load(self):
        if self.p is not None and self.p.poll() is None:return
        if not self.path.is_file():raise OSError('model missing')
        self.key=secrets.token_hex(24)
        Path(self.sock).unlink(missing_ok=True)
        self.p=subprocess.Popen(['llama-server','-m',str(self.path),'-t','3','-c','2048','-np','1',
           '--no-webui','--host',self.sock,'--alias','ghost'],env={**os.environ,'LLAMA_API_KEY':self.key},
           stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        for i in range(120):
            if self.p.poll()!=None:break
            try:self.query('/health');return
            except (ValueError,OSError):time.sleep(.15)
        self.stop();raise OSError('model not ready')
    def stop(self):
        if self.p and self.p.poll() is None:
            self.p.terminate()
            try:self.p.wait(3)
            except subprocess.TimeoutExpired:self.p.kill();self.p.wait()
        self.p=None
    def close(self):
        with self.lock:
            if self.timer:self.timer.cancel()
            self.stop()
    def expire(self):
        with self.lock:
            if self.timer is threading.current_thread():self.stop()
    def answer(self,prompt,options=None):
        if not self.lock.acquire(False):raise OSError('busy')
        try:
            if self.timer:self.timer.cancel()
            self.load()
            body={'model':'ghost','messages':[{'role':'user','content':prompt}],'max_tokens':24 if options else 96,'temperature':.15}
            if options:
                body['grammar']='root ::= '+' | '.join(json.dumps(v) for v in options)
            ans=self.query('/v1/chat/completions',body)['choices'][0]['message']['content'].strip()
            if not ans or (options and ans not in options):raise OSError('invalid model output')
            return ans
        finally:
            self.timer=threading.Timer(150,self.expire);self.timer.daemon=True;self.timer.start()
            self.lock.release()

def decide(model,data):
    state=validate(data)
    prompt=('Choose a tactic in air hockey. You are top (score[1]). The human is below (score[0]). '
            'Use guard to defend a lead, attack to catch up, bank to exploit a defensive player or adaptive for mixed shots. '
            'Data shows human shots. Pick exactly one tactic. '+json.dumps(state)+'\nOptions: guard, attack, bank, adaptive.')
    choice=model.answer(prompt,CHOICES)
    return dict(turn=data['turn'],style=choice,say=CHOICES[choice])
def reply(model,data):
    question=data['question']
    if type(question)!=str or not 0<len(question)<=80:raise ValueError()
    state=validate(data['state'])
    prompt=('Classify this Korean air hockey question into one coaching category. '
            'score for results, direction for past shot pattern, wall for bank shots, guard for defense, aim for shooting advice. '
            'Return only the category name. Question: '+question)
    categories={'score':'점수|스코어|이기|지고','guard':'수비|방어|막아|막을','wall':'벽|쿠션','aim':'어디|목표|노려','direction':'왼쪽|오른쪽|패턴|방향'}
    explicit=next((k for k,v in categories.items() if re.search(v,question)),None)
    category=explicit or model.answer(prompt,categories)
    score=state['score']
    target='오른쪽' if state['left']>state['right'] else '왼쪽'
    options={'score':f"아래쪽 {score[0]}점, 위쪽 {score[1]}점입니다.",
      'direction':f"왼쪽으로 {state['left']}번, 오른쪽으로 {state['right']}번 쳤어요.",
      'wall':f"벽을 이용한 슛이 {state['bank']}번이에요. 상대가 중앙에 있다면 옆 벽을 노려 보세요.",
      'guard':f"앞쪽에서 친 횟수가 {state['rush']}회입니다. 친 뒤에는 골문 앞으로 돌아오세요.",
      'aim':f"다음에는 {target}으로 보내 보세요. 손잡이의 {target} 가장자리로 퍽을 밀면 돼요."}
    return dict(say=options[category],category=category)
class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):pass
    def send(self,b,mime='application/json',code=200):
        self.send_response(code);self.send_header('Content-Type',mime);self.send_header('Content-Length',str(len(b)))
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Cross-Origin-Resource-Policy','same-origin')
        self.send_header('Content-Security-Policy',"frame-ancestors 'self'; object-src 'none'; base-uri 'none'; connect-src 'self' blob: data:")
        self.end_headers();self.wfile.write(b)
    def do_GET(self):
        if self.headers.get('Host')!=self.server.host:return self.send_error(403)
        path=unquote(urlsplit(self.path).path).lstrip('/')
        if not path or path.endswith('/'):path+='index.html'
        root=ROOT
        if path.startswith('lfai-webgl/stage/'):
            root=(DEFAULT.parent/'stage').resolve()
            path=path[len('lfai-webgl/stage/'):]
        f=(root/path).resolve()
        if (not f.is_relative_to(root) or f.suffix not in {'.mjs','.onnx','.txt','.js','.html','.css','.json','.glb','.mp3','.wav','.svg','.webp','.png','.ico','.wasm','.ogg','.bin','.rig','.jpg','.jpeg'} or
            any(k.startswith('.') for k in f.relative_to(root).parts) or not f.is_file()):return self.send_error(404)
        types={'.mjs':'text/javascript','.wasm':'application/wasm','.onnx':'application/octet-stream'}
        self.send(f.read_bytes(),types.get(f.suffix) or mimetypes.guess_type(str(f))[0] or 'application/octet-stream')
    def do_POST(self):
        if self.path in ('/lingua/ready','/lingua/hear','/lingua/turn'):
            if (self.headers.get('Host')!=self.server.host or
                self.headers.get('Origin')!='http://'+self.server.host):
                return self.send_error(403)
            import lingua
            try:result=lingua.handle(self)
            except (ValueError,TypeError,KeyError,IndexError):return self.send_error(400)
            except (OSError,subprocess.SubprocessError):return self.send_error(503)
            if result is not None:self.send(json.dumps(result).encode())
            return
        if (self.path not in ('/tactics','/talk') or self.headers.get('Host')!=self.server.host or
            self.headers.get('Origin')!='http://'+self.server.host or self.headers.get('X-Ghost')!='arena' or
            self.headers.get_content_type()!='application/json'):return self.send_error(403)
        try:
            n=int(self.headers['Content-Length'])
            if not 0<n<=2048:raise ValueError()
            data=json.loads(self.rfile.read(n))
            out=(decide if self.path=='/tactics' else reply)(self.server.model,data)
        except (ValueError,TypeError,KeyError,IndexError):return self.send_error(400)
        except OSError:return self.send_error(503)
        self.send(json.dumps(out).encode())
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--model',type=Path,default=DEFAULT)
    parser.add_argument('--port',type=int,default=17861)
    args=parser.parse_args()
    if not shutil.which('llama-server') or not args.model.is_file():parser.error('llama-server 및 모델 필요. docs/ARCADE.md 참조')
    with tempfile.TemporaryDirectory(prefix='ghost-') as temp,ThreadingHTTPServer(('127.0.0.1',args.port),Handler) as web:
        web.host='127.0.0.1:'+str(web.server_port);web.model=Model(args.model,temp)
        print('http://'+web.host+'/arena/',flush=True)
        try:web.serve_forever()
        except KeyboardInterrupt:pass
        finally:web.model.close()
