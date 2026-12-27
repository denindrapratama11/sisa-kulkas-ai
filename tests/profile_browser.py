"""Exercise profile dialogs against the disposable auth database."""
from auth_flow import sandbox
from playwright.sync_api import sync_playwright

with sandbox() as (port, db, pw, web), sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome")
    url = f"http://127.0.0.1:{port}"
    for role in ("user", "admin"):
        page = browser.new_page(reduced_motion="reduce")
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.set_default_timeout(4000)
        req = page.request
        token = req.get(url+"/backend/csrf.php").json()["csrf"]
        assert req.post(url+"/backend/login.php", form={"email":role+"@example.invalid","password":pw},
                        headers={"X-CSRF-Token":token}).ok
        page.goto(url+"/frontend/views/dashboard.php")
        for i in range(7):
            page.set_viewport_size({"width":390 if i%2 else 1280,"height":760})
            page.locator(".menu-list a").nth(i).click()
            panel = page.locator("dialog.panel[open]")
            panel.wait_for()
            assert panel.evaluate("e=>e.scrollWidth<=e.clientWidth")
            if i == 0:
                assert not page.input_value("[name=phone]")
                if role == "user":
                    page.fill("[name=phone]", "08123456789")
                    with page.expect_navigation():
                        page.click("#personal .primary")
                    assert page.input_value("[name=phone]") == "08123456789"
            if i in (2, 3):
                choice = panel.locator("input[type=checkbox]").first
                assert not choice.is_checked()
                if role == "user":
                    choice.check()
                    if i == 3:
                        page.fill("#avoid", "Udang")
                        page.press("#avoid", "Enter")
                    panel.locator(".primary").click()
                    page.get_by_text("Preferensi tersimpan.").wait_for()
                    page.reload()
                    panel.wait_for()
                    assert choice.is_checked()
                    if i == 3:
                        assert "Udang" in page.inner_text("#food-tags")
            if i == 4:
                panel.locator("summary").first.click()
                panel.locator("details[open] p").wait_for()
            page.keyboard.press("Escape")
            panel.wait_for(state="hidden")
        assert not errors, errors
        print("PASS",role)
    browser.close()
