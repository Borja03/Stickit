import subprocess, time, sys, os
from playwright.sync_api import sync_playwright
srv = subprocess.Popen([sys.executable, 'start.py', '8798'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, env={**os.environ, 'BROWSER': 'true'})
time.sleep(1.2)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page()
        pg.on('pageerror', lambda e: print('PAGEERR', e)); pg.on('console', lambda m: print('CONSOLE', m.type, m.text[:200]))
        pg.on('requestfailed', lambda r: print('REQFAIL', r.url[:90]))
        stub = open('tests/three_module_stub.mjs').read()
        pg.route('**/vendor/three.module.js', lambda r: r.fulfill(status=200, content_type='text/javascript', body=stub))
        pg.goto('http://localhost:8798/tests/'); print(pg.evaluate("import('/tests/three_module_stub.mjs').then(m=>Object.keys(m).length).catch(e=>'ERR '+e)"))
        b.close()
finally: srv.terminate()
