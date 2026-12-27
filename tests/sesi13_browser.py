"""Run from project root with Python, Chrome, Playwright and local MySQL."""
from auth_flow import sandbox
from playwright.sync_api import sync_playwright

with sandbox() as (port, db, pw, web), sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome")
    page = browser.new_page(reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    root = f"http://127.0.0.1:{port}"
    api = root + "/backend/recipes_api.php"
    def ids(params):
        response = page.request.get(api, params=params)
        assert response.ok
        return [r["id"] for r in response.json()["recipes"]]

    catalog = ids({})
    print("Katalog", len(catalog))
    assert len(catalog) == len(set(catalog)) > 0
    checks = []
    for key, value in [("search", "Tumis Kangkung"), ("match_ingredients", "bawang putih")]:
        a, b = [ids({key: q}) for q in (value, value.replace(" ", "  "))]
        print(key, len(a), len(b))
        checks.append(bool(a) and a == b)
    page.goto(root + "/frontend/views/recipes.html", wait_until="networkidle")
    for width in (1360, 390):
        page.set_viewport_size({"width": width, "height": 844})
        results = []
        for term in ("Tumis Kangkung", "Tumis  Kangkung"):
            page.fill("#query", term)
            page.wait_for_timeout(600)
            results.append(page.locator("#grid [data-detail]").all_text_contents())
        print(width, *map(len, results))
        checks.append(bool(results[0]) and results[0] == results[1])
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    browser.close()
    assert all(checks) and not errors, (checks, errors)
