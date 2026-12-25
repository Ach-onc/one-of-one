"""Every tour step as a picture: shots/tour.png"""
import threading; from pw import Page, ROOT; from PIL import Image
def go(o):
    with Page(1200, 750, q='?still=1&t=36546') as p:
        p.wait_for_function('window.ready'); p.click('#tour')
        for i in range(6):
            if i % 2 == o: p.wait_for_timeout(3800); p.screenshot(path=str(ROOT/f'shots/tour{i}.png'))
            if i < 5: p.click('#tnext'); p.wait_for_timeout(300)
T = [threading.Thread(target=go, args=(i,)) for i in range(2)]; [t.start() for t in T]; [t.join() for t in T]
W = Image.new('RGB', (1800, 750)); [W.paste(Image.open(ROOT/f'shots/tour{i}.png').convert('RGB').resize((600, 375)), (i%3*600, i//3*375)) for i in range(6)]; W.save(ROOT/'shots/tour.png')
