from pathlib import Path
import sys,json,math,numpy as np
from PIL import Image
root=Path(__file__).parent;sys.path.insert(0,'C:/Users/administration/Documents/Codex/2026-10-29/9-97-python-https-v-douyin/work/render-runtime');import moderngl
ctx=moderngl.create_standalone_context();ctx.enable(moderngl.DEPTH_TEST)
program=ctx.program(vertex_shader='''#version 330
in vec3 p;in vec3 n;in vec2 uv;uniform mat4 vp;out vec3 normal;out vec2 tc;out vec3 pos;void main(){normal=n;tc=uv;pos=p;gl_Position=vp*vec4(p,1);}''',fragment_shader='''#version 330
in vec3 normal;in vec2 tc;in vec3 pos;uniform sampler2D tex;uniform vec3 color;uniform int textured;uniform vec3 eye;out vec4 frag;void main(){vec3 base=color;if(textured==1)base*=pow(texture(tex,tc).rgb,vec3(2.2));vec3 N=normalize(normal);float l=.65+max(dot(N,normalize(vec3(-.6,1,.4))),0.)*.65;vec3 c=base*l;float fog=1.-exp(-pow(distance(eye,pos)/4300.,2.));c=mix(c,vec3(.51,.65,.75),fog);c=c/(c+vec3(.45));frag=vec4(pow(c,vec3(1./2.2)),1);}''')
def lookat(eye,target):
 eye=np.array(eye,dtype=float);f=np.array(target)-eye;f/=np.linalg.norm(f);s=np.cross(f,[0,1,0]);s/=np.linalg.norm(s);u=np.cross(s,f);m=np.eye(4);m[0,:3]=s;m[1,:3]=u;m[2,:3]=-f;m[:3,3]=-m[:3,:3]@eye;return m
def perspective(fov,aspect):
 f=1/math.tan(math.radians(fov)/2);near=.3;far=8000;m=np.zeros((4,4));m[0,0]=f/aspect;m[1,1]=f;m[2,2]=(far+near)/(near-far);m[2,3]=2*far*near/(near-far);m[3,2]=-1;return m
draws=[];data=root/'preview-data';raw=(data/'geometry.bin').read_bytes();white=ctx.texture((1,1),3,bytes([255,255,255]));program['tex']=0
for e in json.loads((data/'geometry.json').read_text()):
 buf=ctx.buffer(raw[e['offset']:e['offset']+e['bytes']]);vao=ctx.vertex_array(program,[(buf,'3f 3f 2f','p','n','uv')]);texture=white
 if e['texture']:
  im=Image.open(data/e['texture']).convert('RGB');im.thumbnail((2048,2048));texture=ctx.texture(im.size,3,im.tobytes());texture.build_mipmaps()
 draws.append((vao,texture,e['color'],bool(e['texture'])))
for item in json.loads((data/'street.json').read_text()):
 posdata=np.array(item['positions']).reshape(-1,3);normaldata=np.array(item['normals']).reshape(-1,3);packed=np.concatenate([posdata,normaldata,np.zeros((len(posdata),2))],axis=1).astype('f4');buf=ctx.buffer(packed.tobytes());vao=ctx.vertex_array(program,[(buf,'3f 3f 2f','p','n','uv')]);draws.append((vao,white,item['color'],False))
# Terrain and aerial images use the same height samples and geographic transform as the site.
from importlib.util import spec_from_file_location,module_from_spec
spec=spec_from_file_location('inspect_city',root/'inspect-city.py');city=module_from_spec(spec);spec.loader.exec_module(city)
terrain=json.loads((root/'public/city/terrain.json').read_text());n=terrain['size'];heights=np.array(terrain['heights']).reshape(n,n)
def height(lat,lon):
 x=np.clip((lon-terrain['west'])/(terrain['east']-terrain['west'])*(n-1),0,n-1);y=np.clip((terrain['north']-lat)/(terrain['north']-terrain['south'])*(n-1),0,n-1);return heights[int(y),int(x)]
def pos(lat,lon,h):
 lat,lon=map(math.radians,[lat,lon]);N=6378137/math.sqrt(1-.00669437999014*math.sin(lat)**2);p=np.array([(N+h)*math.cos(lat)*math.cos(lon),(N+h)*math.cos(lat)*math.sin(lon),(N*(1-.00669437999014)+h)*math.sin(lat)]);return (p-city.origin)@city.rotation.T
for tile in terrain['imagery']:
 if tile['z']!=18:continue
 points=[];seg=10
 for j in range(seg+1):
  for i in range(seg+1):
   lat=tile['north']+(tile['south']-tile['north'])*j/seg;lon=tile['west']+(tile['east']-tile['west'])*i/seg;points.append([*pos(lat,lon,height(lat,lon)+36.7),0,1,0,i/seg,j/seg])
 vertices=[]
 for j in range(seg):
  for i in range(seg):
   a=j*(seg+1)+i;b=a+seg+1;vertices.extend([points[a],points[a+1],points[b],points[b],points[a+1],points[b+1]])
 buf=ctx.buffer(np.array(vertices,dtype='f4').tobytes());vao=ctx.vertex_array(program,[(buf,'3f 3f 2f','p','n','uv')]);im=Image.open(root/f"public/city/ground/{tile['z']}/{tile['x']}/{tile['y']}.jpg").convert('RGB');tex=ctx.texture(im.size,3,im.tobytes());tex.build_mipmaps();draws.append((vao,tex,[1,1,1],True))
def render(name,eye,target,fov=54):
 w,h=1600,1000;fbo=ctx.simple_framebuffer((w,h),components=3);fbo.use();fbo.clear(.67,.79,.88,1,depth=1);program['vp'].write((perspective(fov,w/h)@lookat(eye,target)).T.astype('f4').tobytes());program['eye']=tuple(eye)
 for vao,tex,color,textured in draws:program['color']=tuple(color);program['textured']=int(textured);tex.use(0);vao.render()
 assert ctx.error=='GL_NO_ERROR',ctx.error
 im=Image.frombytes('RGB',(w,h),fbo.read(components=3)).transpose(Image.Transpose.FLIP_TOP_BOTTOM);im.save(root/name);fbo.release();print(name)
render('shibuya-aerial.png',[-230,210,300],[0,20,-30],54)
render('shibuya-crossing.png',[8,4,43],[-40,21,-85],65)
