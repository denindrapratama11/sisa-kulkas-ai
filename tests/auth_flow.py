"""Run with python -B tests/auth_flow.py. Only a disposable project copy receives requests."""
from pathlib import Path
from tempfile import TemporaryDirectory
from contextlib import contextmanager
import hashlib, json, os, secrets, shutil, socket, subprocess, time
from http.client import HTTPConnection
from http.cookies import SimpleCookie
from urllib.parse import urlencode

ROOT = Path(__file__).resolve().parents[1]


def sql(env, statement, *params):
    # Use the application's PDO driver without installing a Python MySQL client.
    php = """
    [$query,$args]=json_decode(stream_get_contents(STDIN),true);
    $name=getenv('SK_DB_NAME');
    if (!preg_match('/^sk_test_[a-f0-9]{16}$/D',$name)) exit(1);
    $pdo=new PDO('mysql:host=127.0.0.1;charset=utf8mb4',getenv('SK_DB_USER') ?: 'root',
        getenv('SK_DB_PASSWORD') ?: '',[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);
    if ($query==='create' || $query==='drop') {
        $pdo->exec($query.' DATABASE '.$name.($query==='create'?' CHARACTER SET utf8mb4':''));
    } else {
        $pdo->exec('USE '.$name);
        if ($query==='init') {
            $pdo->exec(file_get_contents('database/schema/schema.sql'));
            $pdo->exec('CREATE TABLE recipe_catalog(id TINYINT PRIMARY KEY,payload JSON NOT NULL)');
            $pdo->prepare('INSERT INTO recipe_catalog VALUES(1,?)')->execute([file_get_contents('backend/recipes.json')]);
        } else {
            $stmt=$pdo->prepare($query);
            $stmt->execute($args);
            if ($stmt->columnCount()) echo json_encode($stmt->fetch(PDO::FETCH_NUM));
        }
    }
    """
    result = subprocess.check_output(['php','-r',php],cwd=ROOT,env=env,
                                     input=json.dumps([statement,params]).encode())
    return tuple(json.loads(result)) if result and result != b'false' else None


@contextmanager
def test_database():
    env = dict(os.environ, SK_DB_HOST='127.0.0.1', SK_DB_NAME='sk_test_'+secrets.token_hex(8),
               SK_RESET_ORIGIN='', APP_ENV='test')
    sql(env,'create')
    try:
        sql(env,'init')
        yield env
    finally:
        sql(env,'drop')


@contextmanager
def sandbox(*, capture_mail=False):
    with TemporaryDirectory(prefix='sk-auth-') as scratch, test_database() as env:
        work = Path(scratch)
        web = work/'web'
        for folder in ('frontend', 'public', 'backend'):
            shutil.copytree(ROOT/folder, web/folder, ignore=shutil.ignore_patterns('.env', '.profiles', '.catalog-backups'))
        shutil.copy(ROOT/'index.php', web)
        shutil.copy(ROOT/'router.php', web)
        (web/'ai_service').mkdir()
        def db(statement, *args):
            return sql(env, statement, *args)
        pw = secrets.token_urlsafe(24)
        digest = subprocess.check_output(['php','-r','echo password_hash(stream_get_contents(STDIN), PASSWORD_BCRYPT);'],
                                         input=pw.encode()).decode()
        for role in ('user','admin'):
            db("INSERT INTO users(name,email,password,role) VALUES(?,?,?,?)",
               role,role+'@example.invalid',digest,role)
        with socket.socket() as sock:
            sock.bind(('127.0.0.1',0))
            port = sock.getsockname()[1]
        if capture_mail:
            env.update(SK_RESET_ORIGIN=f'http://127.0.0.1:{port}', SK_GMAIL_USER='sender@example.invalid',
                       SK_GMAIL_APP_PASSWORD=secrets.token_hex(8))
            endpoint = web/'backend/forgot_password.php'
            code = endpoint.read_text(encoding='utf8')
            delivery = 'return curl_exec($smtp)!==false && curl_getinfo($smtp,CURLINFO_RESPONSE_CODE)===250;'
            assert delivery in code
            endpoint.write_text(code.replace(delivery,
                "return file_put_contents(dirname(__DIR__,2).'/mail.txt',stream_get_contents($stream))!==false;"),
                encoding='utf8')
        server = subprocess.Popen(['php','-d','session.save_path='+scratch,'-S',f'127.0.0.1:{port}','router.php'],
                                  cwd=web, env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        try:
            for _ in range(50):
                try:
                    with socket.create_connection(('127.0.0.1',port),.2):
                        break
                except OSError:
                    time.sleep(.1)
            yield port, db, pw, web
        finally:
            server.terminate()
            server.wait()


class Client:
    def __init__(self, port):
        self.port, self.jar = port, SimpleCookie()

    def request(self, path, data=None, csrf=True):
        headers = {'Accept':'application/json'}
        if data is not None and csrf:
            code, result = self.request('/backend/csrf.php')
            if code == 200 and isinstance(result, dict):
                headers['X-CSRF-Token'] = result['csrf']
        headers['Cookie'] = self.jar.output(header='', sep=';').strip()
        conn = HTTPConnection('127.0.0.1', self.port, timeout=5)
        headers['Content-Type'] = 'application/x-www-form-urlencoded'
        conn.request('POST' if data is not None else 'GET',path,
                     urlencode(data) if data is not None else None,headers)
        response = conn.getresponse()
        raw = response.read()
        if response.getheader('Set-Cookie'):
            self.jar.load(response.getheader('Set-Cookie'))
        conn.close()
        try:
            return response.status, json.loads(raw)
        except ValueError:
            return response.status, None


def run():
    with sandbox() as (port,db,pw,web):
        failures = []
        def check(name, passed):
            print('PASS' if passed else 'FAIL', name)
            if not passed:
                failures.append(name)
        guest, user, admin = (Client(port) for _ in range(3))
        api, page = '/backend/admin_api.php','/frontend/views/admin.php'
        login = '/backend/login.php'
        def credentials(role):
            return dict(email=role+'@example.invalid', password=pw)
        check('internal file not routed',guest.request('/backend/security.php')[0]==404)
        check('guest page', guest.request(page)[0] == 302)
        check('guest API', guest.request(api)[0] == 401)
        check('login needs CSRF', guest.request(login,credentials('user'),False)[0] == 403)
        bad = guest.request(login,dict(email='user@example.invalid',password=secrets.token_hex()))
        absent = guest.request(login,dict(email='absent@example.invalid',password=pw))
        check('generic credentials error', bad == absent and bad[0] == 401)
        new = dict(name='Test',email='new@example.invalid',password=pw,role='admin')
        guest.request('/backend/register.php',new)
        check('public role fixed',db("SELECT role FROM users WHERE name='Test'")==('user',))
        guest.request('/backend/forgot_password.php',dict(email=new['email'],new_password=secrets.token_hex()))
        check('reset requires ownership',user.request(login,dict(new,role='admin'))[1].get('user',{}).get('role')=='user')
        ok = user.request(login,dict(credentials('user'),role='admin'))[1]
        check('user redirect',ok.get('redirect')=='/frontend/views/recipes.html')
        check('user page',user.request(page)[0]==302)
        check('user API',user.request(api)[0]==403)
        change = dict(action='delete',id=3)
        original = (web/'backend/recipes.json').read_bytes()
        check('user mutation',user.request(api,change)[0]==403)
        admin.request('/backend/csrf.php')
        before = admin.jar.output()
        result = admin.request(login,credentials('admin'))[1]
        check('admin redirect',result.get('redirect')==page)
        check('session rotation',before!=admin.jar.output() and 'HttpOnly' in admin.jar.output() and 'SameSite=Lax' in admin.jar.output())
        check('admin page',admin.request(page)[0]==200)
        code,payload = admin.request(api)
        check('admin API safe fields',code==200 and len(payload['users'])>=2 and all('password' not in u for u in payload['users']))
        check('mutation needs CSRF',admin.request(api,change,False)[0]==403 and original==(web/'backend/recipes.json').read_bytes())
        check('malformed recipe',admin.request(api,dict(action='delete',id='invalid'))[0]==422)
        check('authorized mutation in test copy',admin.request(api,change)[1]['success'] and original!=(web/'backend/recipes.json').read_bytes())
        check('GET logout denied',admin.request('/backend/logout.php')[0]==405)
        check('logout',admin.request('/backend/logout.php',{})[0] in (200,303))
        check('post logout', admin.request(api)[0]==401 and admin.request(page)[0]==302)
        admin.request(login,credentials('admin'))
        db("UPDATE users SET role='user' WHERE name='admin'")
        check('role rechecked',admin.request(api)[0] in (401,403))
        check('favorites listing',user.request('/backend/favorites_api.php')[0]==200)
        check('favorite csrf',user.request('/backend/favorites_api.php',dict(recipe_id=3),False)[0]==403)
        check('deleted recipe rejected',user.request('/backend/favorites_api.php',dict(recipe_id=3))[0]==422)
        check('favorite saved',user.request('/backend/favorites_api.php',dict(recipe_id=2))[1]['is_favorite'])
        check('favorite persisted',user.request('/backend/favorites_api.php?check_id=2')[1]['is_favorite'])
        reset='/backend/forgot_password.php'
        token=secrets.token_hex(32)
        uid,hashed=db("SELECT id,password FROM users WHERE name='user'")
        def ticket(key, expiry):
            db('REPLACE INTO auth_recovery VALUES(?,?,?,?)',
                hashlib.sha256(key.encode()).hexdigest(),uid,hashlib.sha256(hashed.encode()).hexdigest(),expiry)
        fields=dict(email='user@example.invalid',token=token,new_password=secrets.token_urlsafe(24))
        ticket(token,int(time.time())-1)
        check('expired reset',guest.request(reset,fields)[0]==400)
        ticket(token,int(time.time())+60)
        check('verified reset',guest.request(reset,fields)[0]==200)
        check('reset invalidates session',user.request('/backend/user_session.php')[1]['logged_in'] is False)
        check('single use',guest.request(reset,fields)[0]==400)
        check('changed password',user.request(login,dict(email=fields['email'],password=fields['new_password']))[0]==200)
        db('REPLACE INTO auth_limits VALUES(?,?,?)',
            hashlib.sha256(b'login-account|user@example.invalid').hexdigest(),12,int(time.time())+60)
        check('throttled login', guest.request(login,credentials('user'))[0]==429)
        check('registration csrf',guest.request('/backend/register.php',new,False)[0]==403)
        check('logout csrf',user.request('/backend/logout.php',{},False)[0]==403)
        check('malformed email',guest.request(login,dict(email='x',password=pw))[0]==422)
        check('preview public content',guest.request('/frontend/views/admin-preview.html')[0]==200)
        check('guest scan denied',guest.request('/backend/scan_api.php',{})[0]==401)
        check('guest chat denied',guest.request('/backend/chat_api.php',{})[0]==401)
        check('preview has no session data',guest.request('/backend/user_session.php')[1]['user'] is None)
        assert not failures, failures


if __name__ == '__main__':
    run()
