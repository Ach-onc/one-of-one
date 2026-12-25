"""python tools/shot.py [WxH] name "js to run" [name "js" ...]   up to three browsers at a time.
The js sees `w` (window.watch). Add '#q=...' at the end for page settings."""
import sys, subprocess, time; from pw import Page, ROOT
a = sys.argv[1:]; size = '1600x1000'
if a and a[0][0].isdigit() and 'x' in a[0]: size = a.pop(0)
if len(a) > 2:
    jobs = [a[i:i+2] for i in range(0, len(a), 2)]
    for k in range(0, len(jobs), 3):
        for p in [subprocess.Popen([sys.executable, __file__, size, *j]) for j in jobs[k:k+3]]: p.wait()
else:
    W, H = map(int, size.split('x')); js, _, q = a[1].partition('#q=')
    with Page(W, H, q=q or '?still=1&t=36546', touch=W < 700) as p:
        p.wait_for_function('window.ready', timeout=60000); p.evaluate('()=>{const w=window.watch;w.v.ao.configuration.aoSamples=16;' + js + '}'); p.wait_for_timeout(2600); p.screenshot(path=str(ROOT/'shots'/(a[0]+'.png')))
