import subprocess, time, sys, json
from playwright.sync_api import sync_playwright
srv = subprocess.Popen([sys.executable, 'start.py', '8799'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, env={**__import__('os').environ, 'BROWSER': 'true'})
time.sleep(1.2)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1400, 'height': 900})
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
        stub = open('tests/three_module_stub.mjs').read()
        pg.route('**/vendor/three.module.js', lambda r: r.fulfill(status=200, content_type='text/javascript', body=stub))
        pg.goto('http://localhost:8799/'); pg.wait_for_timeout(800)
        pg.click('#bExample'); pg.wait_for_timeout(800)
        print('status:', pg.inner_text('#status'))
        print('issues:', pg.inner_text('#issues')[:300].replace('\n', ' | '))
        pg.click('#bPlay'); pg.wait_for_timeout(1200); print('tm tras play:', pg.inner_text('#tm')); pg.click('#bPlay')
        pg.click('[data-p=pKits]'); pg.fill('#kq', 'urna'); print('kits "urna":', pg.inner_text('#klist')[:140].replace('\n', ' '))
        pg.click('[data-p=pPrompt]'); pg.click('#bGen'); print('tokens:', pg.inner_text('#tok')); out = pg.input_value('#out'); open('/tmp/claude-0/-home-claude/3ac21580-7fc2-52e8-b465-29b884e7ec1f/scratchpad/prompt_sample.txt', 'w').write(out)
        pg.click('[data-p=pCustom]'); pg.fill('#kcode', "register('prop','demo',{desc:'x',params:{c:'#f00'},build:(H,p)=>({obj:H.box(1,1,1,p.c)})})"); pg.click('#bKit'); print('kit nuevo:', pg.inner_text('#kmsg'))
        pg.click('[data-p=pScene]'); pg.fill('#ta', '{"ents":{"a":{"kit":"prop.nubee"},"b":{"kit":"char.stick","pelo":1}},"timeline":[["@zzz","a.show"],[1,"b.pose",{"name":"cheers"}],[2,"b.salta"]]}'); pg.click('#bApply')
        print('errores esperados:\n ', pg.inner_text('#issues').replace('\n', '\n  '))
        print('JS errors:', errs)
        b.close()
finally:
    srv.terminate()
