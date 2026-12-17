import base64,json,mimetypes,pathlib,shutil,sys
root=pathlib.Path(__file__).resolve().parents[1]
public=root/'public'
assets={}
for p in public.rglob('*'):
 if p.is_file():
  typ=mimetypes.guess_type(p.name)[0] or 'text/plain'
  assets['/'+p.relative_to(public).as_posix()]=[typ,base64.b64encode(p.read_bytes()).decode() if typ.startswith('image/') else p.read_text()]
js=assets['/catalogue.js'][1]
universities=json.loads(js.split('const partners=')[1].split(';\n')[0])
rows=json.loads(js.split('const rows=')[1].rstrip(';\n'))
downloads=json.loads(js.split('const downloads=')[1].split(';\n')[0])
assets['/catalogue.js'][1]='\n'.join(line for line in js.splitlines() if not line.startswith('const downloads='))
directory=[[name,sum(r[1]==name for r in rows),dict(downloads).get(name)] for name in universities]
keys=['|'.join(str(r[i]).lower() for i in [0,1,3,9,5,10]) for r in rows]
dist=root/'dist'
(dist/'server').mkdir(parents=True,exist_ok=True)
(dist/'.openai').mkdir(exist_ok=True)
if '--cloudflare' not in sys.argv:
 shutil.copy(root/'.openai/hosting.json',dist/'.openai/hosting.json')
worker=(root/'worker/importer.js').read_text()
worker+='\nconst leadTemplate='+(root/'worker/template.json').read_text()+';\n'+(root/'worker/leads.js').read_text()
if '--cloudflare' in sys.argv:
 worker=worker.replace('async fetch(req,env){','async fetch(req,env,ctx){')
 worker=worker.replace("const email=req.headers.get('oai-authenticated-user-email');","const email=(await ctx.access?.getIdentity())?.email;")
 worker=worker.replace("if(!email&&req.method==='GET')return Response.redirect(new URL('/signin-with-chatgpt?return_to=%2Fadmin%2Fimport',req.url),302);","")
(dist/'server/index.js').write_text('const assets='+json.dumps(assets)+';\nconst universities='+json.dumps(universities)+';\nconst directory='+json.dumps(directory)+';\nconst baseKeys='+json.dumps(keys)+';\n'+worker)
