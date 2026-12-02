"""SPARK local companion. Run: python server.py (Python 3.10+)."""
import argparse
import html
import http.client
import io
import ipaddress
import json
import mimetypes
import re
import socket
import ssl
import threading
import time
import uuid
import wave
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit, urljoin, parse_qs, urlencode, unquote

ROOT=Path(__file__).resolve().parent
DATA=ROOT/'library_data'
DATA.mkdir(exist_ok=True)
MAX_BYTES=100*1024*1024
AUDIO={'.wav','.mp3','.flac','.ogg','.aiff','.aif','.m4a','.aac'}
ARCHIVE={'.zip','.rar','.7z'}
LOCK=threading.Lock()
ANALYSIS_LOCK=threading.Lock()

class PublicHTTPS(http.client.HTTPSConnection):
    """Connect to a validated public IP, retain TLS hostname verification."""
    def connect(self):
        addresses=socket.getaddrinfo(self.host,443,type=socket.SOCK_STREAM)
        ips=[a[4][0] for a in addresses]
        if not ips or any(not ipaddress.ip_address(ip).is_global for ip in ips):
            raise ValueError('Private/local network downloads are not allowed.')
        self.sock=socket.create_connection((ips[0],443),timeout=self.timeout)
        self.sock=self._context.wrap_socket(self.sock,server_hostname=self.host)


def remote(url, limit=MAX_BYTES, allowed=None):
    for _ in range(5):
        u=urlsplit(url)
        if u.scheme!='https' or not u.hostname or u.username or u.password or u.port not in (None,443) or len(url)>4096:
            raise ValueError('Use a public HTTPS link without login credentials.')
        if allowed and u.hostname not in allowed:
            raise ValueError('Unexpected redirect outside Reddit.')
        conn=PublicHTTPS(u.hostname,timeout=25,context=ssl.create_default_context())
        try:
            conn.request('GET',(u.path or '/')+('?' +u.query if u.query else ''),headers={'User-Agent':'FLSpark/0.2 (local sample discovery prototype)','Accept':'application/json' if allowed else '*/*'})
            res=conn.getresponse()
            if res.status in (301,302,303,307,308):
                url=urljoin(url,res.getheader('Location','')); continue
            if res.status!=200:
                if allowed and res.status in (401,403,429):
                    raise ValueError('Reddit blocked or rate-limited this request. Open Reddit search instead; no login or bot-check bypass is attempted.')
                raise ValueError('The source returned HTTP %s. Open its page manually.'%res.status)
            if int(res.getheader('Content-Length','0'))>limit:
                raise ValueError('File is larger than the 100 MB limit.')
            buf=io.BytesIO(); deadline=time.monotonic()+75
            while True:
                chunk=res.read(65536)
                if not chunk: break
                buf.write(chunk)
                if buf.tell()>limit: raise ValueError('Response exceeds the size limit.')
                if time.monotonic()>deadline: raise ValueError('Download timed out.')
            return buf.getvalue(), res.getheader('Content-Type','').split(';')[0].lower(),url
        finally: conn.close()
    raise ValueError('Too many redirects. Use the final direct download link.')


def read_meta(id):
    if not re.fullmatch('[a-f0-9]{32}',id): raise ValueError('Invalid file ID.')
    p=DATA/(id+'.json')
    if not p.exists(): raise ValueError('File not found in your library.')
    return json.loads(p.read_text('utf-8'))


def store_file(blob,filename,source='',kind='import'):
    ext=Path(filename).suffix.lower()
    if ext not in AUDIO|ARCHIVE: raise ValueError('Choose a supported audio file or sample archive.')
    id=uuid.uuid4().hex
    safe=re.sub(r'[^\w .()\-]','_',Path(filename).name)[:140]
    (DATA/(id+ext)).write_bytes(blob)
    meta={'id':id,'name':safe,'ext':ext,'size':len(blob),'source':source,'kind':kind,'created':time.time(),'audio':ext in AUDIO}
    (DATA/(id+'.json')).write_text(json.dumps(meta),'utf-8')
    return meta


def search_reddit(q,sub):
    if sub not in ('Drumkits','FreeSounds','Samplepacks'): raise ValueError('Choose a listed community.')
    query=q.strip()[:120] or 'free one shot'
    url='https://www.reddit.com/r/'+sub+'/search.json?'+urlencode({'q':query,'restrict_sr':'on','sort':'relevance','limit':20,'raw_json':1})
    raw,_,_=remote(url,limit=3*1024*1024,allowed={'www.reddit.com','reddit.com'})
    listing=json.loads(raw)
    results=[]
    for child in listing.get('data',{}).get('children',[]):
        d=child.get('data',{})
        if d.get('over_18'): continue
        title=d.get('title','')
        if re.search(r'\b(leak(?:ed)?|pirat(?:e|ed)|crack(?:ed)?|paid kit dump)\b',title,re.I): continue
        links=[d.get('url_overridden_by_dest',d.get('url',''))]
        links+=re.findall(r'https://[^\s<>\[\]()"\x27]+',html.unescape(d.get('selftext','')))
        clean=[]
        for link in links:
            u=urlsplit(link)
            if u.scheme!='https' or not u.hostname or u.username or u.password: continue
            if u.hostname.endswith('reddit.com') or u.hostname.endswith('redd.it'): continue
            if link in [x['url'] for x in clean]: continue
            ext=Path(unquote(u.path)).suffix.lower()
            clean.append({'url':link,'host':u.hostname,'direct':ext in AUDIO|ARCHIVE,'audio':ext in AUDIO})
        results.append({'title':title,'subreddit':d.get('subreddit',sub),'author':d.get('author',''),'score':d.get('score',0),'post':'https://www.reddit.com'+d.get('permalink',''),'text':d.get('selftext','')[:450],'links':clean[:8]})
    return {'items':results,'query':query,'notice':'A free label is not a license. Check the creator’s terms before downloading or releasing music.'}


class Handler(BaseHTTPRequestHandler):
    server_version='Spark/0.2'
    def log_message(self,fmt,*args):
        # Do not log signed source URLs or audio data.
        print('%s %s'%(self.command,urlsplit(self.path).path),flush=True)
    def send(self,status,blob,ctype='application/json',filename=None):
        self.send_response(status)
        self.send_header('Content-Type',ctype)
        self.send_header('Content-Length',str(len(blob)))
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Referrer-Policy','no-referrer')
        self.send_header('Cache-Control','no-store')
        if filename:
            self.send_header('Content-Disposition','attachment; filename="'+re.sub('[^A-Za-z0-9_. -]','_',filename)+'"')
        self.end_headers()
        try: self.wfile.write(blob)
        except (BrokenPipeError,ConnectionResetError): pass
    def js(self,obj,status=200): self.send(status,json.dumps(obj).encode())
    def body(self):
        if self.headers.get('X-Beat-Lab')!='1': raise ValueError('Use the SPARK app to make this request.')
        length=int(self.headers.get('Content-Length','0'))
        if length<=0 or length>MAX_BYTES: raise ValueError('File/request size must be between 1 byte and 100 MB.')
        raw=self.rfile.read(length)
        if len(raw)!=length: raise ValueError('Incomplete upload.')
        return raw
    def do_GET(self):
        try:
            u=urlsplit(self.path); q=parse_qs(u.query); path=u.path
            if path in ('/','/index.html','/sample-lab.html'):
                file=ROOT/('index.html' if path=='/' else path[1:])
                return self.send(200,file.read_bytes(),'text/html; charset=utf-8')
            if path=='/api/health': return self.js({'ok':True,'version':'0.2','local':True})
            if path=='/api/library':
                items=[]
                for p in DATA.glob('*.json'):
                    if '.analysis.' not in p.name:
                        try: items.append(json.loads(p.read_text('utf-8')))
                        except Exception: pass
                return self.js({'items':sorted(items,key=lambda i:i['created'],reverse=True)})
            if path=='/api/reddit': return self.js(search_reddit(q.get('q',[''])[0],q.get('sub',['Drumkits'])[0]))
            if path in ('/api/file','/api/export','/api/result'):
                id=q.get('id',[''])[0]; meta=read_meta(id)
                if path=='/api/file':
                    blob=(DATA/(id+meta['ext'])).read_bytes()
                    preview=q.get('preview',['0'])[0]=='1' and meta['audio']
                    return self.send(200,blob,mimetypes.guess_type(meta['name'])[0] or 'application/octet-stream',None if preview else meta['name'])
                p=DATA/(id+'.analysis.json')
                if not p.exists(): raise ValueError('Analyze this audio first.')
                data=json.loads(p.read_text('utf-8'))
                if path=='/api/result': return self.js(data)
                from audio_engine import make_midi
                part=q.get('part',['all'])[0]
                if part not in ('all','chords','melody','drums','json'): raise ValueError('Unknown export type.')
                if part=='json': return self.send(200,p.read_bytes(),'application/json','spark-analysis.json')
                return self.send(200,make_midi(data,part),'audio/midi','spark-estimated-'+part+'.mid')
            self.js({'error':'Not found'},404)
        except Exception as e: self.js({'error':str(e)},400)
    def do_POST(self):
        try:
            path=urlsplit(self.path).path
            raw=self.body()
            if path=='/api/upload':
                filename=unquote(self.headers.get('X-Filename','audio.wav'))
                if Path(filename).suffix.lower() not in AUDIO: raise ValueError('Upload a WAV, MP3, FLAC, OGG, AIFF, AAC or M4A file.')
                return self.js(store_file(raw,filename))
            if path=='/api/download':
                d=json.loads(raw)
                if d.get('permission') is not True: raise ValueError('Confirm that you have permission to download the file.')
                url=d.get('url','')
                ext=Path(unquote(urlsplit(url).path)).suffix.lower()
                if ext not in AUDIO|ARCHIVE: raise ValueError('Use a direct audio/archive link. Google Drive, Mega, Dropbox share pages and other landing pages must be opened manually.')
                blob,ctype,final=remote(url)
                if ctype in ('text/html','application/xhtml+xml','application/javascript','text/javascript'):
                    raise ValueError('This is a web page, not a direct audio or archive download.')
                valid=(blob[:4]==b'PK\x03\x04' if ext=='.zip' else blob.startswith(b'Rar!') if ext=='.rar' else blob.startswith(b'7z\xbc\xaf\x27\x1c') if ext=='.7z' else True)
                if not valid: raise ValueError('The download did not match the expected archive format.')
                return self.js(store_file(blob,unquote(urlsplit(url).path).split('/')[-1],url,'download'))
            if path=='/api/analyze':
                d=json.loads(raw); id=d['id']; meta=read_meta(id)
                if not meta['audio']: raise ValueError('Extract archives manually, then import an audio file.')
                if not ANALYSIS_LOCK.acquire(blocking=False): return self.js({'error':'Another analysis is running. Please wait.'},409)
                try:
                    from audio_engine import analyze
                    data=analyze(DATA/(id+meta['ext']),d.get('start',0),d.get('duration',30),d.get('bpm',0))
                    data['file_id']=id; data['file_name']=meta['name']
                    (DATA/(id+'.analysis.json')).write_text(json.dumps(data),'utf-8')
                    return self.js(data)
                finally: ANALYSIS_LOCK.release()
            if path=='/api/chop':
                d=json.loads(raw); id=d['id']; meta=read_meta(id)
                from audio_engine import load_audio,SR
                import soundfile as sf
                start=max(0,float(d['start'])); end=float(d['end'])
                if not 0.03<=end-start<=60: raise ValueError('Select a chop from 0.03 to 60 seconds.')
                x,_=load_audio(DATA/(id+meta['ext']),start,max(4,end-start))
                x=x[:int((end-start)*SR)]
                if not len(x): raise ValueError('Empty chop.')
                # Tiny fades reduce clicks; mono 22.05 kHz analysis-quality export.
                import numpy as np
                fade=min(110,len(x)//2)
                x[:fade]*=np.linspace(0,1,fade); x[-fade:]*=np.linspace(1,0,fade)
                buf=io.BytesIO(); sf.write(buf,x,SR,format='WAV',subtype='PCM_16')
                return self.send(200,buf.getvalue(),'audio/wav','spark-chop.wav')
            if path=='/api/demo':
                # An original synthetic test pattern, never a scraped song.
                import numpy as np
                import soundfile as sf
                sr=22050; bpm=120; duration=8; x=np.zeros(sr*duration)
                rng=np.random.default_rng(7)
                for b,(root,third) in enumerate([(57,3),(53,4),(48,4),(55,4)]):
                    t=np.arange(sr*2)/sr
                    chord=sum(np.sin(2*np.pi*440*2**((p-69)/12)*t) for p in [root,root+third,root+7])*.08
                    chord*=np.minimum(t*20,1)*np.minimum((2-t)*20,1)
                    x[b*sr*2:(b+1)*sr*2]+=chord
                for t0 in np.arange(0,duration,.5):
                    t=np.arange(int(sr*.18))/sr; a=np.sin(2*np.pi*(70*t+30*.025*(1-np.exp(-t/.025))))*np.exp(-t*24)*.5
                    i=int(t0*sr); x[i:i+len(a)]+=a
                for t0 in np.arange(.25,duration,.5):
                    a=rng.normal(0,.05,int(sr*.045))*np.exp(-np.arange(int(sr*.045))/sr*95)
                    i=int(t0*sr);x[i:i+len(a)]+=a
                buf=io.BytesIO();sf.write(buf,x,sr,format='WAV',subtype='PCM_16')
                return self.js(store_file(buf.getvalue(),'SPARK original test loop.wav',kind='demo'))
            self.js({'error':'Not found'},404)
        except Exception as e: self.js({'error':str(e)},400)


if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--port',type=int,default=8001);p.add_argument('--host',default='127.0.0.1');a=p.parse_args()
    print('SPARK: http://localhost:%s/sample-lab.html'%a.port,flush=True)
    print('Files stay in '+str(DATA)+'. Ctrl+C stops the helper.',flush=True)
    ThreadingHTTPServer((a.host,a.port),Handler).serve_forever()
