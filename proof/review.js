// Revision state belongs to the current exercise. Only the clean text goes into the shared grade/finish flow.
window.Proof=(()=>{
 'use strict'
 const MAX=12000
 let activeScan=null
 const engine=p=>p.cloud?'其他来源'+(p.mixed?' + 本地规则':''):p.mixed?'浏览器内置 AI + 本地规则':p.ai?'浏览器内置 AI':'本地规则'
 const origin=(e,p)=>['qwen','local','device','unknown'].includes(e.origin)?e.origin:p.mixed||p.cloud?'unknown':p.ai?'device':'local'
 function appliedSources(p,edits){
  if(!p.cloud)return {ai:!!p.ai,mixed:!!p.mixed}
  const ai=edits.some(e=>e.origin==='qwen')
  return {ai,mixed:ai&&edits.some(e=>e.origin==='local'),cloud:ai?p.cloud:''}
 }
 function materialize(p){
  let cursor=0,out=''
  for(const e of p.edits){
   out+=p.source.slice(cursor,e.start)+(e.on?e.replacement:p.source.slice(e.start,e.end))
   cursor=e.end
  }
  return out+p.source.slice(cursor)
 }
 function valid(p,draft){
  if(!p||typeof p.source!=='string'||!Array.isArray(p.edits)||p.edits.length>256)return false
  let end=0
  return p.edits.every(e=>{
   if(!e||!Number.isInteger(e.start)||!Number.isInteger(e.end)||e.start<end||e.end<e.start||
     e.end>p.source.length||typeof e.on!=='boolean'||(e.note&&e.on)||!['kind','reason','replacement'].every(k=>typeof e[k]==='string'))return false
   end=e.end
   return true
  })&&materialize(p)===draft
 }
 // Only explicitly recorded actions count. The current pass keeps the latest
 // choice per marked span between saved versions, never a stream of keystrokes.
 function choice(p,e,type,count=1,source=origin(e,p)){
  p.pending=(Array.isArray(p.pending)?p.pending:[]).filter(a=>a.type==='undoAll'||a.start!==e.start)
  if(type)p.pending.push({type,origin:source,start:e.start,end:e.end,kind:e.kind,replacement:e.replacement,original:p.source.slice(e.start,e.end),count})
 }
 function checkpoint(p){
  const v=s.versions.length
  if(!Array.isArray(p?.pending)||!p.pending.length||!v||s.versions[v-1]!==s.draft||!valid(p,s.draft))return
  s.proofChoices??={}
  const rows=s.proofChoices[v]??=[]
  for(const a of p.pending){
   rows.push({...a,sourceVersion:p.sourceVersion})
   if(a.type==='keep'){
    const e=p.edits.find(e=>e.start===a.start&&e.kept)
    if(e)e.keptAt=v
   }
  }
  p.pending=[]
 }
 function trace(state){
  const rows=[],versions=Array.isArray(state?.versions)?state.versions:[]
  const short=t=>Array.from(t).slice(0,62).join('')
  function action(a,source,version){
   if(!a||typeof source!=='string'||!Number.isInteger(a.start)||!Number.isInteger(a.end)||
    a.start<0||a.end<a.start||a.end>source.length||typeof a.replacement!=='string'||
    typeof a.kind!=='string'||!['auto','adopt','keep','restore','undoAll'].includes(a.type))return
   const {type,kind}=a,count=type==='undoAll'?a.count:1
   if(!Number.isInteger(count)||count<1||count>256)return
   const original=source.slice(a.start,a.end)
   if(a.original!==undefined&&a.original!==original)return
   const raw=short(original),fixed=short(a.replacement)
   const back=type==='restore'||type==='undoAll'
   const sourceId=type==='undoAll'&&a.origin==='mixed'?'mixed':origin(a,{})
   rows.push({type,before:back?fixed:raw,after:back||type==='keep'?raw:fixed,kind,count,version,origin:sourceId})
  }
  function manual(from,to,version){
   const before=Number.isInteger(from)&&from>0&&from<(version||versions.length+1)?versions[from-1]:from
   if(typeof before!=='string'||typeof to!=='string'||before===to)return
   const a=Array.from(before),b=Array.from(to)
   let i=0
   while(i<a.length&&a[i]===b[i])i++
   const start=Math.max(0,i-20),excerpt=t=>t.slice(start,start+62).join('')
   rows.push({type:'manual',before:excerpt(a),after:excerpt(b),kind:'手动编辑',count:1,version,origin:'manual'})
  }
  const adopted=new Set()
  function legacyAdoptions(p,source,version){
   for(const e of p.edits){
    if(!e.on||e.selected!==true)continue
    const id=p.sourceVersion+'-'+e.start
    if(!adopted.has(id))action({...e,type:'adopt',origin:origin(e,p)},source,version)
    adopted.add(id)
   }
  }
  versions.forEach((draft,index)=>{
   const v=index+1,c=state.proofCredits?.[v],saved=state.proofChoices?.[v]
   if(typeof draft!=='string')return
   manual(state.manualEdits?.[v],draft,v)
   if(c&&!attribution(state,draft,v).known)return
   if(c){
    if(!state.proofChoices)legacyAdoptions(c,versions[c.sourceVersion-1],v)
    // The first automatic pass is already backed by a validated, saved credit.
    if(c.auto&&!c.reapplied)
     for(const e of c.edits)if(e.on)action({...e,type:'auto',origin:origin(e,c)},versions[c.sourceVersion-1],v)
   }
   if(Array.isArray(saved))for(const a of saved){
    if(!Number.isInteger(a?.sourceVersion)||a.sourceVersion<1||a.sourceVersion>v||
      typeof a.original!=='string'||a.sourceVersion!==v&&c?.sourceVersion!==a.sourceVersion)continue
    if((a.type==='adopt'||a.type==='auto')&&!c?.edits.some(e=>e.on&&e.start===a.start&&
      e.end===a.end&&e.replacement===a.replacement))continue
    action(a,versions[a.sourceVersion-1],v)
   }
  })
  const old=state?.savedRevision
  const current=old&&old.initial===state.draft?old:state
  const p=current?.proof
  if(valid(p,current?.draft)){
   if(!state.proofChoices&&!p.pending)legacyAdoptions(p,p.source,0)
   if(Array.isArray(p.pending))for(const a of p.pending){
    if(!a||!p.edits.some(e=>e.start===a.start&&e.end===a.end&&e.replacement===a.replacement))continue
    action(a,p.source,0)
   }
  }
  if(state?.stage===2)manual(state.manualFrom,state.draft,0)
  return rows
 }
 function recordVersion(){
  if(s.stage===2&&s.manualFrom!==undefined){
   s.manualEdits??={}
   s.manualEdits[s.versions.length]=s.manualFrom
   delete s.manualFrom
  }
  const p=s.proof
  if(!valid(p,s.draft))return
  const reapplied=!!p.auto&&Array.isArray(p.pending)&&p.pending.some(a=>a.type==='auto')
  checkpoint(p)
  const edits=p.edits.filter(e=>e.on).map(e=>({...e}))
  s.proofCredits??={}
  s.proofCredits[s.versions.length]={auto:!!p.auto&&!!edits.length,...appliedSources(p,edits),
   count:edits.length,sourceVersion:p.sourceVersion,edits,...(reapplied?{reapplied:true}:{})}
 }
 // Never infer authorship from similar text. Historical offsets refer to
 // the saved input of this pass, even after partial undo and later edits.
 function attribution(state,draft=state.draft,versionNo){
  const none={known:false,source:null,changes:[],count:0,auto:false,ai:false,mixed:false}
  let p=state.proof
  if(versionNo!==undefined){
   const c=state.proofCredits?.[versionNo]
   if(!Number.isInteger(versionNo)||versionNo<1||state.versions?.[versionNo-1]!==draft||
      !Number.isInteger(c?.sourceVersion)||c.sourceVersion<1||c.sourceVersion>=versionNo)return none
   p={...c,source:state.versions[c.sourceVersion-1]}
  }else if(!valid(p,draft)&&state.savedRevision?.draft===draft){
   p=state.savedRevision.proof
  }
  if(!valid(p,draft))return none
  const changes=p.edits.filter(e=>e.on).map(e=>({
   start:e.start,end:e.end,before:p.source.slice(e.start,e.end),after:e.replacement,
   kind:e.kind,reason:e.reason,origin:origin(e,p),
   selected:!!e.selected
  }))
  return {known:true,source:p.source,changes,count:changes.length,auto:!!p.auto&&!!changes.length,...appliedSources(p,changes)}
 }
 function credit(state,i){
  const c=state.proofCredits?.[i]
  if(!c||!Number.isInteger(c.count)||!c.count)return ''
  const active=attribution(state,state.versions?.[i-1],i)
  if(!active.known||active.count!==c.count)return ''
  const selected=active.changes.filter(e=>e.selected).length,rest=c.count-selected
  const auto=c.auto||Array.isArray(state.proofChoices?.[i])
  return ' · '+engine(c)+' · '+[rest?(auto?'自动修订':'校对修改')+rest+' 处':'',selected?'点选采用'+selected+' 处':''].filter(Boolean).join('，')
 }
 function transition(to){
  cancel()
  if(s.stage===2){
   checkpoint(s.proof)
   delete s.manualFrom
  }
  // Keep both texts even when switching to the town or completing a draft.
  if(to===1&&s.editingRevision&&s.initialText&&s.stage!==1&&(s.draft!==s.initialText||valid(s.proof,s.draft))){
   s.savedRevision={draft:s.draft,initial:s.initialText,proof:s.proof,reason:s.editReason}
   s.draft=s.initialText;s.proof=null;s.editReason=''
  }
  if(to===1)s.editingRevision=false
  if(to!==2)return
  s.editingRevision=true
  if(valid(s.proof,s.draft)&&s.stage!==1)return
  const old=s.savedRevision
  if(old&&old.initial===s.draft){
   s.base=s.initialText=old.initial;s.draft=old.draft;s.editReason=old.reason||''
   s.proof=valid(old.proof,s.draft)?old.proof:null
   delete s.savedRevision
   return
  }
  delete s.savedRevision
  if(s.stage===3&&s.base&&s.initialText&&s.draft.trim())return
  RevisionUI.newRound()
  s.base=s.draft;s.initialText=s.draft;s.proof=null;s.editReason=''
 }
 function cancel(){activeScan?.abort();activeScan=null}
 const visibleWord=(word,empty)=>word===''?empty:word.trim()===''?'空格':word
 const inline=word=>esc(word).replaceAll(' ','&nbsp;')
 function render(){
  const task=ThinkTask.get(),sample=task.space==='sample'
  s.editingRevision=true
  if(!valid(s.proof,s.draft))s.proof=null
  if(!s.initialText&&s.draft.trim())s.initialText=s.base||s.draft
  const preview=sample&&!s.proof&&ThinkTask.isExample(s.draft)?LocalProof.review(s.draft):[]
  let mode=s.proof?.edits.length?'marks':preview.length?'preview':'edit'
  let chosen=0,busy=false
  $('root').innerHTML=DraftStudio.bar(2)+`
   <div class="studioBody">
    ${DraftStudio.mast(2)}
    <div id="callBanner" role="status" aria-atomic="true" hidden></div>
    <div id="work" class="proofWorkspace"></div>
    <div id="storage" role="alert"></div>
   </div>`
  DraftStudio.connectTask(2,()=>($('draft').hidden?$('markPaper'):$('draft')).focus())
  $('work').innerHTML=`
   <section class="studioSheet proofPage" aria-label="文章修订">
    <div class="proofHeadline">
     <h2>${DraftStudio.glyph('pen')}我的修订稿</h2>
     <button class="primary" id="proofRun">${icon('spark')}一键修订</button>
    </div>
    <div class="proofControls" id="proofControls" role="group" aria-label="查看文章"></div>
    <div class="proofPaper">
     <textarea id="draft" autocorrect="off" autocapitalize="off" aria-label="编辑英文作文" lang="en" spellcheck="false" placeholder="在这里写下或粘贴英文初稿，然后点「一键修订」。"></textarea>
     <div id="markPaper" role="region" tabindex="0" lang="en" aria-label="批注正文" hidden></div>
    </div>
    <div class="proofMeta">
     <span id="wordCount"></span>
     <button id="proofHistory" onclick="historyBox()">版本记录</button>
     <button id="snap" onclick="snapshot()">保存版本</button>
     <button id="openWords" class="wordLink">${icon('book')}词典</button>
     <button id="proofCopy" class="outline">复制净稿</button>
    </div>
    <details id="whyProof"><summary>修改理由 <small>（选填）</small></summary>
     <textarea rows="2" id="reason" aria-label="修改理由" placeholder="我留下了哪一处改动？为什么？"></textarea>
    </details>
   </section>
   <aside class="studioSheet proofLedger" aria-label="修改清单">
     <div class="ledgerHead"><h2>${DraftStudio.glyph('topic')}修改清单</h2><strong id="proofCount"></strong></div>
     <div id="proofStatus" role="status" aria-live="polite"></div>
     <div id="proofList"></div>
     <div id="proofSource"></div>
   </aside>
    <div class="stageBottom proofFoot">
     <span id="pathhint"></span>
     ${sample?'<button class="outline" id="proofOwn">换自己的文章</button>':'<button class="outline" onclick="go(1)">回到初稿</button>'}
     <button id="proofFinish" class="primary">完成写作</button>
    </div>`
  const field=$('draft'),paper=$('markPaper'),list=$('proofList'),controls=$('proofControls'),run=$('proofRun')
  const issueSet=()=>s.proof?.edits||(mode==='preview'?preview:[])
  const source=()=>s.proof?.source??s.draft
  const action=(what,text,cls='')=>`<button data-action="${what}" class="${cls}">${text}</button>`
  const tab=(key,text)=>`<button data-mode="${key}" aria-pressed="${mode===key}">${text}</button>`
  function buttons(){
   const p=s.proof,tracked=!!p?.edits.length
   let tools=''
   if(tracked){
    tools=tab('original','原稿')+tab('marks','修订痕迹')+tab('clean','净稿')+tab('edit','编辑')
    const any=p.edits.some(e=>e.on)
    run.innerHTML=any?'撤销全部':p.edits.some(e=>!e.optional)?icon('spark')+'重新应用':'编辑正文'
    run.className=any?'outline':'primary'
   }else{
    run.innerHTML=busy?'校对中…':icon('spark')+'一键修订'
    run.className='primary'
    tools=mode==='preview'?'<span class="proofHint">下划线标出待检查的地方</span>'+action('edit','编辑原文'):'<span class="proofHint">可检查部分常见拼写、语法和标点问题。</span>'
   }
   controls.innerHTML=tools
   $('openWords').hidden=mode!=='edit'
   $('proofFinish').className=tracked&&p.edits.some(e=>e.on)?'primary':'outline'
   limits()
  }
  function limits(){
   const has=/[a-z]/i.test(s.draft)
   run.setAttribute('aria-busy',String(busy))
   run.disabled=busy||!has
   $('proofFinish').disabled=busy||!has
   $('proofCopy').disabled=!s.draft.trim()
  }
  function highlight(){
   list.querySelectorAll('[data-item]').forEach(el=>el.classList.toggle('isPicked',+el.dataset.item===chosen))
   paper.querySelectorAll('[data-fix]').forEach(el=>el.classList.toggle('isPicked',+el.dataset.fix===chosen))
  }
  function text(){
   const input=mode==='edit'
   field.hidden=!input;paper.hidden=input
   if(field.value!==s.draft)field.value=s.draft
   if(input)return
   if(mode==='original'||mode==='clean'){
    paper.textContent=mode==='original'?source():s.draft
    paper.setAttribute('aria-label',mode==='original'?'本轮原稿':'修订净稿')
    return
   }
   paper.setAttribute('aria-label',mode==='preview'?'原稿问题定位':'修订痕迹')
   const raw=source()
   let from=0,html=''
   issueSet().forEach((e,i)=>{
    const before=raw.slice(e.start,e.end),start=esc(raw.slice(from,e.start))
    const show=mode==='preview'||!e.on
    const change=show?'<span>'+inline(before||'＋')+'</span>':(before?'<del>'+inline(before)+'</del>':'')+(e.replacement?'<ins>'+inline(e.replacement)+'</ins>':'')
    html+=start+`<button class="proofMark ${show?(e.optional?'advice':'pending'):'replaced'}" data-fix="${i}" aria-describedby="reason-${i}">${change}<sup>${i+1}</sup></button>`
    from=e.end
   })
   paper.innerHTML=html+esc(raw.slice(from))
  }
  function ledger(){
   const p=s.proof,edits=issueSet(),n=edits.length,count=edits.filter(e=>e.on).length
   const optional=edits.filter(e=>e.optional&&!e.on&&!e.kept&&!e.restored).length
   $('proofCount').textContent=n?(p?'已改 '+count+(optional?' 处 · 可选 '+optional+' 处':' / '+n):n+' 处待修订'):''
   const kept=edits.some(e=>e.kept)
   const status=busy?'正在本机检查英文…':p?(optional?
    (count?'绿色为改后文字。':'本轮保留原文。')+'虚线处由你决定，未自动修改。':
    n?(count?'绿色为改后文字，划线处为原文。':kept?'已保留原文，仍可逐处调整。':'已恢复原文，可以逐处重新采用。'):
    (p.cloud?'其他来源和本地规则':'本地规则')+'暂未发现可自动修改的地方，仍可能有遗漏。'):
    n?'点「一键修订」应用建议，原稿会单独保留。':'校对后，点文中的标记就能查看修改理由。'
   $('proofStatus').textContent=status
   const src=source()
   const scroll=list.scrollTop
   list.innerHTML=edits.map((e,i)=>{
    const before=visibleWord(src.slice(e.start,e.end),'插入'),after=visibleWord(e.replacement,'删除')
    const optional=e.optional&&!e.on
    const pair=e.note?esc(before):`<span class="${optional?'':'oldWord'}">${esc(before)}</span><span class="separator">${optional?'可改为':'改为'}</span><span class="${optional?'':'newWord'}">${esc(after)}</span>`
    const label=e.note?'自己改':e.on?'还原':'采用'
    const badge=e.kept?'已保留原文':e.restored?'已还原':e.selected?'已采用':optional?'可选':''
    const keep=e.kept?'撤销保留':'保留原文'
    return `<article class="proofItem" data-item="${i}">
     <div class="proofLine">
      <button class="proofJump" data-jump="${i}"><span class="fixNo">${i+1}</span><b>${esc(e.kind)}</b>${badge?'<small>'+badge+'</small>':''}
      <span class="pair">${pair}</span></button>
      ${p?`<div class="proofActions"><button class="keepChoice" data-toggle="${i}" aria-label="第 ${i+1} 处，${label}">${label}</button>
       ${optional&&!e.restored?`<button class="keepOriginal" data-keep="${i}" aria-label="第 ${i+1} 处，${keep}">${keep}</button>`:''}</div>`:''}
     </div>
     <p id="reason-${i}">${p?.cloud?'<small class="proofOrigin">'+(e.origin==='qwen'?'其他来源':'本地规则')+'</small>':''}${esc(e.reason)}</p>
    </article>`
   }).join('')||`<div class="emptyList">${DraftStudio.glyph('pen')}<strong>${busy?'正在校对':p?'再读一遍自己的文章':'等待校对'}</strong>${p?'看看时态是否符合情境，选词是否表达了你的本意。':''}</div>`
   list.scrollTop=scroll
   $('proofSource').textContent=p?.cloud?p.cloud+' 与本地规则已检查。已保留原稿，请核对语义。':
    p?.edits.length?engine(p)+' · 已保留本轮原稿。规则只覆盖部分常见问题。':
    n?'示例由本地规则预检。':'只在本机校对。请自己核对语义和上下文。'
   highlight()
  }
  function repaint(){
   buttons();text();ledger();countWords()
  }
  function chooseMode(next){
   mode=next;repaint()
   if(next==='edit'){field.focus();return}
   paper.scrollTop=0
  }
  // The source string never changes during review, so toggling an earlier edit cannot shift later offsets.
  function keepOriginal(which){
   const p=s.proof,e=p?.edits[which]
   if(!valid(p,s.draft)||!e?.optional||e.on||e.restored)return
   if(e.kept&&e.keptAt){
    const rows=s.proofChoices?.[e.keptAt]
    if(Array.isArray(rows))s.proofChoices[e.keptAt]=rows.filter(a=>a.type!=='keep'||a.sourceVersion!==p.sourceVersion||a.start!==e.start)
    delete e.keptAt
   }
   e.kept=!e.kept
   choice(p,e,e.kept?'keep':null)
   chosen=which
   save();ledger()
   list.querySelector('[data-keep="'+which+'"]')?.focus({preventScroll:true})
  }
  function update(which){
   const p=s.proof
   if(!valid(p,s.draft))return
   if(which===null){
    const value=!p.edits.some(e=>e.on)
    if(value&&!p.edits.some(e=>!e.optional))return chooseMode('edit')
    const applied=p.edits.filter(e=>e.on)
    if(!value){
     p.pending=(p.pending||[]).filter(a=>a.type==='keep'||a.type==='restore')
     const origins=new Set(applied.map(e=>origin(e,p)))
     choice(p,applied[0],'undoAll',applied.length,origins.size>1?'mixed':origin(applied[0],p))
    }
    p.edits.forEach(e=>{
     e.on=value&&!e.optional;e.selected=false
     if(e.on){e.restored=false;choice(p,e,'auto')}
    })
    p.auto=value
   }else{
    const e=p.edits[which]
    if(e.note){
     // Locate this original span after preceding edits have changed length.
     let at=e.start
     for(const prev of p.edits.slice(0,which))if(prev.on)at+=prev.replacement.length-(prev.end-prev.start)
     chooseMode('edit')
     field.setSelectionRange(at,at+e.end-e.start)
     return
    }
    e.on=!e.on;e.selected=e.on;e.restored=!e.on;e.kept=false
    choice(p,e,e.on?'adopt':'restore')
    p.auto=false;chosen=which
   }
   s.draft=materialize(p);mode='marks'
   save();repaint()
   if(which!==null){
    list.querySelector('[data-toggle="'+which+'"]')?.focus({preventScroll:true})
    align(which,false)
   }else notify(p.auto?'已重新应用自动修改':'已恢复本轮原稿')
  }
  async function scan(){
   if(busy||pendingGrade)return
   if(s.proof?.edits.length){update(null);return}
   if(!/[a-z]/i.test(s.draft)){field.focus();return notify('请先写下或粘贴一段英文。')}
   if(s.draft.length>MAX)return notify('一次最多检查 12,000 个字符，请分段校对。原文已保留。')
   const owner=s,raw=s.draft,job=activeScan=new AbortController()
   const current=()=>activeScan===job&&owner===s&&s.stage===2&&s.draft===raw&&run.isConnected
   busy=true;buttons();ledger()
   try{
    await new Promise(resolve=>setTimeout(resolve,0))
    if(!current())return
    const local=LocalProof.review(raw).map(e=>({...e,origin:'local'}))
    if(local.length>256)return notify('改动较多，请分成更短的段落校对。原稿已保留。')
    const changes=local
    const count=changes.filter(e=>!e.optional).length
    const p={source:raw,ai:false,mixed:false,auto:count>0,edits:changes.map(e=>({...e,on:!e.optional}))}
    const clean=materialize(p)
    if(!valid(p,clean)||!/[a-z]/i.test(clean))return notify('这次未能可靠定位改动，原稿已保留。')
    if(!s.initialText)s.initialText=raw
    if(!s.base)s.base=raw
    version();rememberReason();delete s.manualFrom
    p.sourceVersion=s.versions.length;s.proof=p;s.draft=clean
    if(count)version()
    save()
    mode=changes.length?'marks':'edit';chosen=0
    list.scrollTop=paper.scrollTop=0
    notify(count?'已自动修订 '+count+' 处，原稿已保留。':changes.length?'有 '+changes.length+' 处可选提示，原文未改。':'本地规则暂未发现可自动修改的地方。')
   }catch{if(!job.signal.aborted)notify('未能完成检查。请稍后重试。')}
   finally{
    if(activeScan===job&&run.isConnected){activeScan=null;busy=false;repaint()}
   }
  }
  function align(i,reveal=true){
   const el=paper.querySelector('[data-fix="'+i+'"]')
   if(!el)return
   if(reveal)el.scrollIntoView({block:'nearest'})
   else{
    const box=el.getBoundingClientRect(),page=paper.getBoundingClientRect()
    if(box.bottom>page.bottom||box.top<page.top)paper.scrollTop+=box.top-page.top-page.height/2
   }
  }
  controls.onclick=e=>{
   const b=e.target.closest('button')
   if(b)chooseMode(b.dataset.mode||b.dataset.action)
  }
  paper.onclick=e=>{
   const button=e.target.closest('[data-fix]')
   if(!button)return
   chosen=+button.dataset.fix;highlight()
   const card=list.querySelector('[data-item="'+chosen+'"]')
   card?.scrollIntoView({block:'nearest'})
   card?.querySelector('.proofJump')?.focus({preventScroll:true})
  }
  list.onclick=e=>{
   const card=e.target.closest('[data-item]')
   if(!card)return
   const index=+card.dataset.item
   if(e.target.closest('[data-keep]'))return keepOriginal(index)
   if(e.target.closest('[data-toggle]'))return update(index)
   chosen=index
   if(s.proof&&mode!=='marks')chooseMode('marks')
   highlight();align(index)
   paper.querySelector('[data-fix="'+chosen+'"]')?.focus({preventScroll:true})
  }
  field.oninput=()=>{
   if(busy){cancel();busy=false}
   if(s.proof&&s.draft!==field.value){
    version();rememberReason();checkpoint(s.proof);s.proof=null
   }
   if(s.draft!==field.value&&s.manualFrom===undefined)
    s.manualFrom=s.versions.at(-1)===s.draft?s.versions.length:s.draft
   s.draft=field.value
   if(s.draft===(Number.isInteger(s.manualFrom)?s.versions[s.manualFrom-1]:s.manualFrom))delete s.manualFrom
   save()
   buttons();countWords();ledger()
  }
  $('reason').value=s.editReason||''
  $('reason').oninput=e=>{s.editReason=e.target.value;save()}
  $('whyProof').open=!!s.editReason
  run.onclick=scan
  $('proofCopy').onclick=async()=>{
   const draft=s.draft
   try{await navigator.clipboard.writeText(draft);notify('已复制净稿')}
   catch{
    box('复制净稿','<textarea id="copyPaper" lang="en" rows="9" readonly></textarea><p>正文已选中，请复制。</p>')
    $('copyPaper').value=draft;$('copyPaper').select()
   }
  }
  $('proofFinish').onclick=()=>{if(!busy)submitDraft()}
  if(sample)$('proofOwn').onclick=()=>{
   ThinkTask.enter('free');if(ThinkTask.get().space!=='free')return
   go(2)
   if(!$('draft').hidden)$('draft').focus()
  }
  wordPopup=window.TTDictionaryPopup.bind({button:$('openWords'),editor:field,savedWords:oldFavorites})
  repaint()
 }
 return {render,transition,cancel,valid,recordVersion,credit,attribution,trace}
})()
