"""How long until it's usable, and what takes the time. Fast card, then weak card."""
from pw import Page
for weak in (False, True):
    with Page(1500, 900, q='?x=1', weak=weak) as p:
        c = p.context.new_cdp_session(p); c.send('Profiler.enable'); c.send('Profiler.setSamplingInterval', {'interval': 2000}); c.send('Profiler.start'); p.reload(); p.wait_for_function('window.ready', timeout=60000); t = p.evaluate('()=>performance.now()'); pr = c.send('Profiler.stop')['profile']
        n = {x['id']: x for x in pr['nodes']}; par = {k: x['id'] for x in pr['nodes'] for k in x.get('children', [])}; tot = {}
        for s, d in zip(pr['samples'], pr['timeDeltas']):
            seen = set()
            while s in n:
                f = n[s]['callFrame']['functionName'] or '(anon:%d)' % n[s]['callFrame']['lineNumber']
                if f not in seen: seen.add(f); tot[f] = tot.get(f, 0) + d / 1000
                s = par.get(s, -1)
        print('weak' if weak else 'fast', 'ready', round(t), 'ms'); print('  ', ', '.join(f'{k} {v:.0f}' for k, v in sorted(tot.items(), key=lambda q: -q[1])[:26]))
