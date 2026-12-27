"""Run with python -B tests/favorites_browser.py against disposable accounts."""
from playwright.sync_api import sync_playwright
from auth_flow import sandbox

with sandbox() as (port, db, pw, web), sync_playwright() as p:
    browser = p.chromium.launch(channel='chrome')
    page = browser.new_page(viewport={'width':390,'height':844}, reduced_motion='reduce')
    page.set_default_timeout(8000)
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    origin = f'http://127.0.0.1:{port}'
    home = origin+'/frontend/views/recipes.html'
    api = origin+'/backend/favorites_api.php'
    req = page.request
    heart = '#grid [data-save="2"]'
    menu = 'nav a[href="#favorit"]'

    def post(path, data):
        token = req.get(origin+'/backend/csrf.php').json()['csrf']
        return req.post(origin+'/backend/'+path+'.php', data=data, headers={'X-CSRF-Token':token})

    def prompt():
        page.wait_for_selector('#auth-modal[open]')
        assert page.inner_text('#login .intro')=='Masuk dulu untuk menyimpan resep favoritmu.'
        assert page.url.startswith(home)

    def login(role):
        prompt()
        page.fill('#login [name=email]',role+'@example.invalid')
        page.fill('#login [name=password]',pw)
        with page.expect_navigation():
            page.click('#login [type=submit]')
        page.wait_for_selector('#profile-menu')

    for method in ['GET','POST','DELETE']:
        assert req.fetch(api,method=method).status==401
    page.goto(home)
    page.wait_for_selector(heart)
    page.click(menu)
    prompt()
    page.click('.auth-close')
    page.click('#grid [data-detail="2"]')
    page.click('#recipe-page [data-save]')
    prompt()
    page.click('.auth-close')
    page.click('#recipe-close')
    page.click(heart)
    prompt()
    assert page.evaluate("localStorage.getItem('sisa:guest:1')") is None
    login('user')
    page.wait_for_selector(heart+'[aria-pressed=true]')
    assert req.get(api).json()['total']==1
    uid = req.get(api).json()['user_id']
    assert req.post(api,data={'recipe_id':2}).status==403
    assert post('favorites_api',dict(recipe_id=2,user_id=uid+1)).status==409
    assert post('favorites_api',dict(recipe_id=2,user_id=uid,save=True)).ok
    assert req.get(api).json()['total']==1
    page.click(heart)
    page.wait_for_selector(heart+'[aria-pressed=false]')
    assert req.get(api).json()['total']==0
    page.click(heart)
    page.wait_for_selector(heart+'[aria-pressed=true]')
    print('PASS guest gates, modal resume, CSRF, save and remove')
    page.click('#profile-menu')
    page.click('a[href="#pengaturan"]')
    page.click('#settings a[href="/backend/logout.php"]')
    page.click('#confirm-exit')
    page.wait_for_url(home)
    page.wait_for_selector(heart)
    assert not page.is_visible('#auth-modal')
    assert not page.is_visible('#profile-menu')
    for endpoint in ('scan_api','chat_api','profile','admin_api'):
        assert req.get(origin+'/backend/'+endpoint+'.php').status==401
    for fragment in ('unggah','chef'):
        page.goto(home+'#'+fragment)
        page.reload()
        page.wait_for_selector('#auth-modal[open]')
        assert page.is_hidden('#scanner') and page.is_hidden('#chef')
        page.click('.auth-close')
    page.goto(origin+'/frontend/views/dashboard.php')
    assert page.url.endswith('login.html')
    assert req.get(api).status==401
    page.goto(home+'#favorit')
    prompt()
    assert page.locator('[data-save][aria-pressed=true]').count()==0
    login('admin')
    page.wait_for_selector('#no-favorites')
    assert page.url.endswith('#favorit')
    assert req.get(api+'?user_id='+str(uid)).json()['total']==0
    assert req.get(api+'?check_id=2').json()['is_favorite'] is False
    page.click('nav a[href="#home"]')
    page.click(heart)
    page.wait_for_selector(heart+'[aria-pressed=true]')
    assert post('logout',{}).ok
    page.click(heart)
    prompt()
    assert page.locator('[data-save][aria-pressed=true]').count()==0
    assert page.is_hidden('#saved-count')
    login('user')
    assert req.get(api+'?check_id=2').json()['is_favorite']
    page.click('nav [data-panel=scan]')
    page.locator('#presets button').first.click()
    page.click('#start-scan')
    page.wait_for_selector('#grid [data-save]')
    assert post('logout',{}).ok
    page.locator('#grid [data-save]').first.click()
    prompt()
    page.click('.auth-close')
    page.goto(home+'#resep/2')
    page.click('#recipe-page [data-save]')
    login('user')
    page.wait_for_selector('#recipe-page [data-save][aria-pressed=true]')
    assert req.get(api).json()['total']==1
    assert not errors,errors
    print('PASS logout, direct URL, account separation, expired session')
    browser.close()
