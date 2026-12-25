"""Render the film.  python tools/film.py part K OF   (one slice)   |   python tools/film.py join OF   |   python tools/film.py test"""
import sys, subprocess, base64, json, time; from pw import Page, ROOT
W, H, FPS, N = 1080, 1920, 30, 32
out = ROOT/'shots'/'film'; out.mkdir(parents=True, exist_ok=True)
def page(): return Page(540, 960, q='?still=1&t=36520&dt=0.016&q=0')
def boot(p): p.wait_for_function('window.ready', timeout=60000); p.evaluate((ROOT/'tools/film.js').read_text('utf-8')); p.evaluate(f'()=>FILM.init({W},{H})')
m = sys.argv[1]
if m == 'test':
    with page() as p:
        boot(p); done = 0
        for s in (1, 5, 8, 11.5, 14, 17, 22, 27): n = int(s*FPS); p.evaluate(f'()=>FILM.skip({n-done},{FPS})'); (out/f'test{s}.jpg').write_bytes(base64.b64decode(p.evaluate(f'()=>FILM.frame({FPS},{N})'))); done = n+1
elif m == 'part':
    k, of = int(sys.argv[2]), int(sys.argv[3]); total = 28*FPS; a, b = total*k//of, total*(k+1)//of; t = time.time()
    ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-crf', '14', '-preset', 'fast', '-pix_fmt', 'yuv420p', str(out/f'p{k}.mp4')], stdin=subprocess.PIPE)
    with page() as p:
        boot(p); a and p.evaluate(f'()=>FILM.skip({a},{FPS})')
        for i in range(a, b): ff.stdin.write(base64.b64decode(p.evaluate(f'()=>FILM.frame({FPS},{N})')))
        if k == of-1: p.evaluate('()=>0')
    ff.stdin.close(); ff.wait(); print('part', k, b-a, 'frames', round(time.time()-t), 's')
elif m == 'events':
    with page() as p: boot(p); p.evaluate(f'()=>FILM.skip({28*FPS},{FPS})'); (out/'events.json').write_text(json.dumps(p.evaluate('()=>FILM.ev')))
elif m == 'join':
    import numpy as np, wave
    of = int(sys.argv[2]); ev = json.loads((out/'events.json').read_text()); sr = 48000; L = np.zeros(sr*29); rng = np.random.default_rng(3); noise = rng.uniform(-1, 1, sr)
    def knock(t, vol, fs, dur, nf, slow=1.0):
        n = int(dur*slow*sr); i = int(t*sr); 
        if i+n >= len(L): return
        x = np.arange(n)/sr; y = np.zeros(n)
        F = np.fft.rfft(noise[:n]*1.0); fr = np.fft.rfftfreq(n, 1/sr); q = nf/slow; F *= np.exp(-((fr-q)/(q*.45))**2); z = np.fft.irfft(F, n); z /= (np.abs(z).max() or 1)
        y += z*np.exp(-x/(dur*slow)*13)*.8
        for f, a in fs: y += a*np.sin(2*np.pi*f/slow*x)*np.exp(-x/(dur*slow)*7)
        L[i:i+n] += vol*y
    for t, ty, d, sp in ev:
        s = 1 if sp > .5 else 1.7; u = 1 if d else 1.07
        if ty == 'unlock': knock(t, .16, [(3150*u, .25), (5200, .12)], .012, 4200, s)
        if ty == 'impulse': knock(t, .10, [(4100*u, .2)], .010, 6100, s)
        if ty == 'lock': knock(t, .34, [(2480*u, .32), (4350*u, .22), (6900, .1)], .028, 5200, s)
        if ty == 'click': knock(t, .22, [(1750, .5), (3300, .3)], .03, 2600)
    ir = rng.normal(0, 1, (2, int(.5*sr)))*np.exp(-np.arange(int(.5*sr))/sr*14); st = []
    for c in range(2): w = np.fft.irfft(np.fft.rfft(L, 2**21)*np.fft.rfft(ir[c], 2**21), 2**21)[:len(L)]; st.append(L + .05*w)
    A = np.stack(st, 1)[:28*sr]; A *= .8/np.abs(A).max(); A[-sr//2:] *= np.linspace(1, 0, sr//2)[:, None]
    with wave.open(str(out/'a.wav'), 'wb') as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(sr); f.writeframes((A*32767).astype('<i2').tobytes())
    (out/'list.txt').write_text(''.join(f"file 'p{i}.mp4'\n" for i in range(of)))
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', str(out/'list.txt'), '-i', str(out/'a.wav'), '-vf', 'fade=t=in:st=0:d=0.5,fade=t=out:st=27.4:d=0.6', '-c:v', 'libx264', '-crf', '17', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', str(ROOT/'one-of-one-film.mp4')]); print('film done')
