from pathlib import Path
from urllib.parse import urljoin
from concurrent.futures import ThreadPoolExecutor,as_completed
import requests,json,time,hashlib
root=Path(__file__).parent
sources=json.loads((root/'sources.json').read_text(encoding='utf-8'))
jobs=[]
for name,key in [('buildings','13113_bldg_lod2'),('roads','13113_tran_lod3')]:
 source=next(x for x in sources if x['id']==key)
 data=json.loads((root/(key+'.json')).read_bytes());folder=root/'public'/'city'/name;folder.mkdir(parents=True,exist_ok=True)
 (folder/'tileset.json').write_text(json.dumps(data,separators=(',',':')),encoding='utf-8')
 def walk(node):
  if 'content' in node:
   uri=node['content'].get('uri',node['content'].get('url'));jobs.append((urljoin(source['url'],uri),folder/uri))
  for c in node.get('children',[]):walk(c)
 walk(data['root'])
jobs=list({str(p):(u,p) for u,p in jobs}.values())
def fetch(job):
 url,path=job
 if path.exists() and path.stat().st_size>28:return path
 for attempt in range(4):
  try:
   r=requests.get(url,timeout=40);r.raise_for_status();assert r.content[:4] in [b'b3dm',b'glTF',b'cmpt'];path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes(r.content);return path
  except Exception:
   if attempt==3:raise
   time.sleep(attempt+1)
with ThreadPoolExecutor(max_workers=6) as pool:
 futures=[pool.submit(fetch,j) for j in jobs]
 for i,f in enumerate(as_completed(futures),1):
  f.result()
  if i%50==0 or i==len(jobs):print(f'{i}/{len(jobs)} city tiles downloaded',flush=True)
manifest={str(p.relative_to(root/'public')).replace('\\','/'):{'bytes':p.stat().st_size,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()} for _,p in jobs}
(root/'city-manifest.json').write_text(json.dumps(manifest,indent=2),encoding='utf-8')
print(json.dumps({'files':len(jobs),'bytes':sum(x['bytes'] for x in manifest.values())}),flush=True)
