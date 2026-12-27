// The book displays the exact text of a submitted version. Voice controls only read this copy.
window.BookView=(()=>{
 'use strict'
 let player=null
 const shapes={
  phones:'M3 15v-3a9 9 0 0 1 18 0v3M3 15a2 2 0 0 1 2-2h2v8H5a2 2 0 0 1-2-2zM21 15a2 2 0 0 0-2-2h-2v8h2a2 2 0 0 0 2-2z',
  down:'M12 3v12m-5-5 5 5 5-5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4',
  prev:'M18 5 8 12l10 7zM5 5v14',next:'m6 5 10 7-10 7zM19 5v14',
  play:'M7 4 20 12 7 20Z',pause:'M6 5h3v14H6zM15 5h3v14h-3z',
  paper:'M6 3h12v18H6zM9 8h6M9 12h6M9 16h3',
  star:'m12 2 3 6.5L22 10l-5 5 .8 7-5.8-3.3L6.2 22 7 15l-5-5 7-1.5z',
  lamp:'M9 18h6m-5 3h4M9 15C9 13 6 12 6 8a6 6 0 1 1 12 0c0 4-3 5-3 7M10 9l2 2 2-2',
  pen:'m4 16-.8 4.8 4.8-.9L20 8a2.8 2.8 0 0 0-4-4L4 16ZM14 6l4 4',
  left:'m15 6-6 6 6 6',right:'m9 6 6 6-6 6',drop:'m6 9 6 6 6-6',
  speaker:'M4 9h4l5-4v14l-5-4H4zM16 9q3 3 0 6M19 6q6 6 0 12'
 }
 const svg=k=>`<svg aria-hidden="true" class="bk-${k}" width="20" height="20" viewBox="0 0 24 24" fill="${['play','pause','prev','next'].includes(k)?'currentColor':'none'}" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${shapes[k]}"/></svg>`
 function dispose(){player?.destroy();player=null}
 window.addEventListener('pagehide',()=>player?.pause())
 function reflect(open){
  const fold=$('bookReflection')
  if(!fold)return
  fold.open=open
  if(open){player?.pause();fold.scrollIntoView({block:'start'})}
 }
 function history(k,r){
  return `<h3>第 ${k+1} 稿 · ${r.total===null?'待补充':r.total+' / 20 分'}</h3>
   <small>${esc(r.summary)}</small>
   ${r.total===null?'':'<p>'+r.rows.map(row=>esc(row.name)+' '+row.points+'/5').join('　')+'</p>'}
   <ol>${r.tips.map(t=>'<li><strong>'+esc(t.title)+'</strong>　'+esc(t.body)+'</li>').join('')}</ol>
   <blockquote class="bookHistoryText">${esc(s.reports[k])}</blockquote>`
 }
 // Split very long sentences at word boundaries for speech engines. Keep punctuation, line breaks and source offsets.
 function breakUp(raw){
  const spans=DraftLanguage.sentences(raw),units=[]
  for(let i=0;i<spans.length;i++){
   const sp=spans[i]
   let j=sp.start
   while(j<sp.end){
    let end=sp.end
    if(end-j>180){
     const head=raw.slice(j,j+178)
     const comma=Math.max(head.lastIndexOf(', '),head.lastIndexOf('; '))
     const n=comma>=65?comma+1:head.lastIndexOf(' ')
     end=j+(n>0?n:178)
     if(/[\uDC00-\uDFFF]/.test(raw[end]))end--
    }
    const part=raw.slice(j,end),text=part.trim()
    if(text)units.push({text,line:i,start:j+part.length-part.trimStart().length,end:j+part.trimEnd().length})
    j=end
   }
  }
  return units
 }
 function paginate(raw,units){
  const pages=[]
  let length=0,from=0
  units.forEach((unit,i)=>{
   const space=raw.slice(i?units[i-1].end:0,unit.start)
   const need=unit.text.length+(space.includes('\n')?20:space.length)
   if(i>from&&length+need>335){pages.push([from,i]);from=i;length=0}
   length+=need;unit.page=pages.length
  })
  pages.push([from,units.length])
  return pages
 }
 function controls(){
  return `<div class="bkControls" role="group" aria-label="朗读控制">
   <div class="bkTransport">
    <button id="bookPrev" aria-label="上一句" title="上一句">${svg('prev')}</button>
    <button id="bookPlay" data-state="idle" aria-label="开始朗读" title="开始朗读">${svg('play')}${svg('pause')}</button>
    <button id="bookNext" aria-label="下一句" title="下一句">${svg('next')}</button>
   </div>
   <div class="bkProgress">
    <input id="bookPosition" type="range" aria-label="朗读进度" min="0" max="1" value="0">
    <span id="bookTime"></span>
   </div>
   <label class="bkSpeed"><select id="bookSpeed" aria-label="朗读速度">
    <option value="0.8">0.8×</option><option value="1" selected>1.0×</option><option value="1.2">1.2×</option>
   </select>${svg('drop')}</label>
   <button id="bookDownload" title="下载音频" aria-label="下载音频">${svg('down')}</button>
  </div>
  <div class="bkCaptions"><span>${svg('speaker')}<span id="bookReadHint">点选句子，从该句开始听</span></span><span id="bookAudioInfo" role="status"></span></div>`
 }
 function narration({units,recorded,title,onIndex}){
  return BookPlayer.bind({units,demo:recorded,title,onIndex})
 }
 function feedback(r){
  const graded=Number.isFinite(r.total)
  const meter=row=>`<div class="bkCriterion"><span>${esc(row.name)}</span><span class="bkTrack"><i style="width:${row.points*20}%"></i></span><small>${row.points}/5</small></div>`
  const tip=(t,i)=>{
   const body=`<b>${i+1}</b><span><strong>${esc(t.title)}</strong><span class="bkAdvice">${esc(t.body)}</span></span>`
   return Number.isInteger(t.index)?`<button class="bkTip" data-line="${t.index}" title="在书中定位原句">${body}</button>`:`<div class="bkTip">${body}</div>`
  }
  return `<aside class="bkReview" aria-label="定稿反馈">
    <div class="bkRating"><h2>${svg('star')}写作得分</h2><div id="bookScore">${graded?r.total+'<small> / 20</small>':'<small>待补充</small>'}</div></div>
    ${graded?'<div class="bkMeters">'+r.rows.map(meter).join('')+'</div>':''}
    <p class="bkNote">${esc(r.summary)}</p>
    <div class="bkSuggestions"><h2>${svg('lamp')}写作建议</h2>
      <div id="bookTips">${r.tips.slice(0,3).map(tip).join('')}</div>
    </div>
   </aside>`
 }
 const decisions=new Map([
  ['expression','我想到了一个特别的表达'],
  ['change','我改变了原来的想法'],
  ['reason','我补充了一个重要的理由'],
  ['decline','我没有接受 Iris 的某个建议'],
  ['discover','我发现了以前没注意到的问题'],
  ['other','其他']
 ])
 // Unconfirmed edits stay outside the saved work, including across a book title change.
 const pendingDecisions=new WeakMap()
 function decisionCard(k,meta){
  const card=$('bookDecision')
  const saved=()=>meta.decision?.confirmed===true&&decisions.has(meta.decision.kind)?meta.decision:null
  function focusCard(){
   const target=card.querySelector('input:checked')||card.querySelector('input,button')
   target.focus({preventScroll:true})
   card.scrollIntoView({block:'nearest'})
  }
  function summary(){
   const item=saved()
   card.oninput=null
   card.innerHTML=`<div class="bkDecisionRow">
    <div class="bkDecisionText" id="decisionSummary">
     <h2 id="decisionTitle">${svg('pen')}我最满意的决定</h2>
     ${item?`<strong>${decisions.get(item.kind)}</strong>${item.reason?`<span dir="auto">${esc(item.reason)}</span>`:''}
     <small>已确认 · 老师可见</small>`:'<small>选填，不影响得分</small>'}
    </div>
    <div class="bkDecisionActions">
     <button type="button" id="decisionEdit" aria-describedby="decisionSummary">${item?'修改决定':'记录决定'}</button>
     ${item?'<button type="button" id="decisionClear">清除记录</button>':''}
    </div>
   </div>`
   $('decisionEdit').onclick=()=>{edit();focusCard()}
   if(item)$('decisionClear').onclick=()=>commit(null)
  }
  function commit(item){
   s.snapshots[k]=meta
   if(item){
    meta.decision=item
    delete meta.decisionDismissed
   }else{
    delete meta.decision
    meta.decisionDismissed=true
   }
   pendingDecisions.delete(meta)
   save()
   summary()
   focusCard()
  }
  function edit(){
   const item=saved(),draft=pendingDecisions.get(meta)||item
   card.innerHTML=`<div class="bkDecisionRow">
    <h2 id="decisionTitle">${svg('pen')}这篇文章里，哪个决定让你最满意？</h2>
    <small id="decisionHelp">选填，不影响得分。老师只会看到你确认的选择和理由。</small>
   </div>
   <div class="bkDecisionOptions" role="radiogroup" aria-labelledby="decisionTitle" aria-describedby="decisionHelp">
    ${[...decisions].map(([kind,label])=>`<label><input type="radio" name="bookDecision" value="${kind}" autocomplete="off"${draft?.kind===kind?' checked':''}>${label}</label>`).join('')}
   </div>
   <div class="bkDecisionRow">
    <input type="text" id="decisionReason" aria-label="决定的理由（选填）" placeholder="用一句话说说理由（选填）" maxlength="160" autocomplete="off">
    <div class="bkDecisionActions">
     <button type="button" id="decisionSkip">${item?'取消修改':'跳过'}</button>
     <button type="button" id="decisionConfirm" class="bkMain" disabled>${item?'确认修改':'确认选择'}</button>
    </div>
   </div>`
   const reason=$('decisionReason'),confirm=$('decisionConfirm')
   const selected=()=>card.querySelector('input:checked')?.value
   reason.value=draft?.reason||''
   confirm.disabled=!selected()
   card.oninput=()=>{
    confirm.disabled=!selected()
    pendingDecisions.set(meta,{kind:selected(),reason:reason.value})
   }
   $('decisionSkip').onclick=()=>{
    if(!item)return commit(null)
    pendingDecisions.delete(meta)
    summary()
    focusCard()
   }
   confirm.onclick=()=>{
    const kind=selected()
    if(decisions.has(kind))commit({confirmed:true,kind,label:decisions.get(kind),reason:reason.value.trim()})
   }
  }
  if(s.complete||saved()||meta.decisionDismissed)summary()
  else edit()
  $('decisionJump').onclick=focusCard
 }
 function reader(raw,r,title,recorded){
  return `<div class="bkLayout">
   <div class="bkShelf">
    <article class="bkVolume studioSheet" aria-label="有声书正文">
     <div class="bkTitleBar">
      <button id="seeCover" aria-label="查看封面" title="查看封面"><img src="book/${recorded?'cake-story':'books-meadow'}.svg" alt=""></button>
      <h2 class="bkTitle" id="bookTitle" lang="en" dir="auto">${esc(title)}</h2>
      <button id="changeTitle" title="修改书名" aria-label="修改书名">${svg('pen')}</button>
     </div>
     <div class="bkPage">
      <div id="bookPage" lang="en" tabindex="0"></div>
      <div class="bkPaging">
       <button id="pageBack" aria-label="上一页">${svg('left')}</button>
       <span id="pageLabel" aria-live="polite"></span>
       <button id="pageForward" aria-label="下一页">${svg('right')}</button>
      </div>
     </div>
    </article>
    ${controls()}
   </div>
   ${feedback(r)}
  </div>`
 }
 function connect(raw,title,recorded,k){
  let active=-1,at=-1
  const units=breakUp(raw),pages=paginate(raw,units),sheet=$('bookPage')
  function showPage(n){
   at=n
   const [first,end]=pages[n]
   const a=first===0?0:units[first].start
   const b=end===units.length?raw.length:units[end].start
   let html='',cursor=a
   for(let i=first;i<end;i++){
    const x=units[i]
    const gap=raw.slice(cursor,x.start)
    html+=esc(gap)+`<span class="bkSentence" role="button" tabindex="0" data-unit="${i}" data-source="${x.line}">${esc(x.text)}</span>`
    cursor=x.end
   }
   sheet.innerHTML=html+esc(raw.slice(cursor,b))
   sheet.scrollTop=0
   $('pageLabel').textContent=pages.length===1?'—  1  —':(at+1)+' / '+pages.length+' 页'
   $('pageBack').disabled=at===0;$('pageForward').disabled=at===pages.length-1
   $('pageBack').hidden=$('pageForward').hidden=pages.length===1
   sheet.setAttribute('aria-label','正文第 '+(at+1)+' 页')
   if(active>=first&&active<end)sheet.querySelector('[data-unit="'+active+'"]')?.classList.add('speaking')
  }
  function point(i){
   if(!units[i])return
   active=i
   if(at!==units[i].page)showPage(units[i].page)
   sheet.querySelectorAll('.speaking').forEach(x=>x.classList.remove('speaking'))
   const node=sheet.querySelector('[data-unit="'+i+'"]')
   node.classList.add('speaking')
   const bounds=sheet.getBoundingClientRect(),area=node.getBoundingClientRect()
   if(area.top<bounds.top||area.bottom>bounds.bottom)sheet.scrollTop+=area.top-bounds.top-12
  }
  function turn(n){
   if(!pages[n])return
   player.pause()
   showPage(n);player.jump(pages[n][0],false);point(pages[n][0])
  }
  $('pageBack').onclick=()=>turn(at-1)
  $('pageForward').onclick=()=>turn(at+1)
  showPage(0)
  const openSentence=e=>{
   const hit=e.target.closest('[data-unit]')
   if(!hit)return
   if(e.type==='keydown'){
    if(e.key!=='Enter'&&e.key!==' ')return
    e.preventDefault()
   }else if(window.getSelection()?.toString())return
   const id=Number(hit.dataset.unit);point(id);player.jump(id,true)
  }
  sheet.onclick=sheet.onkeydown=openSentence
  $('bookTips').onclick=e=>{
   const btn=e.target.closest('[data-line]')
   if(!btn)return
   const id=units.findIndex(u=>u.line===Number(btn.dataset.line))
   if(id<0)return
   player.pause();player.jump(id,false);point(id)
   sheet.querySelector('[data-unit="'+id+'"]')?.focus({preventScroll:true})
   sheet.scrollIntoView({block:'nearest'})
  }
  $('seeCover').onclick=()=>{
   player.pause()
   box('有声书封面',`<div class="bkCover"><h3 dir="auto">${esc(title)}</h3>
    <img id="bookCoverImage" alt="作品封面插图"></div>`)
   $('bookCoverImage').src=$('seeCover').querySelector('img').src
  }
  $('changeTitle').onclick=()=>{
   player.pause()
   box('修改书名','<form id="renameBook"><input id="newBookName" aria-label="书名" maxlength="92" required><div class="btns"><button type="button" onclick="modal.close()">取消</button><button class="primary">保存书名</button></div></form>')
   const name=$('newBookName');name.value=title;name.select()
   $('renameBook').onsubmit=e=>{
    e.preventDefault()
    if(!name.value.trim())return name.focus()
    s.snapshots[k]??=snapshotInfo()
    s.snapshots[k].bookTitle=name.value.trim();modal.close();save();view(false)
   }
  }
  player=narration({units,recorded,title,onIndex:point})
 }
 function prepare(task){
  return `<section class="bkReady">
   ${task.free?'<input id="finalTitle" placeholder="书名（选填）" maxlength="92" aria-label="书名">':'<h2 lang="en">'+esc(task.title)+'</h2>'}
   <textarea id="draft" lang="en" aria-label="英文定稿" spellcheck="false" placeholder="在这里粘贴你的英文定稿…"></textarea>
   <div><span id="wordCount"></span><button onclick="go(2)">回到修订</button><button id="gradeAction" class="bkMain">生成有声书并评分</button></div>
   <small>练习仅保存在当前浏览器中。请使用虚构素材。</small>
  </section>`
 }
 function render(){
  const task=ThinkTask.get(),sample=task.space==='sample',k=s.reports.length-1
  const raw=s.draft,graded=k>=0&&raw===s.reports[k]&&/[a-z]/i.test(raw)
  const meta=graded&&s.snapshots[k]||snapshotInfo(),r=graded?resultAt(k):{}
  const words=(raw.match(/[a-z]+(?:['-][a-z]+)*/gi)||[]).length
  const title=String(meta.bookTitle||task.title||'My Story').trim()||'My Story'
  const recorded=sample&&ThinkTask.recorded(raw)
  $('root').innerHTML=DraftStudio.bar(3)+`
    <div id="work" class="studioBody bookWork">
     <div class="bkHeading">
      <h1>${svg('phones')}我的有声书</h1>
      ${graded?'<span class="bkStats">'+(sample?'试用示例':'第 '+(k+1)+' 稿')+' · '+words+' 词</span>':''}
      <div class="bkActions">
       ${graded?'<button type="button" id="decisionJump" aria-controls="bookDecision">我的决定'+svg('drop')+'</button>':''}
       ${sample?'<button id="ownBook" class="bkMain">换成我的作文</button>':''}
      </div>
     </div>
     ${graded?reader(raw,r,title,recorded):prepare(task)}
     ${graded?'<section id="bookDecision" aria-labelledby="decisionTitle"></section>':''}
     <div class="bkBottom">
      <span id="pathhint"></span>
      ${graded?'<button class="bkEdit" onclick="go(2)">'+svg('pen')+'回到修订</button>':''}
      <button id="bkHistory">${svg('paper')}版本记录</button>
      <button class="toReflect" onclick="choosePanel(1)">学习反思</button>
      <button class="primary bkEnd" onclick="${s.complete?'Islands.home()':'finishPractice()'}">${s.complete?'返回小镇':'结束练习'}</button>
     </div>
     <details id="bookReflection"><summary>学习反思</summary><section id="reflection"></section>
      <button onclick="transfer()">独立挑战</button>
     </details>
     <div id="storage" role="alert"></div>
    </div>`
  DraftStudio.wire(3,()=>($('bookPlay')||$('draft')).focus())
  $('bkHistory').onclick=()=>{player?.pause();historyBox()}
  if(sample)$('ownBook').onclick=ThinkTask.useOwn
  if(graded){
   connect(raw,title,recorded,k)
   decisionCard(k,meta)
  }
  else{
   const field=$('draft')
   field.value=raw
   const edit=()=>{countWords();$('gradeAction').disabled=!/[a-z]/i.test(s.draft)}
   field.oninput=()=>{s.draft=field.value;save();edit()}
   if($('finalTitle')){
    $('finalTitle').value=task.title
    $('finalTitle').oninput=e=>{s.customTitle=e.target.value;save()}
   }
   $('gradeAction').onclick=()=>submitDraft()
   edit()
  }
  $('bookReflection').ontoggle=()=>{if($('bookReflection')?.open)player?.pause()}
  renderReflection($('reflection'),{key:graded?'draft'+k:'open',draft:raw,plan:meta.plan||{},log:s.log.slice(0,meta.turns),versions:s.versions.slice(0,meta.versions),report:r,words:meta.words||[],why:meta.why})
 }
 return {render,history,dispose,reflect,breakUp,paginate}
})()
