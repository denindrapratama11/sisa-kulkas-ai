"""Chrome -> PHP -> FastAPI with isolated external streaming transport."""
import os, json, socket, threading, asyncio
from unittest.mock import patch
import uvicorn, httpx
from playwright.sync_api import sync_playwright
from test_chef import app, sandbox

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
            yield b'data: {"candidates":[{"content":{"parts":[{"text":"Tumis Kangkung "}]}}]}\n\n'
            await asyncio.sleep(1)
            yield b'data: {"candidates":[{"content":{"parts":[{"text":"Terasi Gurih"}]},"finishReason":"STOP"}]}\n\n'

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
            send('Menu baru')
            page.wait_for_selector('.chef-row:not(.mine) p')
            assert page.is_disabled('#chef-form button'), 'first fragment must arrive before completion'
            page.wait_for_selector('.chef-copy')
            assert 'Menu kangkung' not in str(calls[-1])
            page.click('#chef-new')
            count=len(calls)
            for width in [390,1440]:
                page.set_viewport_size({'width':width,'height':844})
                send('Aku punya telur dan tahu, bisa masak apa?')
                page.wait_for_selector('.chef-text small')
                assert page.locator('.chef-recipe').count()==3
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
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
            assert not errors, errors
            browser.close()
            print('PASS Chrome: streamed reply, recipe, context, error, new chat, admin')
    finally:
        server.should_exit=True
        thread.join(3)

if __name__=='__main__':
    run()
