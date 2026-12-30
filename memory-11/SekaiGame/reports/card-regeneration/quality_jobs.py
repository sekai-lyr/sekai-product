"""Local card jobs: two native-HD candidates, explicit visual review, then delivery."""
import argparse, copy, hashlib, json, shutil, time
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from generate import api, HERE, COMFY

ROOT = HERE / 'quality-redo'

def read(name, default=None):
    p = ROOT / name
    return json.loads(p.read_text(encoding='utf-8')) if p.exists() else default

def write(name, value):
    p = ROOT / name
    temp = p.with_suffix('.tmp')
    temp.write_text(json.dumps(value, ensure_ascii=False, indent=2), encoding='utf-8')
    temp.replace(p)

def collect(jobs):
    for cid, variants in jobs.items():
        for v in variants:
            if v.get('status') in ('complete', 'failed'): continue
            entry = api('http://127.0.0.1:8188', '/history/' + v['prompt_id']).get(v['prompt_id'])
            if not entry: continue
            v['status'] = 'complete' if entry['status']['status_str'] == 'success' else 'failed'
            v['execution'] = entry['status']
            stamps = {m[0]: m[1].get('timestamp') for m in entry['status'].get('messages', [])}
            v['gpu_seconds'] = ((stamps.get('execution_success') or 0) - (stamps.get('execution_start') or 0))/1000
            images = entry.get('outputs', {}).get('9', {}).get('images', [])
            if images:
                im = images[0]
                v['source'] = str(COMFY / 'output' / im.get('subfolder', '') / im['filename'])
    write('jobs.json', jobs)
    return jobs

def run():
    p = argparse.ArgumentParser()
    p.add_argument('action', choices=['submit', 'status', 'accept', 'sheet'])
    p.add_argument('--ids', default='')
    p.add_argument('--variant', type=int, default=1)
    p.add_argument('--review', default='')
    args = p.parse_args()
    ids = args.ids.split(',') if args.ids else []
    jobs = read('jobs.json', {})
    accepted = read('accepted.json', {})
    briefs = read('briefs.json', {})
    if args.action == 'submit':
        base = read('picture_ssr7_001_native_hd_workflow.json')
        catalog = {x['id']: x for x in json.loads((HERE/'manifest.json').read_text(encoding='utf-8'))['items']}
        for cid in ids:
            if cid in accepted: continue
            b = briefs[cid]
            jobs.setdefault(cid, [])
            for n in range(2):
                if any(v['variant'] == n+1 for v in jobs[cid]): continue
                w = copy.deepcopy(base)
                anime = 'Polished standalone Japanese 2D anime key visual, expressive stylized anime face and eyes, delicate drawn nose and mouth, intentional hand-drawn lines, nuanced multi-tone character painting, individual hair strands, carefully rendered cloth and reflected light, richly painted anime background. No photographic people, no live-action face, no realistic portrait, not a flat television screenshot. ' if b.get('characters', catalog[cid]['type'] != 'trap') else ''
                w['4']['inputs']['text'] = anime + b['prompt'] + ' ' + b['variants'][n]
                w['13']['inputs']['strength_model'] = b['detail']
                w['7']['inputs'].update(seed=b['seed']+n, steps=12)
                w['9']['inputs']['filename_prefix'] = f'sekai_quality_redo/{cid}_v{n+1}'
                write(f'{cid}_v{n+1}_workflow.json', w)
                r = api('http://127.0.0.1:8188', '/prompt', {'prompt':w, 'client_id':'sekai-quality-redo'})
                jobs[cid].append({'variant':n+1,'prompt_id':r['prompt_id'],'submitted':time.time(),'status':'pending'})
                write('jobs.json', jobs)
            print('SUBMITTED', cid, flush=True)
        return
    jobs = collect(jobs)
    if args.action == 'status':
        for cid,v in jobs.items():
            if ids and cid not in ids: continue
            print(cid, 'delivered' if cid in accepted else 'unreviewed', [(x['variant'],x['status'],round(x.get('gpu_seconds',0))) for x in v])
        print('DELIVERED',len(accepted),'REMAINING',266-len(accepted))
    elif args.action == 'sheet':
        rows = [(cid,v) for cid in ids for v in jobs[cid] if v['status']=='complete']
        canvas = Image.new('RGB',(1200,480*((len(rows)+3)//4)),'#20242a')
        font = ImageFont.truetype(r'C:\Windows\Fonts\msyh.ttc',17)
        for i,(cid,v) in enumerate(rows):
            with Image.open(v['source']) as im:
                im.thumbnail((290,435));canvas.paste(im,((i%4)*300+5,(i//4)*480+5))
            ImageDraw.Draw(canvas).text(((i%4)*300+5,(i//4)*480+445),cid+' v'+str(v['variant']),fill='white',font=font)
        path=ROOT/'current-review.jpg';canvas.save(path,quality=95);print(path)
    elif args.action == 'accept':
        assert len(ids)==1 and len(args.review)>40, 'Need one id and explicit visual review'
        cid=ids[0];variants=jobs[cid]
        assert args.variant not in read('rejected-candidates.json', {}).get(cid, {}).get('variants', []), 'Candidate was rejected'
        assert len(variants)>=2 and all(v['status']=='complete' for v in variants), 'Both candidates must finish'
        assert sum(v['gpu_seconds'] for v in variants)>=300, 'At least five minutes of actual generation work per card'
        v=next(v for v in variants if v['variant']==args.variant)
        src=Path(v['source'])
        with Image.open(src) as im: assert im.size==(1536,2304);im.verify()
        manifest=json.loads((HERE/'manifest.json').read_text(encoding='utf-8'))
        item=next(x for x in manifest['items'] if x['id']==cid)
        mapping=read('old-layout-export-map.json');row=next(x for x in mapping if x['id']==cid)
        dests=[Path(row['target']),Path(manifest['portraitOutputDirectory'])/item['filename']]
        digest=hashlib.sha256(src.read_bytes()).hexdigest()
        for dest in dests:
            dest.parent.mkdir(parents=True,exist_ok=True)
            if dest.exists():
                backup=ROOT/'backups'/str(int(time.time()))/dest.name;backup.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(dest,backup)
            shutil.copy2(src,dest)
            assert hashlib.sha256(dest.read_bytes()).hexdigest()==digest
        for old in row.get('oldPaths', []):
            old = Path(old)
            if old.exists() and old.resolve() != dests[0].resolve():
                assert old.resolve().is_relative_to(Path(manifest['classifiedOutputDirectory']).resolve())
                backup = ROOT/'backups'/'replaced-old-layout'/old.name
                backup.parent.mkdir(parents=True, exist_ok=True)
                if not backup.exists(): shutil.copy2(old, backup)
                assert hashlib.sha256(backup.read_bytes()).digest() == hashlib.sha256(old.read_bytes()).digest()
                old.unlink()
        accepted[cid]={'id':cid,'name':item['name'],'status':'accepted','size':[1536,2304],'source':str(src),'destinations':[str(d) for d in dests],'review':args.review,'gpu_seconds':sum(v['gpu_seconds'] for v in variants),'sha256':digest,'time':time.time()}
        write('accepted.json',accepted)
        row.update(deliveryStatus='delivered',deliveredPaths=[str(d) for d in dests]);write('old-layout-export-map.json',mapping)
        print('DELIVERED',item['name'],dests[0])

if __name__=='__main__': run()
