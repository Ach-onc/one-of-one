"""Double-click the launcher for real, look at which graphics card it got, take a picture, close it again."""
import subprocess, time; from pw import ROOT
from playwright.sync_api import sync_playwright
subprocess.Popen(['cmd', '/c', str(ROOT/'Open the watch.bat'), '--remote-debugging-port=9333'], cwd=ROOT.parent)
with sync_playwright() as p:
    for _ in range(30):
        try: b = p.chromium.connect_over_cdp('http://127.0.0.1:9333'); break
        except Exception: time.sleep(.5)
    pg = [x for c in b.contexts for x in c.pages if 'one-of-one' in x.url][0]; pg.wait_for_function('window.ready', timeout=30000); pg.wait_for_timeout(5000)
    print(pg.url[:60], pg.evaluate('()=>[watch.v.gpu.slice(0,60),"level "+watch.level,innerWidth+"x"+innerHeight+" @"+devicePixelRatio,document.title]'))
    f = pg.evaluate('()=>watch.frames'); pg.wait_for_timeout(2000); print('fps', (pg.evaluate('()=>watch.frames')-f)/2); pg.screenshot(path=str(ROOT/'shots/launched.png'))
    s = b.new_browser_cdp_session(); s.send('Browser.close')
