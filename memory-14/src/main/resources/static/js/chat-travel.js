/* 聊天内复用随行工具，保持同一页面与同一对话。 */
(() => {
 const $=id=>document.getElementById(id), panel=$('chatTravelPanel');
 const inspiration=$('chatInspiration'), inspirationToggle=$('inspirationToggle');
 function closeInspiration(focus=false){
  inspiration.hidden=true;inspirationToggle.setAttribute('aria-expanded','false');
  if(focus)inspirationToggle.focus();
 }
 inspirationToggle.onclick=()=>{
  if(!inspiration.hidden){closeInspiration(true);return;}
  document.body.append(inspiration);
  inspiration.hidden=false;inspirationToggle.setAttribute('aria-expanded','true');
  const rect=inspirationToggle.getBoundingClientRect();
  inspiration.style.left=Math.max(8,Math.min(rect.left,innerWidth-inspiration.offsetWidth-8))+'px';
  inspiration.style.top=Math.max(8,Math.min(rect.bottom+6,innerHeight-inspiration.offsetHeight-8))+'px';
  inspiration.querySelector('button,a').focus();
 };
 inspiration.querySelectorAll('button,a').forEach(control=>control.setAttribute('role','menuitem'));
 inspiration.addEventListener('click',event=>{if(event.target.closest('button,a'))closeInspiration();});
 document.addEventListener('pointerdown',event=>{
  if(!inspiration.hidden&&!inspiration.contains(event.target)&&!inspirationToggle.contains(event.target))closeInspiration();
 });
 inspiration.addEventListener('keydown',event=>{
  const controls=[...inspiration.querySelectorAll('button,a')],current=controls.indexOf(document.activeElement);
  let next;
  if(event.key==='ArrowDown')next=(current+1)%controls.length;
  if(event.key==='ArrowUp')next=(current-1+controls.length)%controls.length;
  if(event.key==='Home')next=0;
  if(event.key==='End')next=controls.length-1;
  if(next!==undefined){event.preventDefault();controls[next].focus();}
 });
 window.addEventListener('resize',()=>closeInspiration());
 function toggle(open,section){
  panel.hidden=!open;$('toggleChatTravel').setAttribute('aria-expanded',String(open));
  if(!open){window.dispatchEvent(new Event('travel-pause'));return;}
  $('sidebar').classList.remove('open');
  if(section==='camera')$('liveCameraPanel').open=true;
  if(section==='route')$('liveRoutePanel').open=true;
 }
 $('toggleChatTravel').onclick=()=>toggle(panel.hidden);
 $('closeChatTravel').onclick=()=>{toggle(false);inspirationToggle.focus();};
 document.querySelectorAll('[data-travel-open]').forEach(button=>button.onclick=()=>toggle(true,button.dataset.travelOpen));
 document.querySelectorAll('[data-chat-draft]').forEach(button=>button.onclick=()=>{
  if(busy){$('chatTravelHint').textContent='请等当前回复结束，再继续提问。';return;}
  $('input').value=button.dataset.chatDraft;$('input').focus();
  $('chatTravelHint').textContent='已填入问题，点击发送即可继续当前对话。';
 });
 document.addEventListener('keydown',event=>{if(event.key==='Escape'){if(!inspiration.hidden){closeInspiration(true);event.preventDefault();}else if(!panel.hidden){toggle(false);inspirationToggle.focus();}}else if(event.key==='Tab'&&!inspiration.hidden)closeInspiration(true);});
 window.addEventListener('travel-chat-question',event=>{
  if(busy){$('chatTravelHint').textContent='当前回复尚未结束，请稍后再问。';return;}
  if($('input').value.trim()){$('chatTravelHint').textContent='工具已就绪，保留了你的输入草稿；可在当前对话继续提问。';return;}
  $('input').value=event.detail.message;$('input').focus();
 });
 // 工具状态紧靠输入框展示，不另起一段聊天或更换conversationId。
 new MutationObserver(()=>{$('chatTravelHint').textContent=$('liveStatus').textContent;}).observe($('liveStatus'),{childList:true,characterData:true,subtree:true});
})();
