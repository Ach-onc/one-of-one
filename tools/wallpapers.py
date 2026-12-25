"""Four 4K wallpapers from photo mode, all at once."""
import sys, subprocess; from pw import Page, ROOT
S = {'front': "Object.assign(w.goal,{yaw:-.16,pitch:.1,d:1.12})", 'close': "Object.assign(w.goal,{yaw:-.32,pitch:-.3,d:.34,x:-1.2,y:-6.6,z:3})", 'parts': "w.layFlat()", 'night': "Object.assign(w.goal,{yaw:-.2,pitch:.08,d:1.05});w.night=1"}
(ROOT/'wallpapers').mkdir(exist_ok=True)
if len(sys.argv) == 1: 
    for a in (['front', 'close'], ['parts', 'night']): [q.wait() for q in [subprocess.Popen([sys.executable, __file__, k]) for k in a]]
else:
    k = sys.argv[1]
    with Page(1920, 1080, q='?still=1&t=36518&q=0') as p:
        p.wait_for_function('window.ready'); p.evaluate('()=>{const w=watch;document.getElementById("bar").style.display="none";' + S[k] + '}'); p.wait_for_timeout(6500 if k == 'parts' else 3000); p.evaluate('()=>{watch.shoot()}'); p.wait_for_function('window.developed', timeout=120000)
        with p.expect_download() as d: p.click('#save')
        d.value.save_as(str(ROOT/'wallpapers'/f'{k}.png')); print(k, 'done')
