/* 工作台按服务端归属显示记录；所有外部正文使用textContent，人工核对与本人选择单独提交。 */
(function(){
  'use strict';
  const $=id=>document.getElementById(id);let currentUser='';
  const labels={avoidStairs:'避免台阶',needsElevator:'需要电梯',maxContinuousWalkMinutes:'连续步行上限（分钟）',restEveryMinutes:'休息间隔（步行分钟）',minDoorWidthCm:'最小门宽（厘米）',maxSlopePercent:'最大坡度（%）',needsAccessibleToilet:'需要无障碍卫生间',stepFree:'无台阶',elevatorAvailable:'电梯可用',accessibleToilet:'无障碍卫生间',restSeat:'休息座椅',doorWidthCm:'门宽（厘米）',slopePercent:'坡度（%）',observedAt:'观察时间',expiresAt:'证据有效至'};
  const states={PENDING:'待本人核对',OWNER_CONFIRMED:'本人已核对（非官方认证）',SIMULATION_CONFIRMED:'模拟核对',REJECTED:'不采信',DRAFT:'报告草稿',EVIDENCE_COMPLETE:'证据链齐备',SIMULATION_EVIDENCE_COMPLETE:'模拟证据链齐备'};
  function resultState(value){const simulation=value.startsWith('SIMULATION_');const code=value.replace(/^SIMULATION_/,'');return(simulation?'模拟：':'')+({NO_CONFLICT_FOUND:'未发现已给条件冲突',INCOMPLETE:'仍有待核实条件',CONFLICTS_FOUND:'发现条件冲突'}[code]||'结果待解读');}
  function el(tag,text){const node=document.createElement(tag);if(text!==undefined)node.textContent=text;return node;}
  function text(value){return value===null||value===undefined?'未确认':value===true?'是':value===false?'否':String(value);}
  function line(box,label,value){box.appendChild(el('p',label+'：'+text(value)));}
  function chat(box,prompt,label){const link=el('a',label||'在对话中继续 →');link.href='/chat?prompt='+encodeURIComponent(prompt);box.appendChild(link);}
  async function api(path,options){
    const response=await fetch('/api/travel/lab'+path,options);
    if(response.status===401){location.href='/login';throw new Error('请先登录');}
    const data=await response.json();if(!response.ok)throw new Error(data.error||data.message||'操作未完成');return data;
  }
  async function post(path,body){return api(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body||{})});}
  function button(box,title,action){const node=el('button',title);node.className='st-btn';node.type='button';node.onclick=async()=>{node.disabled=true;try{await action();await refresh();}catch(error){$('labMessage').textContent=error.message;}finally{node.disabled=false;}};box.appendChild(node);return node;}
  function source(box,value){if(!value)return;const p=el('p','来源：');if(/^https?:\/\//.test(value)){const a=el('a',value);a.href=value;a.target='_blank';a.rel='noopener noreferrer';p.appendChild(a);}else p.appendChild(el('span',value));box.appendChild(p);}
  function photos(box,ids){(ids||[]).forEach(id=>{const image=el('img');image.src='/api/travel/lab/photos/'+encodeURIComponent(id);image.alt='本人提交的现场证据';image.loading='lazy';box.appendChild(image);});}
  function review(box,path){
    const form=el('form');const label=el('label','核对结论');const choice=el('select');[['true','本人核对通过'],['false','不采信该证据']].forEach(([value,title])=>{const option=el('option',title);option.value=value;choice.appendChild(option);});label.appendChild(choice);form.appendChild(label);
    const note=el('textarea');note.placeholder='请说明核对依据，照片或文字本身不代表全程可通行';note.required=true;note.maxLength=1000;form.appendChild(note);
    const agreed=el('input');agreed.type='checkbox';agreed.required=true;const check=el('label');check.className='check';check.append(agreed,el('span','我已自行核对，理解这是本人声明而非官方认证'));form.appendChild(check);
    const submit=el('button','提交本人核对');submit.className='st-btn';submit.type='submit';form.appendChild(submit);
    form.onsubmit=async event=>{event.preventDefault();submit.disabled=true;try{await post(path,{approved:choice.value==='true',humanConfirmed:agreed.checked,note:note.value});await refresh();}catch(error){$('labMessage').textContent=error.message;}finally{submit.disabled=false;}};
    box.appendChild(form);
  }
  function simpleForm(box,fields,title,action){
    const form=el('form');const values={};fields.forEach(([key,label,type,value])=>{const item=el('label',label);const input=el('input');input.type=type||'text';input.required=true;input.value=value??'';if(type==='number'){input.min='0';input.step='any';}item.appendChild(input);form.appendChild(item);values[key]=input;});
    const submit=el('button',title);submit.type='submit';submit.className='st-btn';form.appendChild(submit);
    form.onsubmit=async event=>{event.preventDefault();submit.disabled=true;try{await action(Object.fromEntries(Object.entries(values).map(([key,input])=>[key,input.value])));await refresh();}catch(error){$('labMessage').textContent=error.message;}finally{submit.disabled=false;}};
    box.appendChild(form);
  }
  function renderResearch(box,item){
    const data=item.data;data.tasks.forEach(task=>{box.appendChild(el('h3',task.title));line(box,'研究问题',task.question);line(box,'考察地点',task.place);line(box,'所需材料',task.requiredTypes.map(type=>({PHOTO:'照片',NOTE:'笔记',SOURCE:'来源'})[type]).join('、'));});
    (data.submissions||[]).forEach(evidence=>{const section=el('section');section.appendChild(el('h3','现场证据 · '+evidence.taskId));line(section,'核对状态',states[evidence.review]||evidence.review);line(section,'内容',evidence.content);line(section,'采集时间',evidence.collectedAt);if(evidence.simulated)section.appendChild(el('strong','模拟材料'));source(section,evidence.source);if(evidence.photoId)photos(section,[evidence.photoId]);review(section,'/research/'+item.id+'/evidence/'+evidence.id+'/review');box.appendChild(section);});
    if(data.report){box.appendChild(el('h3',states[data.report.status]||data.report.status));data.report.sections.forEach(section=>{line(box,section.question,section.answer);line(box,'待补充',(section.pending||[]).join('；')||'暂无结构缺项');});const download=el('a','下载含证据引用的Markdown报告');download.href='/api/travel/lab/research/'+item.id+'/report';box.appendChild(download);box.appendChild(el('p',data.report.notice));}
    chat(box,'请读取研学项目'+item.id+'，根据现有任务和已核对材料，帮助我补充证据或整理可溯源报告。','继续研学任务与报告 →');
  }
  async function renderGroup(box,item){
    const data=item.data;const members=await api('/groups/'+item.id+'/members');
    line(box,'组成员',members.map(member=>member.userName+(member.accepted?'（已加入）':'（待接受）')).join('、'));
    line(box,'共同决定',data.agreement?'全体已加入成员选择了 '+(data.candidates.find(candidate=>candidate.id===data.agreement)?.title||data.agreement):'尚未达成一致');
    if(item.owner===currentUser)simpleForm(box,[['username','被邀请账号','text']],'创建站内邀请',values=>post('/groups/'+item.id+'/invite',values));
    else button(box,'退出协商并移除本人的组内约束',()=>post('/groups/'+item.id+'/leave'));
    const own=data.constraints[currentUser]||{};
    simpleForm(box,[['budgetLimit','本人总预算（元）','number',own.budgetLimit],['availableFrom','本人可用开始','datetime-local',own.availableFrom],['availableUntil','本人可用结束','datetime-local',own.availableUntil],['maxWalkMinutes','连续步行上限（分钟）','number',own.maxWalkMinutes],['requiredTags','必须项目，用逗号分隔；无则填“无”','text',(own.requiredTags||[]).join('，')||'无'],['preferredTags','偏好项目；无则填“无”','text',(own.preferredTags||[]).join('，')||'无'],['avoidTags','排除项目；无则填“无”','text',(own.avoidTags||[]).join('，')||'无']],'保存本人约束（会清除旧确认）',values=>{
      ['requiredTags','preferredTags','avoidTags'].forEach(key=>{values[key]=values[key].trim()==='无'?[]:[...new Set(values[key].split(/[,，]/).map(value=>value.trim()).filter(Boolean))];});values.budgetLimit=Number(values.budgetLimit);values.maxWalkMinutes=Number(values.maxWalkMinutes);return post('/groups/'+item.id+'/constraints',values);
    });
    (data.comparison||[]).forEach(candidate=>{box.appendChild(el('h3',candidate.title));line(box,'硬约束冲突',candidate.violations.join('；')||'未发现已提交条件冲突');line(box,'最不满意成员未满足偏好数',candidate.worstMissedPreferences);line(box,'全组未满足偏好数',candidate.totalMissedPreferences);});
    (data.candidates||[]).forEach(candidate=>{line(box,candidate.title,'人均'+candidate.costPerPerson+'元，'+candidate.startAt+'—'+candidate.endAt);button(box,'我选择“'+candidate.title+'”',()=>post('/groups/'+item.id+'/confirm',{candidateId:candidate.id}));});
    Object.entries(data.votes||{}).forEach(([user,choice])=>line(box,user+'的本人选择',data.candidates.find(candidate=>candidate.id===choice)?.title||choice));
    chat(box,'请读取协商组'+item.id+'，在已加入成员约束基础上帮助比较候选；不要替任何成员提交或确认。','继续讨论候选 →');
  }
  async function render(item){
    const box=el('article');box.className='lab-card';box.appendChild(el('h2',item.title));const data=item.data;
    if(data.simulated)box.appendChild(el('strong','模拟数据，不用于真实出行'));
    if(item.kind==='AREA_OBSERVATION'){
      line(box,'性质','历史单帧线索，非当前环境或安全结论');
      line(box,'拍摄时间',new Date(data.capturedAt).toLocaleString());line(box,'核对状态','待核对，未经硬件认证');
      line(box,'相机实际朝向',data.cameraHeading===null?'未知':data.cameraHeading+'°');
      photos(box,[data.photoId]);(data.analysis?.visibleItems||[]).forEach(value=>line(box,'可见线索',value.description));
      line(box,'未确认',(data.analysis?.uncertainties||[]).join('；'));line(box,'限制',data.notice);
    }else if(item.kind==='GROUP')await renderGroup(box,item);
    else if(item.kind==='RESEARCH')renderResearch(box,item);
    else if(item.kind==='ACCESS_NEED'){Object.entries(labels).filter(([key])=>key in data).forEach(([key,label])=>line(box,label,data[key]));chat(box,'请读取通行需求'+item.id+'，先问我地点和时间，再根据已有证据安排休息点与路线。');}
    else if(item.kind==='ACCESS_EVIDENCE'){
      line(box,'核对状态',states[data.review]||data.review);line(box,'范围',data.city+' · '+data.from+' → '+data.to);Object.entries(labels).filter(([key])=>key in data).forEach(([key,label])=>line(box,label,data[key]));source(box,data.source);photos(box,data.photoIds);review(box,'/cases/'+item.id+'/review');
      chat(box,'请针对通行证据'+item.id+'帮我上报观察到的障碍，先问我实际情况与是否为模拟，不要自动确认现场事实。','上报相关障碍 →');
    }else if(item.kind==='BARRIER'){
      line(box,'核对状态',states[data.review]||data.review);line(box,'描述',data.description);line(box,'已解除',data.resolved);photos(box,data.photoIds);review(box,'/cases/'+item.id+'/review');
      if(!data.resolved)simpleForm(box,[['note','我确认障碍已解除，说明依据','text']],'记录解除',values=>post('/barriers/'+item.id+'/resolve',values));
      chat(box,'请读取障碍报告'+item.id+'，根据我已有通行需求和锁定事项讨论局部重排候选；待核实条件不能当作可通行。','讨论局部重排 →');
    }
    return box;
  }
  async function refresh(){
    $('labMessage').textContent='正在读取项目…';try{
      const [items,invitations]=await Promise.all([api('/cases?kind='+encodeURIComponent($('caseKind').value)),api('/invitations')]);
      const cards=await Promise.all(items.map(render));$('labCases').replaceChildren(...cards);
      if(!items.length)$('labCases').appendChild(el('p','还没有这一类项目，可从上方进入对话创建。'));
      $('labInvitations').replaceChildren();invitations.forEach(invite=>{const row=el('section');line(row,invite.title,'组织者：'+invite.organizer);const agreed=el('input');agreed.type='checkbox';const label=el('label');label.className='check';label.append(agreed,el('span','我同意加入，并向同组成员共享我主动填写的功能约束'));row.appendChild(label);const accept=button(row,'本人接受邀请',()=>post('/groups/'+invite.id+'/join'));accept.disabled=true;agreed.onchange=()=>{accept.disabled=!agreed.checked;};button(row,'谢绝邀请',()=>post('/groups/'+invite.id+'/leave'));$('labInvitations').appendChild(row);});
      if(!invitations.length)$('labInvitations').textContent='暂无待接受邀请。';$('labMessage').textContent='';
    }catch(error){$('labMessage').textContent=error.message;}
  }
  document.querySelectorAll('[data-start]').forEach(link=>{link.href='/chat?prompt='+encodeURIComponent(link.dataset.start);});
  $('fieldPhotoForm').onsubmit=async event=>{event.preventDefault();const submit=event.currentTarget.querySelector('button');submit.disabled=true;try{const data=new FormData();data.append('file',$('fieldPhoto').files[0]);const result=await api('/photos',{method:'POST',body:data});const box=$('photoResult');box.replaceChildren();photos(box,[result.id]);chat(box,'请用inspectFieldPhoto检查我上传的现场照片，照片编号'+result.id+'。只描述可见线索，并问我想关联哪项通行证据或研学任务。','在对话中分析并关联照片 →');}catch(error){$('labMessage').textContent=error.message;}finally{submit.disabled=false;}};
  $('labDemo').onclick=async()=>{$('labDemo').disabled=true;$('labMessage').textContent='正在创建明确标注的模拟演示并查询路线…';try{const result=await post('/simulation');const box=el('article');box.className='lab-card';box.appendChild(el('h2','模拟障碍与重排结果'));line(box,'障碍前',resultState(result.before.status));line(box,'障碍后',resultState(result.after.status));line(box,'推荐候选',result.replan.recommendedIndex===null?'暂无已核对可推荐候选':result.replan.recommendedIndex+1);box.appendChild(el('p','通行设施与障碍为模拟，不是实地核验。地图失败或路线变化时会保留待核实。'));$('labCases').prepend(box);$('labMessage').textContent='模拟数据已创建，可切换类别查看。';}catch(error){$('labMessage').textContent=error.message;}finally{$('labDemo').disabled=false;}};
  $('labRefresh').onclick=refresh;$('caseKind').onchange=refresh;
  fetch('/api/auth/me').then(response=>response.json()).then(value=>{currentUser=value.data?.userName||'';return refresh();}).catch(error=>{$('labMessage').textContent=error.message;});
})();
