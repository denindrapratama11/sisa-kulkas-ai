"""Browser recovery with a temporary outbox. No Gmail connections."""
import secrets
from playwright.sync_api import sync_playwright
from auth_flow import sandbox

with sandbox(capture_mail=True) as (port, db, pw, web), sync_playwright() as p:
    browser = p.chromium.launch(channel='chrome')
    page = browser.new_page()
    page.set_default_timeout(8000)
    base = f'http://127.0.0.1:{port}/frontend/views/'
    email = 'user@example.invalid'
    password = secrets.token_hex(16)
    page.goto(base+'forgot_password.html')
    page.fill('[name=email]', email)
    with page.expect_response('**/backend/forgot_password.php') as sent:
        page.click('[type=submit]')
    assert sent.value.status == 200
    message = (web.parent/'mail.txt').read_text()
    assert f'To: <{email}>' in message
    link = next(line for line in message.splitlines() if line.startswith(base+'forgot_password.html#reset='))
    other = browser.new_page()
    other.goto(link)
    other.wait_for_selector('[name=new_password]')
    assert '#' not in other.url
    other.close()
    page.goto(link)
    page.wait_for_selector('[name=new_password]')
    assert '#' not in page.url
    page.fill('[name=email]', email)
    page.fill('[name=new_password]', password)
    with page.expect_response('**/backend/forgot_password.php') as reset:
        page.click('[type=submit]')
    assert reset.value.status == 200
    page.goto(base+'login.html')
    page.fill('[name=email]', email)
    page.fill('[name=password]', password)
    page.click('[type=submit]')
    page.wait_for_url('**/recipes.html')
    print('PASS local outbox, recovery link, password change and login')
    browser.close()
