"""Three monkeys mash everything for 35 s each, then the watch must still recover. python tools/monkey.py [seed...]"""
import sys, random, time, subprocess; from pw import Page
if len(sys.argv) != 2:
    ps = [subprocess.Popen([sys.executable, __file__, s], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding='utf-8') for s in (sys.argv[1:] or ['1', '2', '3'])]
    for q in ps: print('\n'.join(l for l in q.communicate()[0].splitlines() if 'X3595' not in l and 'UniformsUtils' not in l and 'varying iteration' not in l))
else:
    R = random.Random(sys.argv[1]); size = [(1300, 820), (390, 800), (1000, 600)][int(sys.argv[1]) % 3]; log = []
    with Page(*size, q='?q=3', touch=size[0] < 500) as p:
        # bad saved data must not stop it from opening
        p.wait_for_function('window.ready'); p.evaluate('()=>{for(const k of Object.keys(localStorage))localStorage.setItem(k,"{broken")}'); p.reload(); p.wait_for_function('window.ready', timeout=60000); print('opens with broken saved data: ok')
        t = time.time()
        while time.time() - t < 35:
            w, h = p.viewport_size['width'], p.viewport_size['height']; k = R.choice(['button'] * 5 + ['canvas'] * 4 + ['drag', 'key', 'wheel', 'size', 'slide', 'dbl', 'name'])
            try:
                if k == 'button':
                    b = [x for x in p.query_selector_all('button') if x.is_visible()]
                    if b: x = R.choice(b); log.append(x.inner_text()); x.click(timeout=400)
                elif k == 'canvas': log.append('canvas'); p.mouse.click(R.random() * w, R.random() * h * .8)
                elif k == 'dbl': log.append(k); p.mouse.dblclick(R.random() * w, R.random() * h * .8)
                elif k == 'drag': log.append(k); p.mouse.move(R.random() * w, R.random() * h * .7); p.mouse.down(); p.mouse.move(R.random() * w, R.random() * h * .7, steps=5); p.mouse.up()
                elif k == 'key': x = R.choice(['Escape', 'Tab', 'Enter', 'Space', 'ArrowLeft', 'ArrowRight']); log.append(x); p.keyboard.press(x)
                elif k == 'wheel': log.append(k); p.mouse.wheel(0, R.choice([-900, 900]))
                elif k == 'size': log.append(k); p.set_viewport_size({'width': R.choice([390, 700, 1300]), 'height': R.choice([500, 800])})
                elif k == 'slide': log.append(k); p.evaluate('v=>{const a=document.getElementById("apart");a.value=v;a.dispatchEvent(new Event("input"))}', R.randrange(1001))
                elif k == 'name' and p.locator('#ename').is_visible(): log.append(k); p.fill('#ename', R.choice(['', 'W' * 200, '🙂🙂', '<b>x</b>', 'అచ్యుత్']))
            except Exception as e:
                if 'Timeout' not in str(e) and 'not visible' not in str(e): print('?', str(e)[:200])
            p.wait_for_timeout(R.choice([20, 60, 200]))
        print(len(log), 'actions. last:', log[-12:])
        # now behave: leave photo and tour, put everything back, wind, real time
        p.set_viewport_size({'width': size[0], 'height': size[1]}); [p.keyboard.press('Escape') for _ in range(4)]
        for s in ('#resume', '#tend'):
            if p.locator(s).is_visible(): p.click(s)
        p.keyboard.press('Escape'); p.evaluate('()=>{watch.setSpeed(1);watch.putAll(true);watch.home();watch.mv.turns=6;watch.mv.th=2;const a=document.getElementById("apart");a.value=0;a.dispatchEvent(new Event("input"))}'); p.wait_for_timeout(5000)
        a = p.evaluate('()=>[watch.mv.beats,performance.now()]'); p.wait_for_timeout(5000); b = p.evaluate('()=>[watch.mv.beats,performance.now(),watch.mv.gone.size,document.getElementById("load").className,Object.values(watch.parts).every(q=>Number.isFinite(q.group.position.x+q.group.position.y+q.spin.rotation.z)),watch.speed]')
        r = (b[0]-a[0])/(b[1]-a[1])*1000; print('ok  ' if abs(r - 6) < .4 and not b[2] and b[4] else 'FAIL', f'seed {sys.argv[1]}: {r:.2f} beats/s after the mess, parts left out {b[2]}, numbers sane {b[4]}, speed {b[5]}'); p.screenshot(path=f'shots/monkey{sys.argv[1]}.png')
