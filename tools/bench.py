"""Frame time per quality level.  python tools/bench.py [strong|weak]"""
import sys, subprocess; from pw import Page
JS = '''async()=>{const w=watch,v=w.v,g=v.r.getContext(),px=new Uint8Array(4);window.film=1;const f=n=>{const t=performance.now();for(let i=0;i<n;i++){w.film.pose(.016);v.render();g.bindFramebuffer(g.FRAMEBUFFER,null);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);}return ((performance.now()-t)/n).toFixed(1)};
const o={};for(const l of [0,1,2,3,4]){v.quality(l);f(3);o['level '+l]=f(l<2?8:16);}
v.quality(3);v.r.shadowMap.autoUpdate=false;v.every=1e9;f(2);o.noShadow=f(12);v.scene.overrideMaterial=null;const T={};let tot=0;for(const p of Object.values(w.parts)){let n=0;p.group.traverse(c=>{if(c.isMesh)n+=c.geometry.index?c.geometry.index.count/3:0});T[p.id]=n/1000|0;tot+=n}return {o,tot:tot|0,T,gpu:v.gpu.slice(7,40)}}'''
if len(sys.argv) == 1: [q.wait() for q in [subprocess.Popen([sys.executable, __file__, k]) for k in ('strong', 'weak')]]
else:
    with Page(1707, 960, q='?still=1', scale=1.5, weak=sys.argv[1] == 'weak') as p:
        p.wait_for_function('window.ready', timeout=60000); p.wait_for_timeout(500); print(p.evaluate(JS))
