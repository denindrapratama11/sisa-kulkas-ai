"""Run with python -B -m unittest discover -s tests. Never call paid providers."""
import json, os, sys, unittest, shutil, tempfile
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
            self.assertIn('harga',ask('Aku punya budget Rp15.000.')[0])
            self.assertIn('Susu',ask('Kalau tidak ada santan bisa diganti apa?')[0])

    def test_local_technique_question_avoids_unrelated_recipe_steps(self):
        from chef import Chat, context, provider_request
        question=Chat(message='Bagaimana cara menumis sayur agar tetap renyah?')
        prompt,_=context(question)
        with patch.dict(os.environ,CHEF_LOCAL_TOKEN='private'):
            body=provider_request('local',prompt,question)[2]
        self.assertNotIn('Sayur Sop',body['messages'][0]['content'])
        self.assertIn('wajan panas',body['messages'][0]['content'])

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
        self.assertIn('Tumis Kangkung Terasi Gurih',calls[0].content.decode())
        self.assertNotIn('test-a',str(events)+str(status))
        return calls,events,status

    def test_gemini_stream_and_matching(self):
        calls,events,status=self.exercise(httpx.Response(200,text=
            'data: {"candidates":[{"content":{"parts":[{"text":"Tumis Kangkung "}]}}]}\n\n'
            'data: {"candidates":[{"content":{"parts":[{"text":"Terasi Gurih"}]},"finishReason":"STOP"}]}\n\n'))
        self.assertEqual(len(calls),1)
        self.assertEqual(events[0]['delta'],'Tumis Kangkung ')
        self.assertEqual(events[-1]['recommended_recipes'],[1])
        self.assertEqual(status['providers']['gemini'],'ok')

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
