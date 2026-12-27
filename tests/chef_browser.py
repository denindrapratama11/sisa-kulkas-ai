"""Chrome -> PHP -> FastAPI with isolated external streaming transport."""
import os, json, socket, threading, asyncio
from unittest.mock import patch
import uvicorn, httpx
from playwright.sync_api import sync_playwright
from test_chef import app, sandbox
from chef import retry_at

def run():
    calls=[]
    async def upstream(_,request):
        calls.append(json.loads(request.content))
        if len(calls)==2:
            return httpx.Response(503)
        if len(calls)==3:
            return httpx.Response(429)
        return httpx.Response(200,stream=Chunks())

    class Chunks(httpx.AsyncByteStream):
        async def __aiter__(self):
            yield b'data: {"candidates":[{"content":{"parts":[{"text":"Tumis Cah Kangkung "}]}}]}\n\n'
            await asyncio.sleep(1)
            yield b'data: {"candidates":[{"content":{"parts":[{"text":"Bawang Putih Pedas"}]},"finishReason":"STOP"}]}\n\n'

    with socket.socket() as s:
        s.bind(('127.0.0.1',0))
        ai=s.getsockname()[1]
    server=uvicorn.Server(uvicorn.Config(app,host='127.0.0.1',port=ai,log_level='error'))
    thread=threading.Thread(target=server.run,daemon=True)
    thread.start()
    try:
        with patch.dict(os.environ,SK_AI_PORT=str(ai),GEMINI_API_KEY='test',GROQ_API_KEY='test'), \
             patch.object(httpx.AsyncHTTPTransport,'handle_async_request',upstream), \
             sandbox() as (port,db,pw,web), sync_playwright() as p:
            browser=p.chromium.launch(channel='chrome')
            page=browser.new_page()
            errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            url=f'http://127.0.0.1:{port}'
            r=page.request
            def login(role):
                csrf=r.get(url+'/backend/csrf.php').json()['csrf']
                assert r.post(url+'/backend/login.php',form={'email':role+'@example.invalid','password':pw},headers={'X-CSRF-Token':csrf}).ok
            login('user')
            page.goto(url+'/frontend/views/recipes.html#chef')
            page.set_default_timeout(5000)
            def send(message):
                page.fill('#chef textarea',message)
                page.press('#chef textarea','Enter')
            send('Menu kangkung')
            page.wait_for_selector('.chef-copy')
            assert calls, 'PHP did not forward to FastAPI'
            assert page.locator('.chef-recipe').count()==1
            send('Bagaimana cara memanggangnya?')
            page.wait_for_selector('.chef-retry')
            assert 'Menu kangkung' in str(calls[1])
            page.click('#chef-new')
            retry_at.clear()  # Simulate provider recovery after the cooldown.
            send('Menu baru')
            page.wait_for_selector('.chef-row:not(.mine) p')
            assert page.is_disabled('#chef-form button'), 'first fragment must arrive before completion'
            page.wait_for_selector('.chef-copy')
            assert 'Menu kangkung' not in str(calls[-1])
            page.click('#chef-new')
            count=len(calls)
            sent=[]
            page.on('request',lambda req: sent.append(req.post_data_json) if req.url.endswith('/backend/chat_api.php') else None)
            for width in [390,1440]:
                page.set_viewport_size({'width':width,'height':844})
                send('Aku punya telur dan tahu, bisa masak apa?')
                page.wait_for_selector('.chef-text small')
                assert page.locator('.chef-recipe').count()==3
                page.wait_for_function("""() => [...document.querySelectorAll('.chef-recipe img')]
                    .every(img => img.naturalWidth > 0)""")
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
                assert sent[-1]['memory'] is None
                send('Ada resep yang selesai dalam 15 menit?')
                page.wait_for_function("document.querySelectorAll('.chef-copy').length===2")
                assert set(sent[-1]['memory']['stock'])=={'telur','tahu'}
                page.click('#chef-new')
            assert len(calls)==count
            send('Aku punya telur dan tahu, bisa masak apa?')
            page.wait_for_selector('.chef-recipe [data-save]')
            csrf=r.get(url+'/backend/csrf.php').json()['csrf']
            assert r.post(url+'/backend/logout.php',data={},headers={'X-CSRF-Token':csrf}).ok
            page.locator('.chef-recipe [data-save]').first.click()
            assert page.inner_text('#auth-modal[open] #login .intro')=='Masuk dulu untuk menyimpan resep favoritmu.'
            assert r.get(url+'/backend/favorites_api.php').status==401
            login('admin')
            status=r.get(url+'/backend/admin_api.php').json()
            assert status['providers']['gemini']=='ok'
            page.goto(url+'/frontend/views/recipes.html#unggah')
            page.reload(wait_until='networkidle')
            page.wait_for_selector('#scanner')
            shortcut=page.locator('#ask-chef')
            assert shortcut.locator('svg.chef-face').is_visible()
            shortcut.click()
            page.wait_for_selector('#chef')
            assert page.url.endswith('#unggah') and page.is_visible('#chef-popup[open]')
            page.keyboard.press('Escape')
            page.wait_for_selector('#chef-popup',state='hidden')
            page.route('**/scan_api.php',lambda route:route.fulfill(json={
                'success':True,'detected_ingredients':['tahu','wortel']}))
            page.set_input_files('#photo-file',str(web/'public/images/dish-4.jpg'))
            page.click('#start-scan')
            page.fill('#add-ingredient input','telur')
            page.click('#add-ingredient button')
            assert page.locator('#grid [data-detail]').first.get_attribute('data-detail')=='40'
            assert page.locator('#grid .meta span').first.inner_text()=='3 dari 3 bahan'
            page.click('#chips [data-name="wortel"]')
            page.fill('#add-ingredient input','tempe')
            page.click('#add-ingredient button')
            ids=page.locator('#grid [data-detail]').evaluate_all('buttons=>buttons.map(b=>Number(b.dataset.detail))')
            api=r.get(url+'/backend/recipes_api.php?match_ingredients=tempe,telur,tahu').json()['recipes']
            assert ids==[row['id'] for row in api]
            assert '2 dari 3 bahan' in page.inner_text('#sub')
            page.click('#chips [data-name="tempe"]')
            page.click('#ask-chef')
            page.wait_for_selector('.chef-copy')
            assert sent[-1]['ingredients']==['tahu','telur']
            assert 'Tersedia:' in page.locator('.chef-recipe').first.inner_text()
            assert 'Perlu disiapkan:' in page.locator('.chef-recipe').first.inner_text()
            send('Yang 15 menit?')
            page.wait_for_function("document.querySelectorAll('.chef-copy').length===2")
            assert sent[-1]['ingredients']==['tahu','telur']
            page.click('#chef-edit')
            page.click('#chips [data-name="telur"]')
            page.set_viewport_size({'width':390,'height':844})
            page.evaluate('window.scrollTo(0,document.body.scrollHeight)')
            assert shortcut.evaluate("""el=>{
                const r=el.getBoundingClientRect();
                return r.width===r.height && innerWidth-r.right===16 &&
                    r.bottom<=document.querySelector('nav').getBoundingClientRect().top &&
                    getComputedStyle(el).position==='fixed';
            }""")
            page.click('#ask-chef')
            page.wait_for_function("document.querySelectorAll('.chef-copy').length===3")
            assert sent[-1]['ingredients']==['tahu'] and not sent[-1]['history']
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
            page.click('#chef-clear')
            assert page.is_hidden('#chef-stock')
            page.click('#chef-new')
            send('Ada resep dalam 15 menit?')
            page.wait_for_selector('.chef-copy')
            assert sent[-1]['ingredients']==[] and not sent[-1]['memory']
            assert len(calls)==count
            page.click('#chef-dismiss')
            page.click('nav a[href="#home"]')
            page.wait_for_selector('#intro')
            shortcut.hover()
            box=shortcut.bounding_box()
            page.mouse.move(box['x']+24,box['y']+24)
            page.mouse.down()
            page.mouse.move(95,180,steps=8)
            page.mouse.up()
            assert not page.is_visible('#chef-popup') and shortcut.bounding_box()['x']<100, (box,shortcut.bounding_box(),page.url)
            page.locator('#grid [data-detail]').first.click()
            page.locator('#recipe-page #ask-chef').click()
            page.wait_for_selector('#chef-popup[open]')
            page.click('#chef-dismiss')
            page.click('#recipe-back')
            page.wait_for_selector('#recipe-page',state='hidden')
            page.click('nav a[href="#favorit"]')
            shortcut.click()
            page.wait_for_selector('#chef-popup .chef-copy')
            page.mouse.click(2,2)
            page.wait_for_selector('#chef-popup',state='hidden')
            page.click('nav [data-panel=chat]')
            page.wait_for_selector('#ask-chef',state='hidden')
            page.goto(url+'/frontend/views/dashboard.php')
            shortcut.click()
            page.frame_locator('#chef-frame').locator('#chef textarea').wait_for()
            page.click('#chef-dismiss')
            assert not errors, errors
            browser.close()
            print('PASS Chrome: streamed reply, recipe, context, error, new chat, admin')
    finally:
        server.should_exit=True
        thread.join(3)

if __name__=='__main__':
    run()
