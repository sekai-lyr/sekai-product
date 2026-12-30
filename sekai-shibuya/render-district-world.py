from pathlib import Path
import os
os.environ['OPENBLAS_NUM_THREADS']='1'
import json,numpy as np,math
from PIL import Image,ImageDraw,ImageFont
import importlib.util
root=Path(__file__).parent;spec=importlib.util.spec_from_file_location('renderdistrict',root/'render-district.py');renderer=importlib.util.module_from_spec(spec);spec.loader.exec_module(renderer);ctx,program,white=renderer.ctx,renderer.program,renderer.white
folder=root/'district-preview';raw=(folder/'world.bin').read_bytes();draws=[]
for i,e in enumerate(json.loads((folder/'world.json').read_text())):
 buffer=ctx.buffer(raw[e['offset']:e['offset']+e['bytes']]);vao=ctx.vertex_array(program,[(buffer,'3f 3f 2f','p','n','uv')]);texture=white
 if e['sign']:
  s=e['sign'];w=768;h=min(1024,max(128,round(w*s['height']/s['width'])));im=Image.new('RGB',(w,h),s['color']);draw=ImageDraw.Draw(im);draw.rectangle((9,9,w-9,h-9),outline=s['ink'],width=2);font=ImageFont.truetype('C:/Windows/Fonts/YuGothB.ttc',round(h*.43));sub=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',max(12,round(h*.15)));draw.text((w/2,h*(.37 if s['sub'] else .5)),s['text'],font=font,fill=s['ink'],anchor='mm');draw.text((w/2,h*.77),s['sub'],font=sub,fill=s['ink'],anchor='mm');im=im.transpose(Image.Transpose.FLIP_TOP_BOTTOM);texture=ctx.texture(im.size,3,im.tobytes());texture.build_mipmaps()
 draws.append((vao,buffer,texture,e['color'],texture is not white))
for p in json.loads((folder/'places.json').read_text()):
 a=p['rotation'];matrix=np.array([[math.cos(a),0,math.sin(a),p['buildingX']],[0,1,0,.12],[-math.sin(a),0,math.cos(a),p['z']],[0,0,0,1]]);draws+=renderer.read_glb(root/f"public/district/models/{p['model']}.glb",matrix)
renderer.render(draws,[-30,26,33],[0,2,0],(1600,1100),48).save(root/'district-overview.png')
renderer.render(draws,[0,4,22],[0,2,-5],(1600,1000),57).save(root/'district-street.png')
renderer.render(draws,[1,2.8,-6],[-12,2.5,-10],(1400,950),60).save(root/'district-music.png')
print('district-overview.png / district-street.png / district-music.png')
