/* 查询和提醒的归属由服务端登录态决定；外部检索正文按纯文本展示。 */
(function(){
  'use strict';
  const labels={CLOTHING:'衣 · 出行准备',FOOD:'食 · 美食',STAY:'住 · 住宿',TRANSPORT:'行 · 交通门票',REMINDER:'日历提醒',ITINERARY:'行程'};
  const $=id=>document.getElementById(id);let rows=[];
  async function request(url,options){
    const response=await fetch(url,options);
    if(response.status===401){location.href='/login';throw new Error('请先登录');}
    if(response.status===204){return null;}
    const data=await response.json();if(!response.ok)throw new Error(data.error||'操作失败，请重试');return data;
  }
  function render(){
    const box=$('travelItems');box.replaceChildren();
    const items=rows.filter(item=>$('travelFilter').value==='ALL'||item.category===$('travelFilter').value);
    if(!items.length){box.textContent='还没有记录。可从上方进入对话查询衣食住行，或添加提醒。';return;}
    items.forEach(item=>{
      const card=document.createElement('article');card.className='travel-item';
      const title=document.createElement('h3');title.textContent=(labels[item.category]||'旅行')+' · '+item.title;card.appendChild(title);
      const status=document.createElement('p');status.textContent=item.status==='CANCELLED'?'已取消 / 已移除':item.status==='INFO'?'查询记录 · 未创建订单':'有效提醒';card.appendChild(status);
      if(item.eventAt){const time=document.createElement('p');time.textContent='事件：'+item.eventAt.replace('T',' ')+'；提醒：'+item.remindAt.replace('T',' ')+'（北京时间）';card.appendChild(time);}
      const details=renderDetails(item.details);card.appendChild(details);
      if(item.status!=='CANCELLED'){
        if(item.category==='REMINDER'){
          const link=document.createElement('a');link.href='/api/travel/reminders/'+encodeURIComponent(item.id)+'/calendar';link.textContent='下载日历文件';card.appendChild(link);
        }
        /* 行程卡片多两个动作：一键转提醒、出行清单。两者都在服务端按登录态校验归属。 */
        if(item.category==='ITINERARY'){
          const actions=document.createElement('div');actions.className='travel-actions';
          const toReminders=document.createElement('button');toReminders.className='st-btn primary';toReminders.textContent='一键转提醒';
          toReminders.onclick=async()=>{toReminders.disabled=true;$('travelMessage').textContent='正在按行程创建提醒…';
            try{const r=await request('/api/travel/itineraries/'+encodeURIComponent(item.id)+'/reminders',{method:'POST'});
              const created=(r.created||[]).map(x=>'· '+x.eventAt.replace('T',' ')+' '+x.title).join('\n');
              $('travelMessage').textContent=r.summary+(created?'\n'+created:'')+((r.skipped||[]).length?'\n跳过：'+r.skipped.join('；'):'');
              await load();}catch(e){$('travelMessage').textContent=e.message;}finally{toReminders.disabled=false;}};
          const checklist=document.createElement('button');checklist.className='st-btn';checklist.textContent='出行清单';
          checklist.onclick=async()=>{checklist.disabled=true;
            try{const r=await request('/api/travel/itineraries/'+encodeURIComponent(item.id)+'/checklist');
              const panel=$('travelChecklist');panel.hidden=false;panel.replaceChildren();
              const head=document.createElement('h3');head.textContent='出行清单 · '+item.title;panel.appendChild(head);
              (r.items||[]).forEach(it=>{const line=document.createElement('label');line.className='travel-check';
                const box2=document.createElement('input');box2.type='checkbox';
                const span=document.createElement('span');span.textContent=it.group+'：'+it.text;line.appendChild(box2);line.appendChild(span);panel.appendChild(line);});
              panel.scrollIntoView({behavior:'smooth',block:'nearest'});
            }catch(e){$('travelMessage').textContent=e.message;}finally{checklist.disabled=false;}};
          actions.appendChild(toReminders);actions.appendChild(checklist);
          /* 时间轴是只读视图，单独开一页：甘特要横向铺开，塞进卡片会挤成一列。 */
          const timeline=document.createElement('a');timeline.className='st-btn';timeline.textContent='时间轴';
          timeline.href='/itinerary-gantt?id='+encodeURIComponent(item.id);actions.appendChild(timeline);
          card.appendChild(actions);
        }
        const cancel=document.createElement('button');cancel.className='st-btn';cancel.textContent=item.category==='REMINDER'?'取消提醒':'移除记录';
        cancel.onclick=async()=>{cancel.disabled=true;try{await request('/api/travel/items/'+encodeURIComponent(item.id)+'/cancel',{method:'POST'});await load();$('travelMessage').textContent='已取消。如已导入系统日历，请自行删除日历中的事件。';}catch(e){$('travelMessage').textContent=e.message;}finally{cancel.disabled=false;}};card.appendChild(cancel);
      }
      box.appendChild(card);
    });
  }
  async function load(){try{rows=await request('/api/travel/items');render();}catch(e){$('travelMessage').textContent=e.message;}}
  /* 拆行渲染：外部检索回来的正文混着标题、链接、JSON 尾巴和裸网址，整块丢进 <pre> 里
     在手机上会横着滚成一团。这里只做「分行 + 可点链接 + 原样保留」，不改写任何一个字的结论。 */
  function renderDetails(text){
    const box=document.createElement('div');box.className='travel-details';
    String(text||'').split('\n').forEach(raw=>{
      const line=raw.trim();
      if(!line){return;}
      const pre=document.createElement('p');
      const link=/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/.exec(line);
      if(link){const a=document.createElement('a');a.href=link[2];a.target='_blank';a.rel='noopener noreferrer';a.textContent=link[1];pre.appendChild(a);}
      else if(/^https?:\/\//.test(line)){const a=document.createElement('a');a.href=line;a.target='_blank';a.rel='noopener noreferrer';a.textContent=line;pre.appendChild(a);}
      else{pre.textContent=line;}
      box.appendChild(pre);
    });
    return box;
  }
  $('reminderForm').onsubmit=async event=>{
    event.preventDefault();const button=event.submitter;button.disabled=true;
    try{await request('/api/travel/reminders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({title:$('reminderTitle').value,eventTime:$('reminderTime').value+':00',minutesBefore:Number($('reminderLead').value)})});$('reminderForm').reset();$('travelMessage').textContent='提醒已保存。请下载日历文件并导入日历以获得离线通知。';await load();}
    catch(e){$('travelMessage').textContent=e.message;}finally{button.disabled=false;}
  };
  $('travelRefresh').onclick=load;$('travelFilter').onchange=render;load();

  /* 行程表单：先在页面上攒时间点，再一次性提交。攒的过程放在页面里而不是每加一条打一次接口，
     是为了让用户能在提交前删掉填错的时间；真正的校验（日期先后、时长范围、总数上限）仍在服务端。 */
  const pending=[];
  function renderPending(){
    const list=$('tripStops');list.replaceChildren();
    pending.forEach((stop,index)=>{
      const li=document.createElement('li');
      const text=document.createElement('span');
      text.textContent=stop.date+' '+(stop.time||'时段待定')+' '+(stop.activity||'(未填活动)')
        +(stop.durationMinutes?'（约'+stop.durationMinutes+'分钟）':'')+(stop.transport?'｜交通：'+stop.transport:'');
      const del=document.createElement('button');del.type='button';del.textContent='删除';
      del.onclick=()=>{pending.splice(index,1);renderPending();};
      li.appendChild(text);li.appendChild(del);list.appendChild(li);
    });
  }
  $('tripAdd').onclick=()=>{
    const activity=$('tripActivity').value.trim();
    if(!$('tripDate').value||!activity){$('travelMessage').textContent='至少填写日期和活动，例如「西湖步行游览」。';return;}
    const duration=Number($('tripDuration').value);
    pending.push({date:$('tripDate').value,time:$('tripTime').value||'',
      activity,durationMinutes:duration>0?duration:null,transport:$('tripTransport').value.trim()});
    $('tripActivity').value='';$('tripDuration').value='';$('tripTransport').value='';
    $('travelMessage').textContent='已添加 '+pending.length+' 个时间点，填写完成后点「保存行程」。';
    renderPending();
  };
  $('itineraryForm').onsubmit=async event=>{
    event.preventDefault();
    if(!pending.length){$('travelMessage').textContent='先添加至少一个时间点。';return;}
    const button=event.submitter;button.disabled=true;
    try{
      const result=await request('/api/travel/itineraries',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({title:$('tripTitle').value,city:$('tripCity').value,stops:pending})});
      pending.length=0;renderPending();$('itineraryForm').reset();
      $('travelMessage').textContent=result.saved?'行程已保存，编号：'+result.id+'。可在下方卡片点「一键转提醒」或「出行清单」。'
        :'行程已生成，但未能保存到旅行服务管理；时间线如下：\n'+result.text;
      await load();
    }catch(e){$('travelMessage').textContent=e.message;}finally{button.disabled=false;}
  };
})();
