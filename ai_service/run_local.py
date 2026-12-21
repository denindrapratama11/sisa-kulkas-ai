"""Start the Windows-only local Chef and the existing scanner together."""
import hashlib
import os
from pathlib import Path
import secrets
import subprocess
import time
import urllib.request

import uvicorn


def run():
    folder = Path(__file__).resolve().parent/'scratch'/'chef-local'
    model = folder/'qwen.gguf'
    with model.open('rb') as file:
        if hashlib.file_digest(file,'sha256').hexdigest() != '74a4da8c9fdbcd15bd1f6d01d621410d31c6fc00986f5eb687824e7b93d7a9db':
            raise RuntimeError('Checksum model Chef tidak cocok.')
    token = secrets.token_urlsafe(32)
    env = {k:v for k,v in os.environ.items() if k.upper() in ('SYSTEMROOT','PATH','TEMP','TMP','WINDIR','USERPROFILE')}
    env['LLAMA_API_KEY'] = token
    server = subprocess.Popen([
        str(folder/'runtime'/'llama-server.exe'), '-m', str(model),
        '--host','127.0.0.1','--port','8097','--no-ui','--alias','chef-local',
        '-c','4096','-t','4','-np','1','-b','256','--log-disable'
    ], env=env, creationflags=subprocess.CREATE_NO_WINDOW)
    try:
        for _ in range(80):
            if server.poll() is not None:
                raise RuntimeError('Chef lokal gagal dijalankan.')
            try:
                with urllib.request.urlopen('http://127.0.0.1:8097/health',timeout=1) as status:
                    if status.status == 200:
                        break
            except OSError:
                time.sleep(.25)
        else:
            raise RuntimeError('Chef lokal belum siap.')
        os.environ['CHEF_LOCAL_TOKEN'] = token
        os.environ.setdefault('SK_CATALOG_PHP',r'C:\xampp\php\php.exe')
        uvicorn.run('main:app',host='127.0.0.1',port=8001)
    finally:
        server.terminate()
        server.wait()


if __name__=='__main__':
    run()
