from pathlib import Path
import sys,json,struct,math,numpy as np
from PIL import Image
from io import BytesIO
root=Path(__file__).parent;sys.path.insert(0,str(root/'python-runtime'));import DracoPy
lat,lon=map(math.radians,[35.6595,139.7005]);N=6378137/math.sqrt(1-.00669437999014*math.sin(lat)**2)
origin=np.array([(N+52)*math.cos(lat)*math.cos(lon),(N+52)*math.cos(lat)*math.sin(lon),(N*(1-.00669437999014)+52)*math.sin(lat)])
rotation=np.array([[-math.sin(lon),math.cos(lon),0],[math.cos(lat)*math.cos(lon),math.cos(lat)*math.sin(lon),math.sin(lat)],[math.sin(lat)*math.cos(lon),math.sin(lat)*math.sin(lon),-math.cos(lat)]])
def parse(path):
 raw=path.read_bytes();header=struct.unpack_from('<7I',raw);start=28+sum(header[3:]);size=struct.unpack_from('<I',raw,start+12)[0];g=json.loads(raw[start+20:start+20+size]);binary=raw[start+28+size:];return g,binary
def leafs(node):
 if not node.get('children') and node.get('content'):yield node
 for child in node.get('children',[]):yield from leafs(child)
def center_distance(node):
 r=node['boundingVolume']['region'];return math.hypot((math.degrees((r[1]+r[3])/2)-35.6595)*111000,(math.degrees((r[0]+r[2])/2)-139.7005)*90000)
def decode(path):
 g,binary=parse(path);rtc=np.array(g.get('extensions',{}).get('CESIUM_RTC',{}).get('center',[0,0,0]));textures=[]
 for image in g.get('images',[]):
  v=g['bufferViews'][image['bufferView']];textures.append(binary[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])
 for mesh in g['meshes']:
  for primitive in mesh['primitives']:
   extension=primitive['extensions']['KHR_draco_mesh_compression'];v=g['bufferViews'][extension['bufferView']];m=DracoPy.decode(binary[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]);points=m.points;points=np.stack([points[:,0],-points[:,2],points[:,1]],axis=1)+rtc;points=(points-origin)@rotation.T
   normal=m.normals
   if normal is not None:normal=np.stack([normal[:,0],-normal[:,2],normal[:,1]],axis=1)@rotation.T
   else:normal=np.tile([0,1,0],(len(points),1))
   uv=m.tex_coord if m.tex_coord is not None else np.zeros((len(points),2));pbr=g.get('materials',[{}])[primitive.get('material',0)].get('pbrMetallicRoughness',{});tex=pbr.get('baseColorTexture');texture=textures[(g['textures'][tex['index']].get('source',g['textures'][tex['index']].get('extensions',{}).get('EXT_texture_webp',{}).get('source')))] if tex else None
   yield points,normal,uv,m.faces,pbr.get('baseColorFactor',[.7,.71,.72,1]),texture
def main():
 output=root/'preview-data';output.mkdir(exist_ok=True);entries=[];chunks=[];offset=0;roof=[];counts={}
 for kind in ['buildings','roads']:
  folder=root/'public/city'/kind;data=json.loads((folder/'tileset.json').read_bytes());nodes=list(leafs(data['root']));selected=[n for n in nodes if center_distance(n)<650];counts[kind]={'leafTiles':len(nodes),'previewTiles':len(selected)}
  for node in selected:
   path=folder/node['content'].get('uri',node['content'].get('url'))
   for points,normals,uv,faces,color,texture in decode(path):
    if kind=='roads':color=[.085,.09,.1,1]
    if kind=='buildings':roof.append(points[faces])
    packed=np.concatenate([points[faces].reshape(-1,3),normals[faces].reshape(-1,3),uv[faces].reshape(-1,2)],axis=1).astype('f4');texture_name=None
    if texture:
     texture_name=f'{len(entries)}.png';Image.open(BytesIO(texture)).convert('RGB').save(output/texture_name)
    entries.append({'offset':offset,'bytes':packed.nbytes,'count':len(packed),'color':color[:3],'texture':texture_name});chunks.append(packed.tobytes());offset+=packed.nbytes
   print(kind,path.name,flush=True)
 (output/'geometry.bin').write_bytes(b''.join(chunks));(output/'geometry.json').write_text(json.dumps(entries),encoding='utf-8');np.save(output/'roof-triangles.npy',np.concatenate(roof));print(json.dumps({'datasets':counts,'triangles':sum(e['count']//3 for e in entries),'bytes':offset}),flush=True)
if __name__=='__main__':main()
