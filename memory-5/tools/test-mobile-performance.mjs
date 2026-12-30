import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
const path=new URL('../src/main/resources/static/',import.meta.url);
const read=name=>readFile(new URL(name,path),'utf8');

function runtime(platform='Android'){
    const events={},classes=new Set(),workerJobs=[];let workerInstance,closed=0;
    const root={dataset:{},classList:{add:name=>classes.add(name)}};
    const document={documentElement:root,head:{append(){}},querySelectorAll:()=>[],querySelector:()=>null,addEventListener:(name,fn)=>{events[name]=fn;},
        createElement:tag=>tag==='canvas'?{getContext:()=>({drawImage(){}}),toBlob:callback=>callback(new Blob(['thumbnail']))}:{} };
    class WorkerMock{constructor(){workerInstance=this;}postMessage(data){workerJobs.push(data);}terminate(){this.terminated=true;}}
    const win={parent:null,addEventListener:(name,fn)=>{events[name]=fn;},matchMedia:()=>({matches:false}),};win.parent=win;
    const context={window:win,document,navigator:{userAgent:platform,platform:'',maxTouchPoints:0},localStorage:{getItem:()=>null},
        Object,Blob,Worker:WorkerMock,URL:{createObjectURL:()=> 'blob:worker',revokeObjectURL(){}},URLSearchParams,
        createImageBitmap:async()=>({width:384,height:384,close(){closed++;}}),setTimeout,clearTimeout,location:{search:''}};
    return {context,events,classes,workerJobs,get worker(){return workerInstance;},get closed(){return closed;}};
}

test('phone activates lightweight mode; desktop keeps its current presentation',async()=>{
    const source=await read('js/site-theme.js');
    const mobile=runtime();vm.runInNewContext(source,mobile.context);
    assert.equal(mobile.context.window.SekaiMobile.enabled,true);assert.ok(mobile.classes.has('sekai-mobile-lite'));
    const desktop=runtime('Windows');vm.runInNewContext(source,desktop.context);
    assert.equal(desktop.context.window.SekaiMobile,undefined);
});

test('mobile carousel and selection scripts exit before creating animation loops',async()=>{
    for(const name of ['circular-selection','songs-selection','playlists-selection']){
        vm.runInNewContext(await read(`js/${name}.js`),{window:{SekaiMobile:{enabled:true}},document:{querySelectorAll(){throw Error('should not scan carousel');}},requestAnimationFrame(){throw Error('should not animate');}});
    }
});

test('media parsing is passed to a worker; result and worker cleanup are handled',async()=>{
    const state=runtime();vm.runInNewContext(await read('js/site-theme.js'),state.context);
    const file=new Blob(['media']);const pending=state.context.window.SekaiMobile.readMetadata(file,{skipCovers:true});
    assert.equal(state.workerJobs.length,1);assert.equal(state.workerJobs[0].file,file);
    state.worker.onmessage({data:{id:state.workerJobs[0].id,result:{common:{title:'test'}}}});
    assert.equal((await pending).common.title,'test');
    state.events.pagehide();assert.equal(state.worker.terminated,true);
});

test('thumbnails are cached for the same file and decoded bitmap is released',async()=>{
    const state=runtime();vm.runInNewContext(await read('js/site-theme.js'),state.context);
    const file=new Blob([new Uint8Array(100000)]);
    const first=await state.context.window.SekaiMobile.thumbnail(file);
    const second=await state.context.window.SekaiMobile.thumbnail(file);
    assert.equal(first,second);assert.equal(state.closed,1);assert.ok(first.size<file.size);
});

test('valid sidecars avoid metadata parsing during import; filename retains title and artist',async()=>{
    const source=await read('js/local-player.js');const start=source.indexOf('    async function coverUrl(');const end=source.indexOf('    function prepareServer(',start);
    assert.ok(start>0&&end>start);
    let parses=0;const file={name:'artist - title.flac'};const cover=new Blob(['cover']);
    const track={file,lyrics:'[00:01]line'};
    const context={mobileLite:true,Blob,URL:{createObjectURL:()=> 'blob:cover',revokeObjectURL(){}},
        window:{SekaiMobile:{thumbnail:async file=>file}},sidecars:new Map([['artist - title',{name:'artist - title.lrc'}]]),coverFiles:new Map([['artist - title',cover]]),handles:new WeakMap(),
        stem:file=>file.name.replace(/\.[^.]+$/,''),readLocalLyric:async()=> '[00:01]line',parseLyrics:()=>[{seconds:1,text:'line'}],parser:async()=>{parses++;throw Error('must not parse');}};
    vm.runInNewContext(source.slice(start,end)+'\nthis.prepareTrack=prepare;',context);
    await context.prepareTrack(track,{metadataOnly:true});
    assert.equal(parses,0);assert.equal(track.title,'title');assert.equal(track.artist,'artist');assert.equal(track.ready,true);
});

test('light player updates two lyric fields only when the active line changes',async()=>{
    const listeners={},pageEvents={};let writes=0,nextCalls=0;
    const element=()=>({dataset:{},addEventListener(){},set textContent(value){this.value=value;writes++;},get textContent(){return this.value;}});
    const nodes=Object.fromEntries(['status','title','artist','cover','lyric','next-line','previous','next'].map(name=>[name,element()]));
    const audio={currentTime:3000,readyState:1,duration:10000,addEventListener:(name,fn)=>listeners[name]=fn,pause(){},removeAttribute(){this.cleared=true;},load(){},play:async()=>{}};
    const stage=element();const track={key:'a',title:'Title',artist:'Artist',rows:Array.from({length:10000},(_,i)=>({seconds:i,text:`line ${i}`})),restore:{},url:'blob:audio'};
    const player={track,savePreferences(){},next(){nextCalls++;},previous(){}};
    vm.runInNewContext(await read('js/mobile-stage.js'),{window:{parent:{__sekaiLocalPlayer:player},addEventListener:(name,fn)=>pageEvents[name]=fn},document:{getElementById:name=>nodes[name],querySelector:name=>name==='audio'?audio:stage},localStorage:{getItem:()=>null},Date,Number,Math,requestAnimationFrame(){throw Error('no animation loop');},setInterval(){throw Error('no polling loop');}});
    listeners.timeupdate();const count=writes;listeners.timeupdate();assert.equal(writes,count);
    assert.equal(nodes.lyric.textContent,'line 3000');assert.equal(nodes['next-line'].textContent,'line 3001');
    listeners.ended();assert.equal(nextCalls,1);pageEvents.pagehide({persisted:false});assert.equal(audio.cleared,true);
});

test('native resources include the optimized code and stage, and iOS blocks old heavy scripts',async()=>{
    const android=new URL('../android-app/app/src/main/assets/web/',import.meta.url);
    for(const name of ['js/site-theme.js','js/local-player.js','js/mobile-stage.js','css/mobile-performance.css']){
        const content=await readFile(new URL(name,android),'utf8');assert.ok(content.length>0);
    }
    const rules=JSON.parse(await readFile(new URL('../ios-app/SekaiSong/MobileAssets/rules.json',import.meta.url),'utf8'));
    const filter=new RegExp(rules[0].trigger['url-filter']);
    assert.ok(filter.test('https://sekaisong.com/js/circular-selection.js?v=old'));
    assert.equal(filter.test('https://sekaisong.com/local-player/library'),false);
});
