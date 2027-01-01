"""Offline tests. Never start an ADB or webtoon process."""
import json
import os
from pathlib import Path
import sys
import subprocess
import tempfile
import unittest
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'tools'))
from lingua_device import draft, target, TITLES, url
from lingua_studio import render

class Studio:
    TAB='tablet'
    def __init__(self):
        self.calls=[]
        self.lease={}
        self.wait=False
        self.fail=3
        self.bad=[2]
    def _tablet_busy(self):return {'busy':self.wait}
    def _lease_hold(self,kind,episode):
        self.lease={'pid':os.getpid(),'job':episode}
        return self.lease
    def _lease_release(self):self.lease={}
    def _lease_read(self):return self.lease
    def webtoon_generate(self,cuts):
        i=cuts[0]['n']
        self.calls.append(i)
        return {'ok':i!=self.fail,'results':[{'path':str(i)}]}
    def webtoon_qa(self,images,cuts,strict,sheet):
        assert strict and len(cuts)==len(images)==5 and all(Path(i).exists() for i in images)
        return {'ok_all':not self.bad,'bad':self.bad}

def copy(serial,path,tmp):
    tmp.write_bytes(b'\xff\xd8\xff'+path.encode())

class DeviceTest(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root=Path(tmp.name)
    def test_draft(self):
        for scene in TITLES:
            info=draft(scene,self.root)
            self.assertFalse(info['published'])
            self.assertEqual(len(info['new']),2)
            path=Path(info['path'])
            cuts=json.loads((path/'conti.json').read_text())['cuts']
            self.assertEqual(len(cuts),5)
            for cut in cuts:self.assertLessEqual(len(cut['prompt']),100)
            post=path/'tistory.html'
            self.assertIn(url(scene),post.read_text())
            self.assertEqual(draft(scene,self.root)['new'],[])
            post.write_text('edited')
            with self.assertRaises(ValueError):draft(scene,self.root)
            self.assertEqual(post.read_text(),'edited')
    def test_resume(self):
        path=Path(draft('rail',self.root)['path'])
        studio=Studio()
        with self.assertRaises(RuntimeError):render(studio,'tablet',path,copy)
        self.assertFalse(studio.lease)
        self.assertEqual(studio.calls,[1,2,3])
        studio.fail=None
        self.assertEqual(render(studio,'tablet',path,copy)['retry'],[2])
        self.assertEqual(studio.calls,[1,2,3,3,4,5])
        studio.bad=[]
        ready=render(studio,'tablet',path,copy)
        self.assertEqual(studio.calls,[1,2,3,3,4,5,2])
        self.assertFalse(ready['published'])
        self.assertEqual(Path(ready['preview']).read_text().count('<figure>'),5)
        self.assertFalse(studio.lease)
    def test_device_boundaries(self):
        path=Path(draft('office',self.root)['path'])
        studio=Studio()
        with self.assertRaises(ValueError):render(studio,'other',path,copy)
        studio.wait=True
        with self.assertRaises(RuntimeError):render(studio,'tablet',path,copy)
        self.assertFalse(studio.calls)
        with self.assertRaises(ValueError):target('-a','office')
        with self.assertRaises(ValueError):url('cafe&command=bad')
    def test_connection_failures(self):
        for text,expected in [('device unauthorized.', 'adb_unauthorized'),
                              ('device offline','adb_offline'),
                              ("device 'test' not found",'adb_not_connected'),
                              ('unexpected failure','adb_command_failed')]:
            error=subprocess.CalledProcessError(1,['adb'],stderr='adb: '+text)
            with patch('lingua_device.subprocess.check_output',side_effect=error) as cmd:
                result=target('tablet','train',launch=True)
                self.assertEqual(result['reason'],expected)
                self.assertFalse(result['launched'] or result['ready'])
                self.assertEqual(cmd.call_count,1)
                self.assertNotIn(text,json.dumps(result))
    def test_timeout_after_connection(self):
        with patch('lingua_device.subprocess.check_output',side_effect=['device',subprocess.TimeoutExpired('adb',12)]):
            self.assertEqual(target('tablet','train')['reason'],'adb_timeout')
    def test_train_status(self):
        self.assertEqual(url('train'),'https://dimas-40.github.io/lfai-gamebook/lingua/train/')
        with self.assertRaises(ValueError):draft('train',self.root)
        with patch('lingua_device.subprocess.check_output',side_effect=['device','0','SM-X716N','package:chrome','','','HTTP/1.0 200 OK']) as cmd:
            result=target('tablet','train',local=True)
            self.assertTrue(result['ready'])
            self.assertFalse(result['launched'])
            self.assertIn('GET /lingua/train/ HTTP',cmd.call_args.args[0][-1])
            self.assertIn('127.0.0.1 17861',cmd.call_args.args[0][-1])
    def test_screen_stays_put(self):
        with patch('lingua_device.subprocess.check_output',side_effect=['device','0','package:chrome','','','package:gallery','HTTP/1.0 503']) as adb:
            result=target('tablet','cafe',True,True)
            self.assertFalse(result['ready'] or result['launched'])
            self.assertTrue(all('start' not in call.args[0] for call in adb.call_args_list))

if __name__=='__main__':unittest.main()
