import os,socket,subprocess,sys,time,urllib.request
from pathlib import Path
work=Path(__file__).resolve().parent
root=work.parent.parent
node=root/'.cache/node24/node_modules/node/bin/node.exe'
env=os.environ|dict(PLAYWRIGHT_BROWSERS_PATH=str(root/'.cache/playwright'),DIS_OS_WEB_ORIGIN='http://127.0.0.1:15206',PYTHONDONTWRITEBYTECODE='1',PYTHONPATH=str(work)+os.pathsep+str(root/'backend'),DIS_OS_API_PORT='19206',DIS_OS_WEB_PORT='15206')
for port in [19206,15206]:
    with socket.socket() as sock:sock.bind(('127.0.0.1',port))
children=[]
with (work/'server.log').open('w') as log:
    try:
        for args,cwd in [([sys.executable,'-B','-m','uvicorn','review_server:app','--host','127.0.0.1','--port','19206'],root/'backend'),([node,work/'vite.mjs'],root/'frontend')]:
            children.append(subprocess.Popen(args,cwd=cwd,env=env,stdout=log,stderr=log))
        for url in [env['DIS_OS_WEB_ORIGIN'], 'http://127.0.0.1:19206/api/health']:
            for tries in range(100):
                assert all(p.poll() is None for p in children),'Review test server exited'
                try:
                    with urllib.request.urlopen(url,timeout=1) as res:assert res.status==200
                    break
                except OSError:time.sleep(.2)
            else:raise ValueError('Test server unavailable')
        transcript=work/('browser-zoom-run.txt' if 'native zoom' in sys.argv else 'browser-draft-run.txt' if sys.argv[1:] else 'browser-run.txt')
        with transcript.open('w') as out:
            result=subprocess.run([node,root/'frontend/node_modules/@playwright/test/cli.js','test','--config='+str(work/'playwright.config.ts'),*sys.argv[1:]],cwd=root,env=env,stdout=out,stderr=subprocess.STDOUT)
        print(transcript.read_text(errors='replace')[-2200:]);sys.exit(result.returncode)
    finally:
        for p in reversed(children):
            if p.poll() is None:p.terminate()
            p.wait(timeout=15)



