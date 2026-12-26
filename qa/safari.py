"""Desktop Safari smoke test. Run on a Mac with WebDriver already enabled.
Exit 2 = environment/session unavailable, 1 = failure after navigation.
"""
import json, re, subprocess, time, threading, urllib.request, urllib.error
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / 'dist'
DRIVER = 'http://127.0.0.1:4444'
ELEMENT = 'element-6066-11e4-a52e-4f735466cecf'


class Files(SimpleHTTPRequestHandler):
    # Safari requests the first two bytes of MP4s before playback.
    def do_GET(self):
        p = Path(self.translate_path(self.path)).resolve()
        if ROOT not in p.parents and p != ROOT:
            return self.send_error(403)
        r = re.fullmatch(r'bytes=(\d+)-(\d*)', self.headers.get('Range', ''))
        if not r or not p.is_file():
            return super().do_GET()
        size = p.stat().st_size
        a, b = int(r[1]), min(int(r[2] or size-1), size-1)
        if a > b:
            return self.send_error(416)
        self.send_response(206)
        self.send_header('Content-Type', self.guess_type(str(p)))
        self.send_header('Accept-Ranges', 'bytes')
        self.send_header('Content-Range', f'bytes {a}-{b}/{size}')
        self.send_header('Content-Length', str(b-a+1))
        self.end_headers()
        with p.open('rb') as f:
            f.seek(a)
            try:
                self.wfile.write(f.read(b-a+1))
            except (ConnectionError, BrokenPipeError):
                pass

    def log_message(self, *args):
        pass


def wd(path, body=None, method=None):
    req = urllib.request.Request(DRIVER + path, None if body is None else json.dumps(body).encode(),
                                 headers={'Content-Type':'application/json'}, method=method)
    try:
        with urllib.request.urlopen(req, timeout=40) as res:
            return json.loads(res.read() or b'{}').get('value')
    except urllib.error.HTTPError as e:
        raise RuntimeError(e.read().decode()[:500]) from e


def until(fn, label, timeout=9):
    end = time.monotonic() + timeout
    while time.monotonic() < end:
        result = fn()
        if result:
            return result
        time.sleep(.15)
    raise AssertionError(label)


def test(s, url):
    def click(selector):
        el = wd(s+'/element', {'using':'css selector', 'value':selector})
        wd(s+'/element/'+el[ELEMENT]+'/click', {})

    def js(expr):
        prefix = """const q=x=>document.querySelector(x), a=q('section.active'),
        visible=e=>{if(!e)return false;const r=e.getBoundingClientRect();
        return r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight&&r.left>=-1&&r.right<=innerWidth+1&&
        getComputedStyle(e).visibility!=='hidden'&&getComputedStyle(e).opacity!=='0'};"""
        return wd(s+'/execute/sync', {'script':prefix+'return ('+expr+')','args':[]})

    def wait(expr, timeout=9):
        return until(lambda:js(expr),expr,timeout)

    def action(name):
        click(f'section.active [data-a="{name}"]')

    wd(s+'/url', {'url':url})
    wait("visible(q('section.active h1'))")
    print('Safari viewport', js('[innerWidth,innerHeight,navigator.userAgent]'))
    wait("!document.body.hasAttribute('data-scroll-story')")
    click('section.active [data-a="film"]')
    wait("visible(q('dialog video'))&&q('dialog video').currentTime>.15&&q('dialog video').videoWidth>0",18)
    print('Safari film',wait("q('dialog video').duration>65&&q('dialog video').duration"))
    click('dialog [data-a="close"]')
    gl, switches = [], 0
    capable = js("!!document.createElement('canvas').getContext('webgl2')")
    for n in range(1,25):
        if n==1:
            action('next')
        else:
            click('footer [data-a="next"]')
        wait(f"+document.body.dataset.plan==={n}&&a&&+getComputedStyle(a).opacity>.98&&visible(a.querySelector('h2'))")
        wait("document.documentElement.scrollWidth<=innerWidth+1&&[...a.querySelectorAll('img')].every(i=>i.complete&&i.naturalWidth>0)")
        print(n, js("a.querySelector('h2').innerText.replace(/\\s+/g,' ')"),flush=True)
        if 9<=n<=12:
            wait("!!a.querySelector('.offline')||a.querySelector('.loading').hidden",22)
            if not capable:
                wait("visible(a.querySelector('.offline img'))")
                print('::warning::Safari runner has no WebGL2, static fallback only', n)
                continue
            wait("""(()=>{const c=a.querySelector('canvas'),g=c?.getContext('webgl2');
              return visible(c)&&g&&!g.isContextLost()&&g.drawingBufferWidth>1&&g.drawingBufferHeight>1})()""")
            gl.append(n)
            action('set1')
            wait("""a.querySelector('[data-a=set1]').getAttribute('aria-pressed')==='true'""")
            if n==9:
                action('phase2')
                wait("a.querySelector('.phase').innerText.includes('GLUT4')")
                t=js("a.querySelector('.timeline').value")
                action('play')
                wait(f"a.querySelector('.timeline').value!=='{t}'")
                action('play')
            if n==11:
                for i in range(4):
                    action('organ'+str(i))
                    wait(f"a.querySelector('[data-a=organ{i}]').getAttribute('aria-pressed')==='true'&&visible(a.querySelector('.exchange'))")
                action('view')
                wait("visible(a.querySelector('.relations'))")
        count={2:3,4:2,7:2,13:2,15:3,16:2,18:4,19:2,21:2,22:3}.get(n,0)
        answers=set()
        for i in range(count):
            action('set'+str(i))
            wait(f"a.querySelector('[data-a=set{i}]').getAttribute('aria-pressed')==='true'&&visible(a.querySelector('.answer'))")
            answers.add(js("a.querySelector('.answer').innerText.trim()"))
            if n in (18,22):
                image = (['pressure','lipids','smoke','family'] if n==18 else ['walk','food','sleep'])[i]
                wait(f"[a.querySelector('.artwork')].every(im=>im.src.endsWith('/{image}.webp')&&im.complete&&im.naturalWidth>0&&im.clientHeight>0)")
            if n==15:
                wait("a.querySelectorAll('.plot .trace[d]').length===2")
            switches += 1
        if len(answers)!=count or '' in answers:
            raise AssertionError(f'Invalid explanations for {n}')
    for i in range(3):
        action('q'+str(i))
        wait(f"visible(a.querySelector('[data-a=q{i}] small'))")
    print('Safari desktop · plans 24 · states',switches,'· WebGL2',gl,'· questions 3')


def main():
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Files,directory=str(ROOT))) as server:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        proc = None
        try:
            try:
                proc=subprocess.Popen(['/usr/bin/safaridriver','--port','4444'])
                def ready():
                    if proc.poll() is not None:
                        raise RuntimeError('safaridriver exited')
                    try:
                        return wd('/status') is not None
                    except urllib.error.URLError:
                        return False
                until(ready,'safaridriver unavailable',12)
                session=wd('/session',{'capabilities':{'alwaysMatch':{'browserName':'safari'}}})
                s='/session/'+session['sessionId']
            except Exception as e:
                print('::warning::Safari session unavailable. Lecture untested.',e)
                raise SystemExit(2)
            print('Desktop Safari',session['capabilities'].get('browserVersion'))
            try:
                wd(s+'/window/maximize',{})
            except RuntimeError:
                pass
            try:
                test(s,'http://127.0.0.1:%s/'%server.server_port)
            finally:
                try:
                    wd(s,method='DELETE')
                except Exception as e:
                    print('Safari cleanup',e)
        finally:
            if proc and proc.poll() is None:
                proc.terminate()
            server.shutdown()


if __name__=='__main__':
    main()
