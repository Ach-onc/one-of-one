"""Leave it open and poke at it: does memory or the number of GPU objects keep growing? About 45 s."""
from pw import Page
with Page(1200, 750) as p:
    p.wait_for_function('window.ready'); print('ready after', round(p.evaluate('()=>performance.now()')/1000, 1), 's')
    M = '''()=>{const i=(watch.v.r||watch.v.renderer||{}).info; return {heapMB:Math.round(performance.memory.usedJSHeapSize/1e6), geo:i?.memory.geometries, tex:i?.memory.textures, dom:document.querySelectorAll("*").length}}'''
    for k in range(6):
        p.evaluate('()=>watch.layFlat()'); p.wait_for_timeout(2500); p.evaluate('()=>watch.putAll(true)'); p.click('#night'); p.wait_for_timeout(1500); p.click('#night'); p.click('#hbtn'); p.wait_for_timeout(600); p.click('#hbtn'); p.set_viewport_size({'width': 1200 + k % 2 * 100, 'height': 750}); p.wait_for_timeout(1500)
        print(k, p.evaluate(M), 'beats', p.evaluate('()=>watch.mv.beats'))
