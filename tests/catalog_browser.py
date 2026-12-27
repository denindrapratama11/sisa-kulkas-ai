"""Exercise Admin CRUD and both recipe IDs against a disposable project copy."""
from auth_flow import sandbox
from playwright.sync_api import sync_playwright
import json
from pathlib import Path

def check_sizes(page):
    for width,height in [(390,844),(1440,900)]:
        page.set_viewport_size(dict(width=width,height=height))
        page.wait_for_function('''() => {
            const d=document.querySelector('dialog[open]');
            return d && d.scrollWidth<=d.clientWidth+1 && document.documentElement.scrollWidth<=innerWidth+1;
        }''')

with sandbox() as (port,db,pw,web), sync_playwright() as p:
    browser=p.chromium.launch(channel='chrome')
    page=browser.new_page()
    errors=[]
    page.on('pageerror',lambda e:errors.append(e.message))
    page.set_default_timeout(6000)
    origin=f'http://127.0.0.1:{port}'
    req=page.request
    def post(path,data):
        token=req.get(origin+'/backend/csrf.php').json()['csrf']
        return req.post(origin+'/backend/'+path+'.php',data=data,headers={'X-CSRF-Token':token})
    home=origin+'/frontend/views/recipes.html'
    page.goto(home)
    page.evaluate("localStorage.setItem('sisa:guest:1','true')")
    page.reload()
    page.wait_for_selector('#grid [data-save="3"][aria-pressed=false]')
    assert post('login',dict(email='admin@example.invalid',password=pw)).ok
    uid=req.get(origin+'/backend/user_session.php').json()['user']['id']
    page.evaluate("id=>localStorage.setItem('sisa:'+id+':demo-16','true')",uid)
    page.route('**/favorites_api.php',lambda route: route.fulfill(status=503,json={'success':False}) if route.request.method=='POST' else route.continue_())
    page.reload()
    page.wait_for_selector('#grid [data-save="3"]')
    assert page.evaluate("localStorage.getItem('sisa:guest:1')")=='true'
    page.unroute('**/favorites_api.php')
    page.reload()
    page.wait_for_selector('#grid [data-save="16"][aria-pressed=true]')
    assert page.evaluate("id=>localStorage.getItem('sisa:guest:1')==='true' && localStorage.getItem('sisa:'+id+':demo-16')==='true' && localStorage.getItem('sisa:'+id+':demo-16:migrated')==='1'",uid)
    assert req.get(origin+'/backend/favorites_api.php').json()['total']==1
    assert post('favorites_api',dict(merge=[3,16],user_id=uid)).ok
    assert post('favorites_api',dict(merge=[2,99999],user_id=uid)).status==422
    assert post('favorites_api',dict(merge=[2],user_id=int(uid)+1)).status==409
    assert req.get(origin+'/backend/favorites_api.php').json()['total']==2
    page.goto(origin+'/frontend/views/admin.php#resep')
    page.click('#add')
    form=page.locator('dialog form')
    check_sizes(page)
    form.locator('[name=group_seasonings]').fill('garam | 0.25 | sdt | halus\nterasi | 0.5 | sdt')
    form.locator('[name=substitutions]').fill('kangkung | bayam, sawi')
    form.locator('[name=cooking_tips]').fill('Tiriskan dahulu.')
    for key,value in dict(title='Uji katalog',category='Uji',group_main='kangkung | 2 | ikat',steps='Tumis',ingredient_tags='kangkung',prep_time_minutes='12',photo='/public/images/dish-1.jpg').items():
        form.locator('[name='+key+']').fill(value)
    form.locator('[type=submit]').click()
    page.wait_for_selector('dialog[open]',state='hidden')
    def rows():return req.get(origin+'/backend/recipes_api.php').json()['recipes']
    new=next(r for r in rows() if r['title']=='Uji katalog')
    assert new['photo'].endswith('dish-1.jpg') and new['ingredient_groups']['main'][0]['unit']=='ikat'
    assert (web/'backend/.catalog-backups').is_dir() and not (web/'ai_service/recipes_data.py').exists()
    assert [i['quantity'] for i in new['ingredient_groups']['seasonings']]==[0.25,0.5]
    assert new['ingredient_groups']['seasonings'][0]['notes']=='halus'
    assert new['substitutions'][0]['alternatives']==['bayam','sawi']
    assert all(new[k] is None for k in ('nutrition_basis','nutrition_source','calories','protein'))
    template=json.loads(Path('docs/resep/template-resep.json').read_text(encoding='utf8'))
    assert post('admin_api',dict(template,slug=new['slug'],title=new['title'])).status==409
    update=dict(template,action='save',id=new['id'],slug=new['slug'],title=new['title'])
    for key,value in [('cooking_tips',[{}]),('nutrition_basis',[]),('nutrition_source',42),('substitutions',[{}])]:
        assert post('admin_api',dict(update,**{key:value})).status==422
    assert post('admin_api',update).ok
    original=next(r for r in rows() if r['id']==16)
    changes=dict(original,action='save',description='Uji baru',ingredient_groups=json.dumps(original['ingredient_groups']),steps='\n'.join(original['steps']),ingredient_tags=','.join(original['ingredient_tags']))
    assert post('admin_api',changes).ok
    assert any(r['id']==16 and r['description']=='Uji baru' for r in req.get(origin+'/backend/favorites_api.php').json()['recipes'])
    page.goto(origin+'/frontend/views/recipes.html')
    page.locator(f'#grid [data-detail="{new["id"]}"]').click()
    check_sizes(page)
    detail=page.inner_text('dialog[open]')
    for value in ('¼ sdt garam','½ sdt terasi','petik dan cuci bersih'):
        assert value in detail,detail
    assert not any(v in detail for v in ('null','undefined','NaN','kkal'))
    page.keyboard.press('Escape')
    page.locator('#grid [data-detail="2"]').click()
    for text in (detail, page.inner_text('dialog[open]')):
        assert not any(label in text for label in ('Tips memasak','Alternatif bahan','Informasi nutrisi','Gizi belum terverifikasi'))
    page.keyboard.press('Escape')
    page.locator('#grid [data-detail="16"]').click()
    page.wait_for_selector('dialog p:text("Uji baru")')
    assert req.get(origin+'/backend/recipes_api.php?id=demo-17').json()['recipe']['id']==17
    assert post('admin_api',dict(action='delete',id=new['id'])).ok
    assert all(r['id']!=new['id'] for r in rows())
    page.keyboard.press('Escape')
    page.click('nav [data-panel=scan]')
    page.locator('#presets button').first.click()
    page.click('#start-scan')
    page.locator('#grid [data-detail]').first.click()
    assert 'Bahan tersedia' in page.inner_text('dialog[open]')
    assert 'Bahan yang kurang' in page.inner_text('dialog[open]')
    assert not errors, errors
    print('PASS admin create/edit/delete, backup, legacy ID alias, public API and Home detail')
    browser.close()
