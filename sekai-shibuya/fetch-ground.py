from pathlib import Path
from concurrent.futures import ThreadPoolExecutor,as_completed
from PIL import Image
from io import BytesIO
import requests,math,json,time,numpy as np
root=Path(__file__).parent;folder=root/'public/city/ground';folder.mkdir(parents=True,exist_ok=True)
WEST,SOUTH,EAST,NORTH=139.6612,35.6410,139.7240,35.6924
def tilexy(lon,lat,z):return ((lon+180)/360*2**z,(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*2**z)
def tilell(x,y,z):return (x/2**z*360-180,math.degrees(math.atan(math.sinh(math.pi*(1-2*y/2**z)))))
jobs=[];records=[]
for z,bounds in [(16,(WEST,SOUTH,EAST,NORTH)),(18,(139.695,35.655,139.706,35.664))]:
 w,s,e,n=bounds;x0,y0=tilexy(w,n,z);x1,y1=tilexy(e,s,z)
 for x in range(int(x0),int(x1)+1):
  for y in range(int(y0),int(y1)+1):
   path=folder/str(z)/str(x)/(str(y)+'.jpg');jobs.append((f'https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/{z}/{x}/{y}.jpg',path));a,b=tilell(x,y,z);c,d=tilell(x+1,y+1,z);records.append({'z':z,'x':x,'y':y,'west':a,'north':b,'east':c,'south':d})
dems={};z=15;x0,y0=tilexy(WEST,NORTH,z);x1,y1=tilexy(EAST,SOUTH,z)
for x in range(int(x0),int(x1)+1):
 for y in range(int(y0),int(y1)+1):jobs.append((f'https://cyberjapandata.gsi.go.jp/xyz/dem5a_png/{z}/{x}/{y}.png',root/'dem'/str(x)/(str(y)+'.png')))
def fetch(job):
 url,path=job
 if path.exists() and path.stat().st_size>100:return
 for i in range(4):
  try:
   r=requests.get(url,timeout=30);r.raise_for_status();Image.open(BytesIO(r.content)).verify();path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes(r.content);return
  except Exception:
   if i==3:raise
   time.sleep(i+1)
with ThreadPoolExecutor(max_workers=5) as ex:
 for i,f in enumerate(as_completed([ex.submit(fetch,j) for j in jobs]),1):
  f.result()
  if i%40==0 or i==len(jobs):print(f'{i}/{len(jobs)} imagery/terrain tiles',flush=True)
def elevation(lon,lat):
 x,y=tilexy(lon,lat,15);key=(int(x),int(y))
 if key not in dems:dems[key]=np.array(Image.open(root/'dem'/str(key[0])/(str(key[1])+'.png')).convert('RGB'))
 c=dems[key][min(255,int((y-int(y))*256)),min(255,int((x-int(x))*256))];v=int(c[0])*65536+int(c[1])*256+int(c[2]);return (v if v<8388608 else v-16777216)*.01 if v!=8388608 else 15.
values=[];size=193
for j in range(size):
 for i in range(size):values.append(round(elevation(WEST+(EAST-WEST)*i/(size-1),NORTH-(NORTH-SOUTH)*j/(size-1)),2))
terrain={'west':WEST,'south':SOUTH,'east':EAST,'north':NORTH,'size':size,'heights':values,'geoid':36.8,'origin':{'lat':35.6595,'lon':139.7005,'height':52},'imagery':records}
(root/'public/city/terrain.json').write_text(json.dumps(terrain,separators=(',',':')),encoding='utf-8')
print(json.dumps({'imageryTiles':len(records),'heightSamples':len(values),'centerGround':elevation(139.7005,35.6595)}),flush=True)
