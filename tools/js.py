"""Run a JS module (bundled) in headless Chrome and print its logs:  python tools/js.py tools/x.js"""
import sys, subprocess, pathlib
from playwright.sync_api import sync_playwright
R = pathlib.Path(__file__).resolve().parent.parent
code = subprocess.run([str(R/'vendor/esbuild.exe'), sys.argv[1], '--bundle', '--format=iife', '--log-level=warning'], cwd=R, env={**__import__('os').environ, 'NODE_PATH': str(R/'vendor/node_modules')}, capture_output=True, text=True, encoding='utf-8')
if code.stderr: print(code.stderr)
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True); pg = b.new_page()
    pg.on('console', lambda m: print(m.text)); pg.on('pageerror', lambda e: print('ERR', e))
    pg.evaluate(code.stdout); b.close()
