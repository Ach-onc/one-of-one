"""Does the page find a smooth quality level on each graphics chip?"""
import sys, subprocess; from pw import Page
if len(sys.argv) == 1:
    for k in ('strong', 'weak'): subprocess.run([sys.executable, __file__, k])
else:
    with Page(1707, 960, scale=1.5, weak=sys.argv[1] == 'weak') as p:
        p.wait_for_function('window.ready', timeout=60000); r = []
        for _ in range(5): a = p.evaluate('()=>[watch.frames,performance.now()]'); p.wait_for_timeout(3000); b = p.evaluate('()=>[watch.frames,performance.now(),watch.level]'); r.append((round((b[0]-a[0])/(b[1]-a[1])*1000), b[2]))
        print(sys.argv[1], '(frames a second, quality level) over time:', r)
