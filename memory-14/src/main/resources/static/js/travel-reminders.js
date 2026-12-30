/* 仅在网页打开时检查当前用户提醒，不申请浏览器通知权限。 */
(function(){
  'use strict';const shown=new Set();
  async function check(){
    try{
      const response=await fetch('/api/travel/items');if(!response.ok)return;
      const items=await response.json();const now=Date.now();
      // 同一批到期提醒只弹一次；已弹过的记在会话里，刷新页面不算新会话。
      // 迟到的打开网页（已过事件时间 12 小时以上）不再弹，避免一打开就被一堆过期事项糊满屏幕。
      items.filter(item=>item.category==='REMINDER'&&item.status==='ACTIVE'&&!shown.has(item.id)&&dueWindow(item,now)).forEach(item=>{
        shown.add(item.id);
        if(document.querySelector('[data-travel-reminder="'+item.id+'"]'))return;
        const box=document.createElement('aside');box.setAttribute('role','status');box.dataset.travelReminder=item.id;
        let stack=document.getElementById('travelReminderStack');
        if(!stack){stack=document.createElement('section');stack.id='travelReminderStack';stack.setAttribute('aria-label','旅行提醒');stack.style.cssText='position:fixed;bottom:24px;right:20px;z-index:10000;max-width:320px;max-height:70vh;overflow:auto;display:grid;gap:10px';document.body.appendChild(stack);}
        box.style.cssText='padding:20px;background:#10253f;color:#fff;border:1px solid #8fc1e8;border-radius:12px';
        const text=document.createElement('p');text.textContent='旅行提醒：'+item.title+'（'+item.eventAt.replace('T',' ')+' 北京时间）';box.appendChild(text);
        const meta=document.createElement('p');meta.style.cssText='font-size:12.5px;color:#a9c7e3;margin:4px 0 10px';
        meta.textContent=lateHours(item,now)>0?'已到事件时间，提醒略晚于计划（网页打开后才提示）。':'按设定的提前量提示。';
        box.appendChild(meta);
        const link=document.createElement('a');link.href='/travel';link.textContent='管理提醒';link.style.color='#8fc1e8';box.appendChild(link);
        const close=document.createElement('button');close.textContent='关闭';close.style.marginLeft='16px';close.onclick=()=>box.remove();box.appendChild(close);stack.appendChild(box);
      });
    }catch(error){console.debug('旅行提醒暂未刷新');}
  }
  function lateHours(item,now){return (now-new Date(item.eventAt+'+08:00').getTime())/3600000}
  function dueWindow(item,now){
    const remindAt=new Date(item.remindAt+'+08:00').getTime();
    const eventAt=new Date(item.eventAt+'+08:00').getTime();
    return now>=remindAt && now-eventAt<=12*3600000;
  }
  check();setInterval(check,30000);
})();
