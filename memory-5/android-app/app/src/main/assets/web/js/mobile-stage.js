(()=>{
    'use strict';
    const player=window.parent!==window ? window.parent.__sekaiLocalPlayer : null;
    const track=player?.track;
    const status=document.getElementById('status');
    if(!track){status.textContent='请先关联并选择歌曲。';return;}
    const audio=document.querySelector('audio');
    document.querySelector('.now-playing').dataset.songId=track.key;
    document.getElementById('title').textContent=track.title || '本地音乐';
    document.getElementById('artist').textContent=track.artist || '';
    document.getElementById('cover').src=track.cover || '/images/login-music-room.png';
    audio.src=track.url;
    const volume=Number(localStorage.getItem('sekai.player.volume') ?? 1);
    const rate=Number(localStorage.getItem('sekai.player.playbackRate') ?? 1);
    audio.volume=Number.isFinite(volume)?Math.max(0,Math.min(1,volume)):1;
    audio.playbackRate=Number.isFinite(rate)?Math.max(.25,Math.min(4,rate)):1;
    const rows=track.rows || [];
    const current=document.getElementById('lyric'),next=document.getElementById('next-line');
    let active=-2,savedAt=0;
    function sync(){
        let low=0,high=rows.length;
        while(low<high){const mid=(low+high)>>>1;if(rows[mid].seconds<=audio.currentTime)low=mid+1;else high=mid;}
        const index=low-1;
        if(index!==active){active=index;current.textContent=rows[index]?.text || (rows.length?'音乐即将开始':'暂无同步歌词');next.textContent=rows[index+1]?.text || '';}
        if(Date.now()-savedAt>10000){savedAt=Date.now();player.savePreferences();}
    }
    audio.addEventListener('timeupdate',sync);
    audio.addEventListener('loadedmetadata',()=>{
        if(player.track!==track)return;
        const position=Number(track.restore?.time);
        if(Number.isFinite(position)&&position>0&&position<audio.duration-3)audio.currentTime=position;
        sync();
        if(track.restore?.playing)audio.play().catch(()=>{status.textContent='点击播放按钮开始播放。';});
    },{once:true});
    for(const event of ['pause','volumechange','ratechange'])audio.addEventListener(event,()=>player.savePreferences());
    audio.addEventListener('ended',()=>{
        if(player.track!==track)return;
        if(localStorage.getItem('sekai.player.playMode')==='repeat-one'){audio.currentTime=0;audio.play().catch(()=>{});}else player.next();
    });
    audio.addEventListener('error',()=>{status.textContent='此音频暂时无法播放，请检查文件或格式。';});
    document.getElementById('previous').addEventListener('click',()=>player.previous());
    document.getElementById('next').addEventListener('click',()=>player.next());
    window.parent.__sekaiListening?.attach(audio,track,'disc');
    window.addEventListener('pagehide',event=>{audio.pause();if(!event.persisted){audio.removeAttribute('src');audio.load();}});
})();
