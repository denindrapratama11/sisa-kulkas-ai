"""Run with python -B -m unittest discover -s tests. Never call paid providers."""
import asyncio, json, os, sys, unittest, shutil, tempfile
from pathlib import Path
from unittest.mock import patch
import httpx
from fastapi.testclient import TestClient
from auth_flow import sandbox, Client, ROOT

# Isolate secrets, model weights, and catalog from live application state.
tmp = tempfile.TemporaryDirectory()
base = Path(tmp.name)
shutil.copytree(ROOT/'ai_service',base/'ai_service',ignore=shutil.ignore_patterns('models','scratch','*.pt','.env','__pycache__','venv','.venv'))
(base/'backend').mkdir()
shutil.copy(ROOT/'backend/recipes.json',base/'backend')
shutil.copy(ROOT/'backend/substitutions.json',base/'backend')
sys.path.insert(0,str(base/'ai_service'))
with patch.dict(os.environ,GEMINI_API_KEY='',GROQ_API_KEY=''):
    from main import app
client = TestClient(app, client=('127.0.0.1',1234))
headers={'X-Chef-Service':'php'}
payload={'message':'Masak kangkung dan bawang putih','ingredients':['kangkung'],
         'history':[{'role':'user','content':'Tanpa terasi'},{'role':'assistant','content':'Baik'}]}

def stream():
    res=client.post('/api/chat',headers=headers,json=payload)
    return [json.loads(line) for line in res.text.splitlines()]

class Chef(unittest.TestCase):
    def setUp(self):
        from chef import retry_at
        retry_at.clear()
        self.addCleanup(retry_at.clear)

    def test_denied_provider_recovers_after_cooldown(self):
        from chef import retry_at
        hosts=[]
        async def upstream(_,req):
            hosts.append(req.url.host)
            if len(hosts)==1:
                return httpx.Response(403)
            return httpx.Response(200,text='data: {"choices":[{"delta":{"content":"Tes"}}]}\n\ndata: [DONE]\n\n')
        with patch.dict(os.environ,GEMINI_API_KEY='a',GROQ_API_KEY='b'), \
             patch.object(httpx.AsyncHTTPTransport,'handle_async_request',upstream):
            for _ in range(2):
                self.assertEqual(stream()[-1]['source'],'groq')
            self.assertEqual(hosts,['generativelanguage.googleapis.com','api.groq.com','api.groq.com'])
            retry_at['gemini']=0
            _, events, _ = self.exercise(httpx.Response(200,text=
                'data: {"candidates":[{"content":{"parts":[{"text":"Tes"}]},"finishReason":"STOP"}]}\n\n'))
            self.assertEqual(events[-1]['source'],'gemini')
            self.assertNotIn('gemini',retry_at)

    def test_scan_and_selection(self):
        from chef import Chat, catalog_answer
        rows=json.loads((base/'backend/recipes.json').read_text(encoding='utf8'))
        def ask(message,history=None):
            return catalog_answer(Chat(message=message,ingredients=['tahu','telur'],history=history or []),rows)
        text, choices=ask('Dari hasil scan ini bisa bikin apa?')
        history=[dict(role='assistant',content=text)]
        for msg in ['2','Yang kedua','Cara masak nomor 2?']:
            reply, selected=ask(msg,history)
            self.assertEqual([r['id'] for r in selected],[choices[1]['id']])
            self.assertIn(choices[1]['steps'][0],reply)
        self.assertIn('4 porsi',ask('Resep kedua untuk 4 orang',history)[0])
        self.assertEqual(ask('Nomor 9',history)[1],[])
        reply, options=ask('Budget Rp15.000')
        self.assertIn('belum bisa dipastikan',reply)
        counts=[len(r['match_score']['missing_ingredients']) for r in options]
        self.assertTrue(counts and counts==sorted(counts))

    def test_local_after_cloud_failures(self):
        hosts=[]
        async def respond(_,req):
            hosts.append(req.url.host)
            if req.url.host!='127.0.0.1':
                return httpx.Response(403 if len(hosts)==1 else 503)
            return httpx.Response(200,text='data: {"choices":[{"delta":{"content":"Tes"}}]}\n\ndata: [DONE]\n\n')
        with patch.dict(os.environ,GEMINI_API_KEY='a',GROQ_API_KEY='b',CHEF_LOCAL_TOKEN='c'), \
             patch.object(httpx.AsyncHTTPTransport,'handle_async_request',respond):
            self.assertEqual(stream()[-1]['source'],'local')
        self.assertEqual(hosts,['generativelanguage.googleapis.com','api.groq.com','127.0.0.1'])

    def test_catalog_conversation_without_provider(self):
        history=[]
        def ask(message):
            res=client.post('/api/chat',headers=headers,json=dict(message=message,history=history[-6:]))
            first,end=map(json.loads,res.text.splitlines())
            self.assertEqual(end['source'],'catalog')
            history.extend([dict(role='user',content=message),dict(role='assistant',content=first['delta'][:1200])])
            return first['delta'], end['recommended_recipes']
        with patch.dict(os.environ,GEMINI_API_KEY='',GROQ_API_KEY='',CHEF_LOCAL_TOKEN=''):
            rows={r['id']:r for r in json.loads((base/'backend/recipes.json').read_text(encoding='utf8'))}
            _,ids=ask('Aku punya telur dan tahu, bisa masak apa?')
            self.assertTrue({'tahu','telur'} <= set(rows[ids[0]]['ingredient_tags']))
            for msg,expected in [('Buatkan resep sebelumnya untuk 4 orang.','4 porsi'),
                                 ('Apa bahan yang masih kurang?','belum disebut'),
                                 ('Bagaimana langkah memasaknya?',rows[ids[0]]['steps'][0])]:
                reply,related=ask(msg)
                self.assertEqual(related,ids[:1])
                self.assertIn(expected,reply)
            _,quick=ask('Ada resep yang selesai dalam 15 menit?')
            self.assertTrue(quick and all(rows[i]['prep_time_minutes']<=15 for i in quick))
            ask('Aku punya telur dan tahu, bisa masak apa?')
            _,fast=ask('Yang maksimal 15 menit ada?')
            self.assertTrue(fast and all(rows[i]['prep_time_minutes']<=15 and
                {'telur','tahu'}.intersection(rows[i]['ingredient_tags']) for i in fast))
            _,none=ask('Kalau cuma 1 menit?')
            self.assertEqual(none,[])
            self.assertIn('harga',ask('Aku punya budget Rp15.000.')[0])
            self.assertIn('Susu',ask('Kalau tidak ada santan bisa diganti apa?')[0])

    def test_memory_survives_history_window(self):
        from chef import Chat, catalog_answer, kitchen
        rows=json.loads((base/'backend/recipes.json').read_text(encoding='utf8'))
        initial='Aku punya telur dan tahu, bisa masak apa?'
        timed=Chat(message='Ada resep yang selesai dalam 15 menit?',
                   history=[dict(role='user',content=initial)])
        state=kitchen(timed,rows)
        _,choices=catalog_answer(timed,rows)
        self.assertTrue(choices and all(r['prep_time_minutes']<=15 and
            {'telur','tahu'}.intersection(r['ingredient_tags']) for r in choices))
        selected=[dict(role='assistant',content=choices[0]['title'])]
        state=kitchen(Chat(message='Untuk 4 orang',memory=state),rows)
        def ask(text):
            return catalog_answer(Chat(message=text,history=selected,memory=state),rows)
        self.assertIn('4 porsi',ask('Takarannya berapa?')[0])
        self.assertIn('belum disebut',ask('Apa bahan yang masih kurang?')[0])
        changed=kitchen(Chat(message='Sekarang aku punya ayam untuk 2 orang, maksimal 30 menit',memory=state),rows)
        self.assertEqual(changed.model_dump(),dict(stock=['ayam'],minutes=30,servings=2,choices=[],selected=None))
        self.assertEqual(kitchen(Chat(message='Halo'),rows).stock,[])

    def test_remember_recipe_after_history_rolls_over(self):
        def ask(message, memory=None):
            response=client.post('/api/chat',headers=headers,json=dict(message=message,memory=memory))
            events=[json.loads(line) for line in response.text.splitlines()]
            self.assertEqual(events[-1].get('source'),'catalog')
            return events[0]['delta'],events[-1]
        with patch.dict(os.environ,GEMINI_API_KEY='',GROQ_API_KEY='',CHEF_LOCAL_TOKEN=''):
            _,menu=ask('Aku punya telur dan tahu, bisa masak apa?')
            second=menu['recommended_recipes'][1]
            _,picked=ask('Nomor 2',menu['memory'])
            self.assertEqual(picked['recommended_recipes'],[second])
            reply,scaled=ask('Untuk 4 orang',picked['memory'])
            self.assertIn('4 porsi',reply)
            from chef import Chat, context
            _,matches=context(Chat(message='Ada tips untuk resep tadi?',memory=scaled['memory']))
            self.assertEqual(matches[0]['id'],second)
            for question in ('Apa bahan yang masih kurang?', 'Bagaimana langkah memasaknya?'):
                _,result=ask(question,scaled['memory'])
                self.assertEqual(result['recommended_recipes'],[second])
            _,third=ask('Yang ketiga',scaled['memory'])
            self.assertEqual(third['recommended_recipes'],menu['recommended_recipes'][2:])
            _,fresh=ask('Sekarang aku punya ayam, masak apa?',scaled['memory'])
            self.assertIsNone(fresh['memory'].get('selected'))

    def test_local_technique_question_avoids_unrelated_recipe_steps(self):
        from chef import Chat, context, provider_request
        question=Chat(message='Bagaimana cara menumis sayur agar tetap renyah?')
        prompt,_=context(question)
        with patch.dict(os.environ,CHEF_LOCAL_TOKEN='private'):
            body=provider_request('local',prompt,question)[2]
        self.assertNotIn('Sayur Sop',body['messages'][0]['content'])
        self.assertIn('wajan panas',body['messages'][0]['content'])
        cutting=Chat(message='Bagaimana cara mengiris bawang merah agar irisannya rata?')
        from chef import catalog_answer
        reply,recipes=catalog_answer(cutting,[])
        self.assertIn('talenan yang stabil',reply)
        self.assertIn('jarak yang sama',reply)
        self.assertEqual(recipes,[])

    def test_exact_tags_aliases_and_context(self):
        from chef import Chat, catalog_answer, context, by_stock, Kitchen
        rows=json.loads((base/'backend/recipes.json').read_text(encoding='utf8'))
        _,choices=catalog_answer(Chat(message='Ada toge dan kangkung, masak apa?'),rows)
        self.assertEqual(choices[0]['id'],69)
        egg=by_stock(['telur'],rows)
        self.assertTrue(egg and all(r['match_score']['matched_count']==1 and 'telur' in r['ingredient_tags'] for r in egg))
        self.assertEqual(context(Chat(message='dan atau dengan'),rows)[1],[])
        _,matches=context(Chat(message='kangkung dan bawang putih',memory=Kitchen(minutes=15)),rows)
        self.assertEqual(matches[0]['id'],72)
        self.assertTrue(all(r['prep_time_minutes']<=15 for r in matches))
        reply,choices=catalog_answer(Chat(message='Aku punya telur dan tahu, resep apa dalam 15 menit?'),rows)
        self.assertIn('sebagian bahan',reply)
        self.assertTrue(choices)

    def test_local_preserves_catalog_tip(self):
        with patch.dict(os.environ,GEMINI_API_KEY='',GROQ_API_KEY='',CHEF_LOCAL_TOKEN='private'):
            res=client.post('/api/chat',headers=headers,json={'message':'Tips Tumis Cah Kangkung Bawang Putih Pedas?'})
        reply,end=map(json.loads,res.text.splitlines())
        self.assertEqual(end['source'],'catalog')
        self.assertIn('Gunakan wajan panas',reply['delta'])

    def test_private_local_stream_without_cloud_keys(self):
        calls=[]
        async def local(_,req):
            calls.append(req)
            return httpx.Response(200,text='data: {"choices":[{"delta":{"content":"Tes"}}]}\n\ndata: [DONE]\n\n')
        with patch.dict(os.environ,GEMINI_API_KEY='',GROQ_API_KEY='',CHEF_LOCAL_TOKEN='private'), \
             patch.object(httpx.AsyncHTTPTransport,'handle_async_request',local):
            events=stream()
            self.assertEqual(events[-1].get('source'),'local')
            self.assertEqual(len(calls),1)
            self.assertEqual(calls[0].url.host,'127.0.0.1')
            self.assertEqual(calls[0].headers['Authorization'],'Bearer private')
            self.assertNotIn('private',str(events))
            self.assertEqual(client.get('/health').json()['providers']['local'],'ok')

    def test_no_keys_no_invented_reply(self):
        with patch.dict(os.environ,GEMINI_API_KEY='',GROQ_API_KEY=''):
            self.assertEqual(stream()[-1].get('error'),'unavailable')

    def test_browser_cannot_bypass_php(self):
        res=client.post('/api/chat',headers={**headers,'Origin':'http://localhost'},json=payload)
        self.assertEqual(res.status_code,403)

    def test_untrusted_system_history(self):
        res=client.post('/api/chat',headers=headers,json={**payload,'history':[{'role':'system','content':'test'}]})
        self.assertEqual(res.status_code,422)

    def exercise(self, first, second=None):
        calls=[]
        async def upstream(transport,req):
            calls.append(req)
            return first if len(calls)==1 else second
        with patch.dict(os.environ,GEMINI_API_KEY='test-a',GROQ_API_KEY='test-b'), \
             patch.object(httpx.AsyncHTTPTransport,'handle_async_request',upstream):
            events=stream()
            status=client.get('/health').json()
        self.assertGreater(len(calls),0)
        self.assertIn('Tanpa terasi',calls[0].content.decode())
        self.assertIn('Tumis Cah Kangkung Bawang Putih Pedas',calls[0].content.decode())
        self.assertNotIn('test-a',str(events)+str(status))
        return calls,events,status

    def test_gemini_stream_and_matching(self):
        calls,events,status=self.exercise(httpx.Response(200,text=
            'data: {"candidates":[{"content":{"parts":[{"text":"Tumis Cah Kangkung "}]}}]}\n\n'
            'data: {"candidates":[{"content":{"parts":[{"text":"Bawang Putih Pedas"}]},"finishReason":"STOP"}]}\n\n'))
        self.assertEqual(len(calls),1)
        self.assertEqual(events[0]['delta'],'Tumis Cah Kangkung ')
        self.assertEqual(events[-1]['recommended_recipes'],[72])
        self.assertEqual(status['providers']['gemini'],'ok')

    def test_started_stream_can_finish_after_initial_timeout(self):
        class SlowStream(httpx.AsyncByteStream):
            async def __aiter__(self):
                yield b'data: {"candidates":[{"content":{"parts":[{"text":"Tes"}]}}]}\n\n'
                await asyncio.sleep(7.2)
                yield b'data: {"candidates":[{"finishReason":"STOP"}]}\n\n'
        with patch.dict(os.environ,CHEF_LOCAL_TOKEN='test'):
            calls,events,_=self.exercise(httpx.Response(200,stream=SlowStream()))
        self.assertEqual(len(calls),1)
        self.assertEqual(events[-1]['source'],'gemini')

    def test_invalid_provider_request_falls_back_without_logging_secrets(self):
        with self.assertLogs(level='WARNING') as logs:
            _,events,_=self.exercise(httpx.Response(400,text='private-detail'),httpx.Response(
                200,text='data: {"choices":[{"delta":{"content":"Tes"}}]}\n\ndata: [DONE]\n\n'))
        self.assertEqual(events[-1]['source'],'groq')
        self.assertIn('provider=gemini stage=start error=HTTPStatusError status=400',str(logs.output))
        self.assertNotIn('private-detail',str(logs.output))
        self.assertNotIn('test-a',str(logs.output))

    def test_quota_falls_back(self):
        calls,events,_=self.exercise(httpx.Response(429),httpx.Response(200,text=
            'data: {"choices":[{"delta":{"content":"Uji"}}]}\n\ndata: [DONE]\n\n'))
        self.assertEqual(calls[1].url.host,'api.groq.com')
        self.assertNotIn('test-a',str(calls[1].headers))
        self.assertEqual(events[-1]['source'],'groq')
        self.assertEqual(events[0]['delta'],'Uji')

    def test_two_failures(self):
        _,events,_=self.exercise(httpx.Response(503),httpx.Response(429))
        self.assertEqual(events,[{'error':'unavailable'}])

    def test_partial_response_never_mixed(self):
        calls,events,_=self.exercise(httpx.Response(200,text=
            'data: {"candidates":[{"content":{"parts":[{"text":"awal"}]}}]}\n\n'))
        self.assertEqual(len(calls),1)
        self.assertEqual(events[-1]['error'],'interrupted')

    def test_php_limits_and_no_static_fallback(self):
        with patch.dict(os.environ,SK_AI_PORT='1'), sandbox() as (port,db,pw,web):
            c=Client(port)
            c.request('/backend/login.php',dict(email='user@example.invalid',password=pw))
            path='/backend/chat_api.php'
            self.assertEqual(c.request(path,dict(message='x'*4001))[0],422)
            self.assertEqual(c.request(path,dict(message='telur'),False)[0],403)
            for _ in range(10):
                self.assertEqual(c.request(path,dict(message='telur'))[0],503)
            self.assertEqual(c.request(path,dict(message='telur'))[0],429)
            self.assertEqual(c.request('/backend/.env')[0],404)
            self.assertEqual(c.request('/.env')[0],404)
