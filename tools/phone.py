"""Phone-shaped pictures side by side: shots/p.png"""
import sys, threading; from pw import Page, ROOT; from PIL import Image
J = ["w.pull(w.parts.balance)", "w.layFlat()", "w.pull(w.parts.bezel)"]
def go(i):
    with Page(390, 800, q='?still=1&t=36546', touch=True) as p:
        p.wait_for_function('window.ready'); p.evaluate('()=>{const w=watch;' + J[i] + '}'); p.wait_for_timeout(5500); p.screenshot(path=str(ROOT/f'shots/p{i}.png'))
T = [threading.Thread(target=go, args=(i,)) for i in range(3)]; [t.start() for t in T]; [t.join() for t in T]
W = Image.new('RGB', (1170, 800)); [W.paste(Image.open(ROOT/f'shots/p{i}.png').convert('RGB'), (i*390, 0)) for i in range(3)]; W.save(ROOT/'shots/p.png')
