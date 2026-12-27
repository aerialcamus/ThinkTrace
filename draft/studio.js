// An initial draft is a plain manuscript. No planning notes, tutoring, model calls or language checks.
window.DraftStudio=(()=>{
 'use strict'
 const paths={
  home:'M3 10.5 12 3l9 7.5M5 9v11h5v-6h4v6h5V9',
  topic:'M5 3h10l4 4v14H5z M14 3v5h5 M8.5 12h7M8.5 16h5',
  tick:'M5 12.5 10 17 19 7',
  down:'m6.5 9 5.5 5.5L17.5 9',
  book:'M12 6.5C9 4.2 5.5 4 2 4.8v14c3.6-.8 7.1-.5 10 1.4 2.9-1.9 6.4-2.2 10-1.4v-14c-3.5-.8-7-.6-10 1.7v13.6',
  saved:'M7 18.5H6a4.5 4.5 0 0 1-.5-9A6.5 6.5 0 0 1 18.2 8a5.3 5.3 0 0 1 .6 10.4H17 M9 15.5l2.2 2.2 4.5-5',
  pen:'m4 16-.8 4.8 4.8-.9L20.2 7.7a2.7 2.7 0 0 0-3.9-3.9L4 16Zm10-10 4 4M4 16l4 4'
 }
 const glyph=k=>'<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[k]+'"/></svg>'
 const brand=`<svg viewBox="0 0 44 44" width="38" height="38" aria-hidden="true">
  <g transform="translate(22 22) rotate(18)">${Array.from({length:6},(_,n)=>'<path d="M0 4C-12-1-11-20 0-20S12-1 0 4" fill="'+['#7251c1','#ac95eb','#8766d9','#6842b2','#9372dc','#b69eef'][n]+'" transform="rotate('+(60*n)+')" />').join('')}</g><circle cx="22" cy="22" r="5.5" fill="#fff"/><circle cx="22" cy="22" r="3.2" fill="#ffbc51"/></svg>`
 const inputSettings='autocapitalize="off" autocomplete="off" spellcheck="false" autocorrect="off" writingsuggestions="false" data-gramm="false" data-gramm_editor="false" data-enable-grammarly="false"'
 function status(){
  if(!$('studioSaved'))return
  $('studioSaved').innerHTML=storageFailure?'仅暂存本页':glyph('saved')+(s.draft||s.customTitle?'已保存到本机':'自动保存到本机')
 }
 function bar(active){
  const steps=cn.map((name,i)=>`<button type="button" data-stage-link="${i}" ${i===active?'aria-current="step"':''}><span>${i+1}</span>${name}</button>`).join('<i aria-hidden="true"></i>')
  return `   <div class="studioTop">
    <div class="studioBar">
     <div class="studioBrand">${brand}思路生花</div>
     <div class="studioSteps" role="group" aria-label="写作阶段">${steps}</div>
     <div class="studioLinks">
      ${active===1?'':localBadge()}
      <button type="button" id="teacherView">教师端</button>
      <button type="button" id="toTown">${glyph('home')}灵感小镇</button>
     </div>
    </div>
   </div>
`
 }
 function wire(stage,onCurrent){
  $('root').querySelectorAll('[data-stage-link]').forEach(button=>{
   const target=Number(button.dataset.stageLink)
   button.onclick=()=>target===stage?onCurrent?.():chooseStep(target)
  })
  $('toTown').onclick=Islands.home
  $('teacherView').onclick=()=>{
   if(pendingChat||pendingGrade)return notify('请等当前操作完成。')
   view(true);window.scrollTo(0,0)
  }
 }
 function mast(stage){
  const task=ThinkTask.get(),draft=stage===1
  const modes={assigned:'指定题目',free:'自由写作',sample:'试用示例'}
  const options=Object.entries(modes).filter(([id])=>!draft||id!=='sample').map(([id,name])=>
   `<button type="button" data-task="${id}" aria-pressed="${id===task.space}">${name}${id===task.space?glyph('tick'):''}</button>`).join('')
  return `<div class="studioMast">
    <div class="studioTitle">
     <details id="studioTask">
      <summary>${glyph('topic')}${modes[task.space]}${glyph('down')}</summary>
      <div class="studioChoices" role="group" aria-label="切换写作任务">${options}
       ${draft?'':'<button type="button" id="moreSettings">写作设置</button>'}
       <small>每篇文章分开保存</small>
      </div>
     </details>
     ${task.space==='free'?'<input id="studioFreeTitle" type="text" maxlength="92" aria-label="自拟题目" placeholder="自拟题目（选填）" '+inputSettings+'>':'<h1 lang="en" dir="auto">'+esc(task.title)+'</h1>'}
    </div>
    <img src="draft/flowers.svg" alt="" class="studioFlora" width="234" height="126">
   </div>`
 }
 function connectTask(stage,onCurrent){
  wire(stage,onCurrent)
  const tasks=$('studioTask'),title=$('studioFreeTitle')
  if(title){
   title.value=ThinkTask.get().title
   title.oninput=()=>{s.customTitle=title.value;save();status()}
   if(stage===0)title.onchange=()=>chat()
  }
  tasks.querySelectorAll('[data-task]').forEach(button=>{
   button.onclick=()=>{
    tasks.open=false
    const next=button.dataset.task
    if(stage===1)return ThinkTask.switchDraft(next)
    ThinkTask.enter(next)
    if(ThinkTask.get().space===next&&next!=='sample'&&(s.stage!==stage||s.complete))go(stage)
   }
  })
  if($('moreSettings'))$('moreSettings').onclick=()=>{tasks.open=false;Cherry.menu()}
  tasks.onkeydown=e=>{
   if(e.key==='Escape'){tasks.open=false;tasks.querySelector('summary').focus()}
  }
  tasks.onfocusout=e=>{if(e.relatedTarget&&!tasks.contains(e.relatedTarget))tasks.open=false}
  $('root').onpointerdown=e=>{if(!tasks.contains(e.target))tasks.open=false}
 }
 function render(){
  $('root').innerHTML=`
   ${bar(1)}
   <div class="studioBody">
    ${mast(1)}
    <section class="studioSheet" aria-labelledby="studioName">
     <div class="studioToolbar">
      <h2 id="studioName">${glyph('pen')}我的初稿</h2>
      <output id="wordCount" for="draft" aria-live="off"></output>
      <button type="button" id="openWords">${glyph('book')}词典</button>
     </div>
     <div class="studioPaper">
      <textarea id="draft" aria-label="英文初稿" lang="en" placeholder="Start writing here…" ${inputSettings}></textarea>
     </div>
     <div class="studioFoot">
      <span id="studioSaved"></span>
      <button type="button" id="snap">保存版本</button>
      <button type="button" id="toRevise">进入修订</button>
     </div>
    </section>
    <div id="storage" role="alert"></div>
   </div>`
  const field=$('draft')
  field.value=s.draft
  connectTask(1,()=>field.focus())
  $('toRevise').onclick=()=>go(2)
  $('snap').onclick=snapshot
  field.oninput=()=>{
   s.draft=field.value
   save();countWords();status()
  }
  wordPopup=window.TTDictionaryPopup.bind({button:$('openWords'),editor:field,savedWords:oldFavorites})
  countWords();status()
 }
 return {render,status,bar,wire,mast,connectTask,glyph}
})()
