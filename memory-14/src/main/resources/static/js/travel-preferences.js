/* 只提交用户实际修改的字段，未显示或未修改的档案字段保持原值。 */
(function(){
  'use strict';
  const form=document.getElementById('preferenceForm');
  if(!form)return;
  const message=document.getElementById('preferenceMessage');
  const save=document.getElementById('savePreferences');
  const clear=document.getElementById('clearPreferences');
  let original={};
  async function request(options){
    const response=await fetch('/api/travel/preferences',options);
    if(response.status===401){location.href='/login';throw new Error('请先登录');}
    const data=await response.json();if(!response.ok)throw new Error(data.error||'偏好操作失败');return data;
  }
  function apply(data){original=data;form.querySelectorAll('input[name]').forEach(input=>{input.value=data[input.name]||'';});}
  function busy(value){save.disabled=value;clear.disabled=value;form.querySelectorAll('input').forEach(input=>{input.disabled=value;});}
  async function load(){busy(true);try{apply(await request());}catch(error){message.textContent=error.message;return;}busy(false);}
  form.addEventListener('submit',async event=>{
    event.preventDefault();const changes={};
    form.querySelectorAll('input[name]').forEach(input=>{const value=input.value.trim();if(value!==(original[input.name]||''))changes[input.name]=value||null;});
    if(!Object.keys(changes).length){message.textContent='没有需要保存的修改。';return;}
    busy(true);try{apply(await request({method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(changes)}));message.textContent='旅行偏好已保存，后续个性化查询可复用。';}
    catch(error){message.textContent=error.message;}finally{busy(false);}
  });
  clear.addEventListener('click',async()=>{
    busy(true);try{apply(await request({method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({keys:['ALL']})}));message.textContent='偏好档案已清空；既有聊天记录保持原样。';}
    catch(error){message.textContent=error.message;}finally{busy(false);}
  });
  load();
})();
