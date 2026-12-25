"""Open a page in real Chrome on the good GPU, for tests."""
import sys, os, time, pathlib
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
ARGS = ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--force_high_performance_gpu', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required']
class Page:
    def __init__(s, w=1600, h=900, file='index.html', q='', scale=1, touch=False, weak=False):
        s.weak = weak; s.w, s.h, s.q, s.file, s.scale, s.touch = w, h, q, file, scale, touch
    def __enter__(s):
        s.p = sync_playwright().start()
        s.b = s.p.chromium.launch(channel='chrome', headless=True, args=[a for a in ARGS if not (s.weak and 'high_perf' in a)])
        s.c = s.b.new_context(viewport={'width': s.w, 'height': s.h}, device_scale_factor=s.scale, has_touch=s.touch)
        s.page = s.c.new_page(); s.errors = []
        s.page.on('console', lambda m: s.errors.append(m.text) if m.type in ('error', 'warning') and 'GPU stall' not in m.text else None)
        s.page.on('pageerror', lambda e: s.errors.append('PAGEERROR ' + str(e)))
        s.page.goto((ROOT / s.file).as_uri() + s.q)
        return s.page
    def __exit__(s, *a):
        for e in list(dict.fromkeys(s.errors))[:12]: print('!', e[:900])
        s.b.close(); s.p.stop()
