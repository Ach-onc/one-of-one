"""Bundle everything into one index.html (no internet needed to run it)."""
import subprocess, pathlib, io, base64, sys, time
sys.stdout.reconfigure(encoding="utf-8")
R = pathlib.Path(__file__).resolve().parent.parent
def b64(p): return base64.b64encode((R / p).read_bytes()).decode()
def build(entry='src/main.js', out='index.html', minify=True, owner=''):
    t = time.time()
    r = subprocess.run([str(R/'vendor/esbuild.exe'), entry, '--bundle', '--alias:postprocessing=./src/stubs/postprocessing.js', '--format=iife', '--target=es2022', '--log-level=warning', '--legal-comments=eof'] + (['--minify'] if minify else []), cwd=R, capture_output=True, text=True, encoding='utf-8', env={**__import__('os').environ, 'NODE_PATH': str(R/'vendor/node_modules')})
    if r.stderr: print(r.stderr)
    if r.returncode: sys.exit(1)
    css = (R/'src/style.css').read_text('utf-8').replace('JOST', b64('src/fonts/jost.woff2')).replace('PINYON', b64('src/fonts/pinyon.woff2'))
    h = (R/'src/index.html').read_text('utf-8').replace('/*CSS*/', css).replace('/*OWNER*/', owner).replace('/*JS*/', r.stdout.replace('</script', '<\\/script'))
    (R/out).write_text(h, 'utf-8'); print(out, f'{len(h)/1e6:.2f} MB in {time.time()-t:.1f}s')
if __name__ == '__main__': build(minify='--dev' not in sys.argv)
