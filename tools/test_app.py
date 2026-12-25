"""Use the page like a person would.  python tools/test_app.py [part ...]   (all parts at once by default)"""
import sys, subprocess, time; from pw import Page, ROOT
def ok(name, c, info=''): print(('ok   ' if c else 'FAIL ') + name, info, flush=True); return c
W = 'window.watch'
def ready(p): p.wait_for_function('window.ready', timeout=60000); p.wait_for_timeout(400)
def find(p, id):   # a screen point where that part is on top
    return p.evaluate('''id=>{const w=watch,P=w.parts[id];const T=w.v.cam;const pts=[];const b=P.box;for(let i=1;i<14;i++)for(let j=1;j<14;j++){const V=b.min.clone();V.x+=(b.max.x-b.min.x)*i/14;V.y+=(b.max.y-b.min.y)*j/14;V.z=b.max.z;V.add(P.group.position);V.project(T);pts.push([(V.x+1)/2*innerWidth,(1-V.y)/2*innerHeight]);}return pts;}''', id)
def click_part(p, id):
    for x, y in find(p, id):
        if p.evaluate('([x,y])=>document.elementFromPoint(x,y)?.id', [x, y]) != 'c': continue
        p.mouse.move(x, y); p.wait_for_timeout(70)
        if p.evaluate('()=>document.getElementById("tip").textContent') == p.evaluate('i=>watch.parts[i].name', id): p.mouse.click(x, y); p.wait_for_timeout(150); return True
    return False
def t_time():
    with Page(1200, 800) as p:
        ready(p); p.wait_for_timeout(1500)
        r = p.evaluate('''()=>{const d=new Date(),[h,m,s]=watch.hand().map(a=>((-a/6.283185307*360)%360+360)%360),S=d.getSeconds()+d.getMilliseconds()/1000,M=d.getMinutes()+S/60,H=d.getHours()%12+M/60;return [h-H*30,m-M*6,s-S*6].map(x=>((x+540)%360)-180)}''')
        ok('hands show the real time (degrees off: hour, minute, second)', abs(r[0]) < .2 and abs(r[1]) < .3 and abs(r[2]) < 4, [round(x, 2) for x in r])
        a = p.evaluate('()=>[watch.mv.beats,performance.now()]'); p.wait_for_timeout(10000); b = p.evaluate('()=>[watch.mv.beats,performance.now()]')
        ok('beats per second on the page', abs((b[0]-a[0])/(b[1]-a[1])*1000 - 6) < .15, round((b[0]-a[0])/(b[1]-a[1])*1000, 3)); print('     swing', p.evaluate('()=>[watch.mv.amp.toFixed(0),watch.mv.rate.toFixed(1)]'), 'quality level', p.evaluate('()=>watch.level'))
def t_parts(ids=('pallet', 'balance', 'centre')):
    with Page(1500, 950) as p:
        ready(p); p.wait_for_timeout(800)
        ok('click a part shows its card', click_part(p, 'balanceCock') and p.locator('#cname').inner_text() == 'Balance cock'); p.keyboard.press('Escape')
        ok('pick the pallet fork through the movement', click_part(p, 'pallet') and p.locator('#card').is_visible() and p.locator('#cname').inner_text() == 'Pallet fork', p.locator('#cname').inner_text()); p.keyboard.press('Escape')
        # hold the mouse still on the swinging fork: the label must not flicker to what's behind it
        for x, y in find(p, 'pallet'):
            p.mouse.move(x, y); p.wait_for_timeout(70)
            if p.evaluate('()=>document.getElementById("tip").textContent') == 'Pallet fork': break
        names = p.evaluate('()=>new Promise(r=>{const s={};const t=performance.now();(function f(){const n=document.getElementById("tip").textContent;s[n]=(s[n]||0)+1;performance.now()-t<2500?requestAnimationFrame(f):r(s)})()})'); ok('label holds still on the swinging fork', list(names) == ['Pallet fork'], names); p.mouse.move(5, 300)
        for id in ids:
            t0 = p.evaluate('()=>[watch.mv.turns,watch.hand()[1],watch.mv.beats]'); p.evaluate('i=>{watch.select(watch.parts[i])}', id); p.wait_for_timeout(100); p.click('#pull'); p.wait_for_timeout(3500)
            if id == 'pallet': p.screenshot(path=str(ROOT/'shots/pulled.png'))
            t1 = p.evaluate('()=>[watch.mv.turns,watch.hand()[1],watch.mv.beats]'); p.click('#pull'); p.wait_for_timeout(2600); t2 = p.evaluate('()=>watch.mv.beats'); p.wait_for_timeout(1500); t3 = p.evaluate('()=>[watch.mv.beats, watch.mv.turns]')
            ok(f'{id}: out, then back and ticking', 6 <= t3[0] - t2 <= 13 if t3[1] > .05 else id in ('centre', 'click'), f'turns {t0[0]:.2f}->{t1[0]:.2f}, beats while out {t1[2]-t0[2]}, after {t3[0]-t2}' + ('' if t3[1] > .05 else ' (spring empty)')); p.keyboard.press('Escape')
            if t3[1] < .5: p.evaluate('()=>{watch.mv.turns=6;watch.mv.th=2}')
        ok('nothing left out', p.evaluate('()=>watch.mv.gone.size===0&&Object.values(watch.parts).every(q=>q.out<.01)'))
def t_wind():
    with Page(1200, 800) as p:
        ready(p); p.evaluate('()=>{watch.mv.turns=0;for(let i=0;i<12;i++)watch.mv.advance(10);}'); p.wait_for_timeout(300); a = p.evaluate('()=>[watch.mv.beats,watch.mv.amp]'); p.wait_for_timeout(1500); b = p.evaluate('()=>watch.mv.beats')
        ok('stops without power', b == a[0], a); bx = p.locator('#wind').bounding_box(); p.mouse.move(bx['x']+20, bx['y']+20); p.mouse.down(); p.wait_for_timeout(2500); p.mouse.up(); t = p.evaluate('()=>watch.mv.turns'); p.wait_for_timeout(2500); c = p.evaluate('()=>watch.mv.beats')
        ok('holding Wind brings it back', 1.5 < t < 4 and 6 <= c - b <= 45, f'turns {t:.2f}, beats {c-b}')
        p.evaluate('()=>{localStorage.setItem("one:last",JSON.stringify({t:Date.now()-72*3.6e6,turns:7}))}'); p.reload(); ready(p); ok('left alone for 3 days: stopped', p.evaluate('()=>watch.mv.turns===0'))
        r = p.evaluate('()=>{const l=JSON.parse(localStorage.getItem("one:last"));return watch.hand()}'); p.wait_for_timeout(1500); r2 = p.evaluate('()=>watch.hand()'); ok('and the hands stay where it died', all(abs(a-b) < .02 for a, b in zip(r, r2)))
        p.evaluate('()=>{watch.mv.turns=6;watch.mv.th=2;watch.sync(true)}'); p.mouse.move(300, 300); p.wait_for_timeout(16000); ok('controls step aside', p.evaluate('()=>getComputedStyle(document.getElementById("bar")).opacity') == '0'); p.mouse.move(320, 320); p.wait_for_timeout(1200); ok('and come back', p.evaluate('()=>getComputedStyle(document.getElementById("bar")).opacity') == '1')
def t_ui():
    with Page(1300, 850) as p:
        ready(p); p.click('#engr'); p.fill('#ename', 'Test Name'); p.keyboard.press('Enter'); p.wait_for_timeout(1800); p.screenshot(path=str(ROOT/'shots/engrave.png')); p.reload(); ready(p); ok('engraving is remembered', p.evaluate('()=>localStorage.getItem("one:name")') == '"Test Name"')
        p.click('text=Very slow'); p.wait_for_timeout(1500); p.click('text=Real time'); p.wait_for_timeout(2500); r = p.evaluate('()=>{const d=new Date();return ((-watch.hand()[1]/6.283185307*60)%60+60)%60-(d.getMinutes()+d.getSeconds()/60)}'); ok('back to real time resets the hands', abs(r) < .06, round(r, 3))
        p.click('#hbtn'); p.wait_for_timeout(5000); print('     health:', p.locator('#health').inner_text().replace('\n', ' | ')); p.screenshot(path=str(ROOT/'shots/health.png')); p.click('#hbtn')
        p.click('#tour'); 
        for i in range(6): p.wait_for_timeout(2600); p.screenshot(path=str(ROOT/f'shots/tour{i+1}.png')); p.click('#tnext')
        p.wait_for_timeout(900); ok('tour ends cleanly', p.locator('#bar').is_visible() and not p.locator('#cap').is_visible())
        c = p.locator('#c'); p.mouse.move(400, 300); p.mouse.down(); p.mouse.move(600, 380, steps=6); p.mouse.up(); ok('dragging turns it', abs(p.evaluate('()=>watch.goal.yaw')) > .5); [p.mouse.wheel(0, -120) for _ in range(4)]; p.wait_for_timeout(300); ok('scrolling zooms', p.evaluate('()=>watch.goal.d') < .8)
def t_photo():
    with Page(1200, 750) as p:
        ready(p); p.click('#photo'); p.wait_for_function('window.developed', timeout=60000); ok('photo develops', p.locator('#save').is_visible(), p.locator('#devt').inner_text())
        with p.expect_download() as d: p.click('#save')
        d.value.save_as(str(ROOT/'shots/saved.png')); from PIL import Image; im = Image.open(ROOT/'shots/saved.png'); ok('saved picture is real', im.size[0] >= 2400 and len(set(im.resize((40, 25)).convert('RGB').getdata())) > 200, im.size)
        p.click('#resume'); p.wait_for_timeout(1500); a = p.evaluate('()=>watch.mv.beats'); p.wait_for_timeout(1500); ok('ticking again after the photo', p.evaluate('()=>watch.mv.beats') - a in range(7, 14))
def t_pulled():   # odd orders: take everything out, put everything back
    with Page(1500, 900) as p:
        ready(p); p.evaluate('()=>{watch.pull(watch.parts.bezel)}'); p.wait_for_timeout(300); p.click('#flat'); p.wait_for_timeout(5500); p.screenshot(path=str(ROOT/'shots/all_out.png')); p.click('#home'); p.wait_for_timeout(5600); p.evaluate('()=>{watch.mv.turns=6}'); p.wait_for_timeout(2500); a = p.evaluate('()=>watch.mv.beats'); p.wait_for_timeout(2000)
        ok('everything out and back, still ticks', 10 <= p.evaluate('()=>watch.mv.beats') - a <= 16 and p.evaluate('()=>Object.values(watch.parts).every(q=>q.out<.01)')); p.evaluate('()=>watch.sync(true)'); p.wait_for_timeout(300)
        r = p.evaluate('()=>{const d=new Date();return (((-watch.hand()[1]/6.283185307*60-(d.getMinutes()+d.getSeconds()/60))%60)+90)%60-30}'); ok('and shows the right time', abs(r) < .06, round(r, 3))
T = {'photo': t_photo, 'pulled': t_pulled, 'time': t_time, 'parts': t_parts, 'parts2': lambda: t_parts(('spring', 'click', 'escape')), 'wind': t_wind, 'ui': t_ui}
if __name__ == '__main__':
    a = sys.argv[1:]
    if len(a) == 1: T[a[0]]()
    else:
        # four at a time, so the graphics card isn't overloaded and timings stay honest; longest first
        from concurrent.futures import ThreadPoolExecutor; import time
        ks = a or ['ui', 'wind', 'parts2', 'parts', 'pulled', 'time', 'photo']
        def run(k): t = time.time(); return k, subprocess.run([sys.executable, __file__, k], capture_output=True, text=True, encoding='utf-8'), time.time() - t
        with ThreadPoolExecutor(4) as ex:
            for k, q, t in ex.map(run, ks): print(f'[{k} {t:.0f}s]' + (' FAIL crashed' if q.returncode else '')); print('\n'.join(l for l in (q.stdout + (q.stderr if q.returncode else '')).splitlines() if 'X3595' not in l), flush=True)
