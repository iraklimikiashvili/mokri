import subprocess,sys,time
from urllib.request import urlopen
from playwright.sync_api import sync_playwright
server=subprocess.Popen([sys.executable,'-m','http.server','8765','--bind','127.0.0.1'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 for i in range(30):
  try:
   urlopen('http://127.0.0.1:8765/',timeout=1).close();break
  except OSError:time.sleep(.2)
 else:raise RuntimeError('Preview server did not start')
 with sync_playwright() as p:
  browser=p.chromium.launch()
  for width in (320,375,768,1024,1440):
   context=browser.new_context(viewport={'width':width,'height':900},reduced_motion='reduce')
   page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   for lang in ('ka','en','ru'):
    for name in ('index','individuals','business','about','contact'):
     prefix='' if lang=='ka' else lang+'/'
     response=page.goto('http://127.0.0.1:8765/'+prefix+name+'.html',wait_until='domcontentloaded')
     assert response.ok
     page.locator('h1').wait_for(state='visible')
     assert page.locator('html').get_attribute('lang')==lang
     assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'),(width,lang,name)
     if width<=900:
      toggle=page.locator('#navToggle');toggle.click();assert toggle.get_attribute('aria-expanded')=='true'
      page.keyboard.press('Escape');assert toggle.get_attribute('aria-expanded')=='false'
     assert not errors,(width,lang,name,errors)
   context.close()
  browser.close()
 print('Chromium smoke tests passed: 15 pages x 5 viewports')
finally:
 server.terminate();server.wait()
