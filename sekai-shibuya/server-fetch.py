from pathlib import Path
from concurrent.futures import ThreadPoolExecutor,as_completed
from urllib.request import urlopen,Request
import json,hashlib,time,os
stage=Path('/var/www/sekai-shibuya-staging');stage.mkdir(parents=True,exist_ok=True)
jobs=json.loads(Path('/tmp/sekai-shibuya-downloads.json').read_text())
def fetch(job):
 target=stage/job['path'];assert target.resolve().is_relative_to(stage.resolve())
 if target.exists() and target.stat().st_size==job['bytes'] and hashlib.sha256(target.read_bytes()).hexdigest()==job['sha256']:return
 for attempt in range(5):
  try:
   with urlopen(Request(job['url'],headers={'User-Agent':'SekaiCity/1.0'}),timeout=45) as response:data=response.read()
   assert len(data)==job['bytes'] and hashlib.sha256(data).hexdigest()==job['sha256'],'source checksum mismatch'
   target.parent.mkdir(parents=True,exist_ok=True);partial=target.with_suffix(target.suffix+'.part');partial.write_bytes(data);os.replace(partial,target);target.chmod(0o644);return
  except Exception:
   if attempt==4:raise
   time.sleep(attempt+1)
try:
 with ThreadPoolExecutor(max_workers=6) as pool:
  for i,future in enumerate(as_completed([pool.submit(fetch,j) for j in jobs]),1):
   future.result()
   if i%50==0 or i==len(jobs):print(json.dumps({'completed':i,'total':len(jobs)}),flush=True)
 (stage/'.assets-ready').write_text(str(len(jobs)));print('ALL ASSETS VERIFIED',flush=True)
except Exception as error:
 print(type(error).__name__,str(error),flush=True);raise
