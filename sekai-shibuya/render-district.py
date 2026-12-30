from pathlib import Path
from io import BytesIO
import os
os.environ['OPENBLAS_NUM_THREADS']='1'
import sys,json,struct,math,numpy as np
from PIL import Image,ImageDraw,ImageFont
root=Path(__file__).parent;sys.path.insert(0,'C:/Users/administration/Documents/Codex/2026-10-29/9-97-python-https-v-douyin/work/render-runtime');import moderngl
ctx=moderngl.create_standalone_context();ctx.enable(moderngl.DEPTH_TEST)
program=ctx.program(vertex_shader='''#version 330
in vec3 p;in vec3 n;in vec2 uv;uniform mat4 vp;out vec3 normal;out vec2 tc;out vec3 pos;void main(){normal=n;tc=uv;pos=p;gl_Position=vp*vec4(p,1);}''',fragment_shader='''#version 330
in vec3 normal;in vec2 tc;in vec3 pos;uniform sampler2D tex;uniform vec3 color;uniform int textured;out vec4 frag;void main(){vec3 base=color;if(textured==1)base*=pow(texture(tex,tc).rgb,vec3(2.2));float l=.65+max(dot(normalize(normal),normalize(vec3(-.7,1,.5))),0.)*.7;vec3 c=base*l;c=c/(c+vec3(.35));frag=vec4(pow(c,vec3(1./2.2)),1);}''')
def lookat(eye,target):
 eye=np.array(eye,dtype=float);f=np.array(target)-eye;f/=np.linalg.norm(f);s=np.cross(f,[0,1,0]);s/=np.linalg.norm(s);u=np.cross(s,f);m=np.eye(4);m[0,:3]=s;m[1,:3]=u;m[2,:3]=-f;m[:3,3]=-m[:3,:3]@eye;return m
def perspective(fov,aspect):
 f=1/math.tan(math.radians(fov)/2);near=.1;far=250;m=np.zeros((4,4));m[0,0]=f/aspect;m[1,1]=f;m[2,2]=(far+near)/(near-far);m[2,3]=2*far*near/(near-far);m[3,2]=-1;return m
white=ctx.texture((1,1),3,bytes([255,255,255]));program['tex']=0
def read_glb(path,matrix=None):
 b=path.read_bytes();size=struct.unpack_from('<I',b,12)[0];g=json.loads(b[20:20+size]);binary=b[28+size:];draws=[]
 def accessor(index):
  a=g['accessors'][index];v=g['bufferViews'][a['bufferView']];count={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];typ={5126:'f4',5125:'u4',5123:'u2'}[a['componentType']];return np.frombuffer(binary,dtype=typ,count=a['count']*count,offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,count)
 for mesh in g['meshes']:
  for p in mesh['primitives']:
   a=p['attributes'];positions=accessor(a['POSITION']).copy();normals=accessor(a['NORMAL']).copy();uv=accessor(a['TEXCOORD_0']) if 'TEXCOORD_0'in a else np.zeros((len(positions),2));indices=accessor(p['indices']).reshape(-1)
   if matrix is not None:positions=(np.c_[positions,np.ones(len(positions))]@matrix.T)[:,:3];normals=normals@np.linalg.inv(matrix[:3,:3])
   packed=np.concatenate([positions[indices],normals[indices],uv[indices]],axis=1).astype('f4');buffer=ctx.buffer(packed.tobytes());vao=ctx.vertex_array(program,[(buffer,'3f 3f 2f','p','n','uv')]);material=g['materials'][p['material']]['pbrMetallicRoughness'];texture=white
   if 'baseColorTexture'in material:
    t=g['textures'][material['baseColorTexture']['index']];im=g['images'][t['extensions']['EXT_texture_webp']['source']];v=g['bufferViews'][im['bufferView']];image=Image.open(BytesIO(binary[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])).convert('RGB');texture=ctx.texture(image.size,3,image.tobytes());texture.build_mipmaps()
   draws.append((vao,buffer,texture,material.get('baseColorFactor',[1,1,1,1])[:3],texture is not white))
 return draws
def render(draws,eye,target,size=(800,800),fov=45):
 w,h=size;fbo=ctx.simple_framebuffer((w,h),components=3);fbo.use();fbo.clear(.7,.8,.86,1,depth=1);program['vp'].write((perspective(fov,w/h)@lookat(eye,target)).T.astype('f4').tobytes())
 for vao,buf,tex,color,textured in draws:program['color']=tuple(color);program['textured']=int(textured);tex.use(0);vao.render()
 image=Image.frombytes('RGB',(w,h),fbo.read(components=3)).transpose(Image.Transpose.FLIP_TOP_BOTTOM);fbo.release();return image
def gallery():
 info=json.loads((root/'district-candidates/manifest.json').read_text());canvas=Image.new('RGB',(2000,2100),'#d2dfe6');draw=ImageDraw.Draw(canvas);font=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',23)
 for i,record in enumerate(info):
  items=read_glb(root/'district-candidates'/record['file']);image=render(items,[14,10,18],[0,5,0],(500,480),48);canvas.paste(image,((i%4)*500,(i//4)*525));draw.text(((i%4)*500+15,(i//4)*525+480),f"{i+1:02}   H {record['height']} m",font=font,fill='#263f50')
  for vao,buf,tex,_,_ in items:vao.release();buf.release();tex.release() if tex is not white else None
 canvas.save(root/'district-candidates/gallery.jpg',quality=94)
if __name__=='__main__':gallery()
