from pathlib import Path
from io import BytesIO
import os
os.environ['OPENBLAS_NUM_THREADS']='1'
import sys,json,struct,math,numpy as np
from PIL import Image
root=Path(__file__).parent;sys.path.insert(0,str(root/'python-runtime'));import DracoPy
output=root/'district-candidates';output.mkdir(exist_ok=True)
lat,lon=map(math.radians,[35.6595,139.7005]);rotation=np.array([[-math.sin(lon),math.cos(lon),0],[math.cos(lat)*math.cos(lon),math.cos(lat)*math.sin(lon),math.sin(lat)],[math.sin(lat)*math.cos(lon),math.sin(lat)*math.sin(lon),-math.cos(lat)]])
def read_tile(name):
 raw=(root/'public/city/buildings/data'/name).read_bytes();h=struct.unpack_from('<7I',raw);start=28+sum(h[3:]);n=struct.unpack_from('<I',raw,start+12)[0];g=json.loads(raw[start+20:start+20+n]);binary=raw[start+28+n:];parts=[]
 for mesh in g['meshes']:
  for prim in mesh['primitives']:
   ex=prim['extensions']['KHR_draco_mesh_compression'];v=g['bufferViews'][ex['bufferView']];m=DracoPy.decode(binary[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]);bid=next(a['data'][:,0] for a in m.attributes if a['unique_id']==ex['attributes']['_BATCHID']);points=np.stack([m.points[:,0],-m.points[:,2],m.points[:,1]],axis=1)@rotation.T;normals=np.stack([m.normals[:,0],-m.normals[:,2],m.normals[:,1]],axis=1)@rotation.T
   pbr=g['materials'][prim['material']].get('pbrMetallicRoughness',{});texture=None
   if 'baseColorTexture' in pbr:
    tex=g['textures'][pbr['baseColorTexture']['index']];source=tex.get('source',tex.get('extensions',{}).get('EXT_texture_webp',{}).get('source'));im=g['images'][source];v=g['bufferViews'][im['bufferView']];texture=Image.open(BytesIO(binary[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])).convert('RGB')
   parts.append({'positions':points,'normals':normals,'uv':m.tex_coord,'faces':m.faces,'batch':bid,'texture':texture,'color':pbr.get('baseColorFactor',[.72,.73,.73,1])})
 return parts
def write_glb(path,parts,minimum,maximum):
 center=(minimum+maximum)/2;center[1]=minimum[1];size=maximum-minimum;scale=min(8/size[0],9/size[2],13/size[1]);chunks=[];views=[];accessors=[];materials=[];images=[];textures=[];primitives=[];offset=0
 def buffer(data,target=None):
  nonlocal offset
  pad=(-offset)%4
  if pad:chunks.append(bytes(pad));offset+=pad
  b=data if isinstance(data,bytes) else data.tobytes();v={'buffer':0,'byteOffset':offset,'byteLength':len(b)}
  if target:v['target']=target
  views.append(v);chunks.append(b);offset+=len(b);return len(views)-1
 def accessor(a,kind,component):
  view=buffer(a,34962 if kind!='SCALAR' else 34963);entry={'bufferView':view,'componentType':component,'count':len(a),'type':kind}
  if kind=='VEC3':entry['min']=a.min(axis=0).tolist();entry['max']=a.max(axis=0).tolist()
  accessors.append(entry);return len(accessors)-1
 for part in parts:
  pos=((part['positions']-center)*scale).astype('f4');norm=part['normals'].astype('f4');uv=part['uv'];material={'pbrMetallicRoughness':{'baseColorFactor':part['color'],'roughnessFactor':.9,'metallicFactor':0},'doubleSided':True}
  attributes={'POSITION':accessor(pos,'VEC3',5126),'NORMAL':accessor(norm,'VEC3',5126)}
  if uv is not None and part['texture'] is not None:
   uv=uv.copy();image=part['texture'];w,h=image.size;left=max(0,math.floor(uv[:,0].min()*w)-2);top=max(0,math.floor(uv[:,1].min()*h)-2);right=min(w,math.ceil(uv[:,0].max()*w)+2);bottom=min(h,math.ceil(uv[:,1].max()*h)+2);uv[:,0]=(uv[:,0]*w-left)/(right-left);uv[:,1]=(uv[:,1]*h-top)/(bottom-top);image=image.crop((left,top,right,bottom));image.thumbnail((2048,2048));out=BytesIO();image.save(out,format='WEBP',quality=95);images.append({'bufferView':buffer(out.getvalue()),'mimeType':'image/webp'});textures.append({'sampler':0,'extensions':{'EXT_texture_webp':{'source':len(images)-1}}});material['pbrMetallicRoughness']['baseColorTexture']={'index':len(textures)-1};material['pbrMetallicRoughness']['baseColorFactor']=[1,1,1,1];attributes['TEXCOORD_0']=accessor(uv.astype('f4'),'VEC2',5126)
  materials.append(material);primitives.append({'attributes':attributes,'indices':accessor(part['faces'].astype('u4').reshape(-1),'SCALAR',5125),'material':len(materials)-1})
 binary=b''.join(chunks);binary+=bytes((-len(binary))%4);g={'asset':{'version':'2.0','generator':'Sekai compact district / adapted PLATEAU geometry'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0}],'meshes':[{'primitives':primitives}],'buffers':[{'byteLength':len(binary)}],'bufferViews':views,'accessors':accessors,'materials':materials,'images':images,'textures':textures,'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':33071,'wrapT':33071}],'extensionsUsed':['EXT_texture_webp'],'extensionsRequired':['EXT_texture_webp']};j=json.dumps(g,separators=(',',':')).encode();j+=b' '*((-len(j))%4);glb=struct.pack('<4sII',b'glTF',2,12+8+len(j)+8+len(binary))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(binary),b'BIN\x00')+binary;path.write_bytes(glb)
 return {'width':round(float(size[0]*scale),2),'depth':round(float(size[2]*scale),2),'height':round(float(size[1]*scale),2),'bytes':len(glb),'triangles':sum(len(p['faces']) for p in parts)}
candidates=[]
for name in ['data518.b3dm','data503.b3dm','data488.b3dm','data520.b3dm']:
 parts=read_tile(name);ids=set(int(v) for p in parts for v in np.unique(p['batch']))
 for bid in sorted(ids):
  chosen=[]
  for p in parts:
   face=p['faces'];mask=np.all(p['batch'][face]==bid,axis=1);face=face[mask]
   if len(face)==0:continue
   indices,inverse=np.unique(face.reshape(-1),return_inverse=True);chosen.append({**p,'positions':p['positions'][indices],'normals':p['normals'][indices],'uv':p['uv'][indices] if p['uv'] is not None else None,'faces':inverse.reshape(-1,3)})
  points=np.concatenate([p['positions'] for p in chosen]);minimum=points.min(axis=0);maximum=points.max(axis=0);size=maximum-minimum
  if not(5<size[0]<19 and 5<size[2]<19 and 6<size[1]<20 and any(p['uv'] is not None for p in chosen)):continue
  index=len(candidates)+1;file=output/f'candidate-{index:02}.glb';info=write_glb(file,chosen,minimum,maximum);info.update({'file':file.name,'sourceTile':name,'batchId':bid});candidates.append(info)
  if len(candidates)>=16:break
 if len(candidates)>=16:break
(output/'manifest.json').write_text(json.dumps(candidates,indent=2));print(json.dumps(candidates,indent=2))
