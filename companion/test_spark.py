"""Run: python -m unittest -v test_spark.py. Synthetic/mocked tests only."""
import io
import json
import tempfile
import threading
import unittest
import urllib.request
import urllib.error
import wave
from pathlib import Path
from unittest.mock import patch
import numpy as np
import soundfile as sf
import server
from audio_engine import analyze, make_midi


class AnalysisTests(unittest.TestCase):
    def test_isolated_a4(self):
        with tempfile.TemporaryDirectory() as td:
            p=Path(td)/'tone.wav';t=np.arange(22050*4)/22050
            sf.write(p,.5*np.sin(2*np.pi*440*t),22050)
            d=analyze(p,duration=4,bpm_override=120)
            self.assertTrue(d['melody'])
            self.assertEqual(max(d['melody'],key=lambda n:n['end']-n['start'])['pitch'],69)
            self.assertEqual(d['bpm'],120)
            self.assertEqual(make_midi(d)[:4],b'MThd')
    def test_silence_rejected(self):
        with tempfile.TemporaryDirectory() as td:
            p=Path(td)/'silent.wav';sf.write(p,np.zeros(22050*4),22050)
            with self.assertRaisesRegex(ValueError,'silent'): analyze(p)
    def test_private_network_blocked(self):
        conn=server.PublicHTTPS('example.com',timeout=2)
        with patch('socket.getaddrinfo',return_value=[(2,1,6,'',('127.0.0.1',443))]):
            with self.assertRaisesRegex(ValueError,'Private/local'):conn.connect()
    def test_http_source_rejected(self):
        with self.assertRaisesRegex(ValueError,'HTTPS'):server.remote('http://example.com/a.wav')


class LocalApiTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp=tempfile.TemporaryDirectory();cls.old_data=server.DATA
        server.DATA=Path(cls.temp.name)
        cls.http=server.ThreadingHTTPServer(('127.0.0.1',0),server.Handler)
        cls.thread=threading.Thread(target=cls.http.serve_forever,daemon=True);cls.thread.start()
        cls.base='http://127.0.0.1:'+str(cls.http.server_port)
    @classmethod
    def tearDownClass(cls):
        cls.http.shutdown();cls.http.server_close();server.DATA=cls.old_data;cls.temp.cleanup()
    def post(self,path,data,headers=None):
        return urllib.request.urlopen(urllib.request.Request(self.base+path,data=json.dumps(data).encode(),headers=headers or {'X-Beat-Lab':'1','Content-Type':'application/json'}),timeout=30)
    def test_demo_analysis_and_export(self):
        f=json.load(self.post('/api/demo',{}))
        d=json.load(self.post('/api/analyze',{'id':f['id'],'duration':8,'bpm':120}))
        self.assertEqual([c['name'] for c in d['chords']][::2],['Am','F','C','G'])
        for part in ('melody','chords','drums','all'):
            midi=urllib.request.urlopen(self.base+'/api/export?id='+f['id']+'&part='+part).read()
            self.assertEqual(midi[:4],b'MThd')
            self.assertIn(b'MTrk',midi)
        chop=self.post('/api/chop',{'id':f['id'],'start':.5,'end':1}).read()
        with wave.open(io.BytesIO(chop)) as w:
            self.assertEqual(w.getframerate(),22050)
            self.assertEqual(w.getnframes(),11025)
    def test_download_requires_permission(self):
        with self.assertRaises(urllib.error.HTTPError) as ctx:
            self.post('/api/download',{'url':'https://example.com/kit.zip'})
        self.assertIn(b'permission',ctx.exception.read())
    def test_mocked_pack_download_and_library(self):
        # No real third-party files are downloaded by this test.
        with patch('server.remote',return_value=(b'PK\x03\x04test','application/zip','https://example.com/kit.zip')):
            f=json.load(self.post('/api/download',{'url':'https://example.com/kit.zip','permission':True}))
        self.assertFalse(f['audio'])
        self.assertEqual((server.DATA/(f['id']+'.zip')).read_bytes(),b'PK\x03\x04test')
    def test_html_disguised_as_pack_rejected(self):
        with patch('server.remote',return_value=(b'<html>login</html>','text/html','https://example.com/kit.zip')):
            with self.assertRaises(urllib.error.HTTPError):self.post('/api/download',{'url':'https://example.com/kit.zip','permission':True})
    def test_no_csrf_header_rejected(self):
        with self.assertRaises(urllib.error.HTTPError):self.post('/api/demo',{},headers={'Content-Type':'application/json'})
    def test_path_traversal_not_served(self):
        with self.assertRaises(urllib.error.HTTPError):urllib.request.urlopen(self.base+'/../server.py')

if __name__=='__main__':unittest.main()
