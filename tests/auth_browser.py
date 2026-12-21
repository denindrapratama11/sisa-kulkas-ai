"""Playwright regression tests against an isolated PHP server. Uses installed Chrome."""
from playwright.sync_api import sync_playwright
from auth_flow import sandbox


def sign_in(page, role, secret):
    page.fill('#login [name=email]', role+'@example.invalid')
    page.fill('#login [name=password]', secret)
    page.click('#login [type=submit]')
    page.wait_for_url('**/admin.php' if role=='admin' else '**/recipes.html')
    page.wait_for_selector('nav a[aria-current]' if role=='admin' else '#profile-menu summary')


def run():
    with sandbox() as (port, db, secret, web), sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel='chrome')
        origin = f'http://127.0.0.1:{port}'
        url = origin+'/frontend/views/'
        errors = []
        try:
            for role in ['admin','user']:
                page = browser.new_page()
                page.set_default_timeout(6000)
                page.on('pageerror',lambda error: errors.append(error.name))
                page.on('console',lambda msg: errors.append(msg.type) if msg.type=='error' else None)
                page.goto(origin,wait_until='networkidle')
                page.click('a[href="frontend/views/recipes.html"]')
                page.wait_for_load_state('networkidle')
                page.click('[data-panel=login]')
                sign_in(page, role, secret)
                if role=='admin':
                    page.click('nav a[href="#pengguna"]')
                    page.wait_for_selector('tbody tr')
                    assert page.locator('tbody tr').count()==2
                    calls=[]
                    page.on('request',lambda req: calls.append(req.url))
                    page.goto(url+'admin-preview.html',wait_until='networkidle')
                    page.wait_for_selector('.metric')
                    assert not any('/admin_api.php' in u or '/user_session.php' in u for u in calls)
                    page.goto(url+'admin.php',wait_until='networkidle')
                else:
                    page.goto(url+'admin.php',wait_until='networkidle')
                    assert page.url.endswith('recipes.html')
                if role=='user':
                    for width in (390,1366):
                        page.set_viewport_size({'width':width,'height':780})
                        page.click('#profile-menu summary')
                        assert page.is_visible('#account a[href="dashboard.php"]')
                        page.keyboard.press('Escape')
                        assert not page.is_visible('#account a[href="dashboard.php"]')
                    page.click('#profile-menu summary')
                    page.click('#query')
                    assert not page.is_visible('#account a[href="dashboard.php"]')
                    page.click('#profile-menu summary')
                page.click('a[href="/backend/logout.php"]')
                if role=='user':
                    page.click('#confirm-exit')
                page.wait_for_url('**/login.html')
                page.goto(url+'admin.php',wait_until='networkidle')
                assert page.url.endswith('login.html')
                sign_in(page, role, secret)
                page.wait_for_load_state('networkidle')
                print('PASS login modal, redirect, logout, standalone',role)
                page.close()
            page=browser.new_page()
            page.on('pageerror',lambda error: errors.append(error.name))
            page.on('console',lambda msg: errors.append(msg.type) if msg.type=='error' else None)
            page.goto(url+'recipes.html',wait_until='networkidle')
            page.click('[data-panel=register]')
            for key,value in [('name','Member'),('email','member@example.invalid'),('password',secret),('confirm',secret)]:
                page.fill('#register #'+key,value)
            page.check('#register #terms',force=True)
            page.click('#register [type=submit]')
            page.wait_for_selector('#login')
            assert db.execute("SELECT role FROM users WHERE name='Member'").fetchone()==('user',)
            print('PASS register modal')
            assert not errors, errors
            print('PASS no JS or console errors')
        finally:
            browser.close()


if __name__=='__main__':
    run()
