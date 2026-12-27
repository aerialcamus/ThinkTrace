// Garden state is derived from this task's own writing. No counters, transcript copies or network.
window.ThinkGarden=(()=>{
 const dialog=$('greenhouse')
 const phases=['等待播种','种子入土','冒出新芽','结出花苞','思路开花','花园盛放']
 const steps=['写下想法','主动追问','动笔修订','说明取舍','确认反思']
 const prompts=[
  '写一个自己的关键词，或在初稿里写下第一句话。',
  '问 Iris 一句想核实的问题，或把问题记在这里。',
  '在修订页修改一处文字，和前稿比一比。',
  '在“修改理由”里说说为什么改，或者为什么决定保留原句。',
  '在完成页回想这次写作，写下自己的判断并确认反思。']
 const links=['去构思','问 Iris','去修订','写修改理由','去反思']
 const messages=['','你写下的想法，变成了一颗种子。','你提出了一个想核实的问题。','前后两稿，留下了变化。','你说出了取舍的理由。','你确认的反思，让花园盛放了。']
 const string=v=>typeof v==='string'?v.trim():''
 const flat=v=>string(v).replace(/\s+/g,' ')
 const letters=v=>string(v).match(/[\p{L}\p{N}]/gu)?.length||0
 const excerpt=v=>{const a=Array.from(flat(v));return a.slice(0,100).join('')+(a.length>100?'…':'')}
 const personal=t=>t?.origin==='typed'&&!t.auto&&!t.automatic&&!t.guide&&!t.action&&!t.redirect&&!t.d&&!t.system&&!t.returned&&letters(t.q)>1
 const challenge=t=>personal(t)&&TeacherAnalysis.isQuestion(t)&&(TeacherAnalysis.isCheck(t.q)||/凭什么|为什么|你确定|怎么知道|怎么判断|有.*证据|依据|可靠吗|准确吗|一定.*吗|有没有.*错|不同意|核对|查证|例外|能证明|\b(?:why|evidence|counterexample|how do (?:we|you|i) know|are you sure|how can (?:we|i) check|what if|prove|always true|reliable)\b/i.test(t.q))
 function evidence(){
  const sample=ThinkTask.get().space==='sample'
  const ownText=x=>string(x)&&(!sample||!ThinkTask.isExample(x))
  const automatic=new Set(s.versions.filter((x,i)=>s.proofCredits?.[i+1]?.auto))
  if(s.proof?.auto&&Proof.valid(s.proof,s.draft))automatic.add(s.draft)
  const versions=[...s.versions,...s.reports,s.draft].filter(x=>ownText(x)&&!automatic.has(x))
  const first=versions.find(v=>letters(v)>=3)
  const thought=s.log.find(t=>personal(t)&&t.stage===0&&!TeacherAnalysis.isQuestion(t)&&!/^(没想法|没思路|不知道|谢谢|ok|no idea|thanks)[.!。！ ]*$/i.test(flat(t.q)))?.q
  const seed=thought||s.plan?.claim||s.oldPlan?.claim||(!s.bloom&&s.plan?.thoughts)||first||(s.bloom?.ownWord&&letters(s.bloom.word)?s.bloom.word:'')
  const verify=string(s.gardenQuestion)||s.log.find(challenge)?.q
  const current=versions.at(-1)
  const original=current&&[s.base,...s.versions,...s.reports].find(x=>ownText(x)&&!automatic.has(x)&&letters(x)>=3&&flat(x)!==flat(current))
  const change=original&&letters(current)>=3?diff(original,current):''
  const reason=[s.editReason,...Object.values(s.notes||{}).reverse(),...Object.values(s.snapshots||{}).reverse().map(x=>x?.why)].find(x=>letters(x)>=3)
  const reflection=TeacherAnalysis.reflectionsOf(s).map(x=>x.replace(/【[^】]*】/g,'').trim()).filter(x=>letters(x)>0).at(-1)
  const traces=[seed,verify,change,first&&reason,reflection].map(string)
  // A later action can stand on its own. Missing actions stay visibly unrecorded.
  const level=traces.reduce((highest,v,i)=>v?i+1:highest,0)
  return {traces,level,sample}
 }
 function diff(a,b){
  a=flat(a);b=flat(b)
  let n=0
  while(n<Math.min(a.length,b.length)&&a[n]===b[n])n++
  const around=t=>(n>16?'…':'')+t.slice(Math.max(n-16,0),n+24)+(t.length>n+24?'…':'')
  return '原稿「'+around(a)+'」 · 现在「'+around(b)+'」'
 }
 const plant=n=>'<span class="potFrame" aria-hidden="true" style="--growth:'+n+'"></span>'
 const visited=new WeakMap()
 let updateTimer,alertTimer,riseTimer,playTimer,showing=false
 function announce(n,from){
  clearInterval(riseTimer)
  clearTimeout(alertTimer)
  $('plantNotice')?.remove()
  const target=$('chatSheet').open?$('chatSheet'):document.body
  const node=document.createElement('div')
  node.id='plantNotice';node.setAttribute('role','status')
  node.innerHTML=plant(n)+'<div><b>'+phases[n]+'</b><span>'+messages[n]+'</span></div>'
  target.append(node)
  if(n>from+1&&!document.body.classList.contains('map-still')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const pot=node.querySelector('.potFrame')
   let frame=from+1
   pot.style.setProperty('--growth',frame)
   riseTimer=setInterval(()=>{
    pot.style.setProperty('--growth',++frame)
    if(frame===n||!node.isConnected)clearInterval(riseTimer)
   },280)
  }
  alertTimer=setTimeout(()=>node.remove(),3100)
 }
 function refresh(){
  const chip=$('gardenChip')
  if(!chip||teach)return
  const {level,sample}=evidence()
  const last=visited.get(s)
  const grew=last!==undefined&&level>last
  visited.set(s,Math.max(last||0,level))
  if(chip.dataset.growth!==String(level)){
   chip.dataset.growth=String(level)
   chip.setAttribute('aria-label','思考花园，'+phases[level]+'，查看本次成长记录')
   chip.innerHTML='<span class="potWell">'+plant(level)+'</span><span class="greenText"><strong>思考花园</strong><small>'+(sample?'示例 · ':'')+phases[level]+'</small></span>'
   if(grew)chip.firstElementChild.classList.add('newLeaf')
  }
  if(grew&&!dialog.open&&!Islands.visible&&!document.querySelector('#movie[open],#modal[open]'))announce(level,last)
 }
 function schedule(){
  clearTimeout(updateTimer)
  if(!teach&&!Islands.visible&&s.stage!==1)updateTimer=setTimeout(refresh,330)
 }
 function mount(){
  clearTimeout(updateTimer)
  $('plantNotice')?.remove()
  if(teach||document.body.classList.contains('inDraft')){if(dialog.open)dialog.close();return}
  const btn=document.createElement('button')
  btn.id='gardenChip';btn.type='button';btn.onclick=open
  if(Islands.visible)$('root').append(btn)
  else $('pathhint')?.replaceWith(btn)
  refresh()
 }
 function finishPreview(){
  clearInterval(playTimer);showing=false
 }
 dialog.addEventListener('close',()=>{finishPreview();dialog.replaceChildren()})
 function showLevel(n,preview=false){
  $('gardenTree').innerHTML=plant(n)
  $('gardenCaption').textContent=(preview?'生长预览 · ':'')+phases[n]
  $('gardenPreview').textContent=preview?'结束预览':'预览生长'
  $('gardenScene').classList.toggle('isPreview',preview)
 }
 function preview(){
  if(showing){finishPreview();showLevel(evidence().level);return}
  let n=0
  showing=true;showLevel(n,true)
  playTimer=setInterval(()=>{
   if(++n<=5)showLevel(n,true)
   else if(n>6){finishPreview();showLevel(evidence().level)}
  },1150)
 }
 function route(i){
  if(pendingChat||pendingGrade){$('gardenNote').textContent='等 Iris 回答完再去写作。';return}
  dialog.close()
  const target=[0,0,2,2,3][i]
  if(Islands.visible)Islands.start(target)
  else if(s.complete||s.stage!==target)chooseStep(target)
  if(i===1){showChat(true);return}
  if(i===4)choosePanel(1)
  if(i===3&&$('whyProof'))$('whyProof').open=true
  if(i===2&&$('markPaper')&&!$('markPaper').hidden){$('markPaper').focus();return}
  const el=[ $('seedWord')||$('input'),null,$('draft'),$('reason'),document.querySelector('#reflection textarea')||$('reflection') ][i]
  if(el){el.scrollIntoView({block:'center'});el.focus({preventScroll:true})}
 }
 function detail(i){
  const {traces}=evidence(),trace=traces[i]
  const host=$('gardenDetail')
  dialog.querySelectorAll('[data-event]').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)))
  host.innerHTML='<div class="gText"><b>'+steps[i]+'</b><p></p></div><button class="gardenGo">'+links[i]+'</button>'
  host.querySelector('p').textContent=trace?excerpt(trace):prompts[i]
  host.querySelector('.gardenGo').onclick=()=>route(i)
  if(i!==1)return
  const note=document.createElement('details')
  note.className='askSelf'
  note.innerHTML='<summary>'+(s.gardenQuestion?'编辑我的自问':'不问 Iris，也可以自问一句')+'</summary><label>哪一点还需要核实？<textarea rows="2" maxlength="240" placeholder="比如，省了时间就一定学会了吗？"></textarea></label><div><small role="status">仅存于本次练习，不发给 Iris。</small><button>保存自问</button></div>'
  host.append(note)
  const q=note.querySelector('textarea')
  q.value=string(s.gardenQuestion)
  if(s.gardenQuestion){
   const clear=document.createElement('button')
   clear.textContent='清除自问'
   clear.className='clearSelf'
   clear.onclick=()=>{
    delete s.gardenQuestion;save();refresh();render(1)
    $('gardenNote').textContent='已清除自问，和 Iris 的对话仍保留。'
   }
   note.querySelector('div').append(clear)
  }
  note.querySelector('button').onclick=()=>{
   if(letters(q.value)<2){note.querySelector('small').textContent='写下你想核实的内容，再保存。';q.focus();return}
   s.gardenQuestion=q.value.trim();save();refresh();render(1)
   $('gardenNote').textContent=storageFailure?'暂存于当前页，关闭前请复制。':'自问已记在这次练习里。'
   dialog.querySelector('[data-event="1"]').focus({preventScroll:true})
  }
 }
 function render(selected){
  finishPreview()
  const {traces,level,sample}=evidence()
  const label=sample?'试用示例 · 单独保存':ThinkTask.get().free?'自由写作':'指定题目'
  dialog.innerHTML=`<div class="greenTop"><h2 id="gardenTitle">思考花园</h2><span>${label}</span><button class="gardenClose" aria-label="关闭花园" autofocus>✕</button></div>
   <div id="gardenScene"><div id="gardenTree"></div><strong id="gardenCaption" role="status"></strong>
    <button id="gardenPreview"></button></div>
   <div class="gardenJournal">
    <div class="growthEvents" role="group" aria-label="选择一种写作记录">${steps.map((name,i)=>`<button data-event="${i}" class="${traces[i]?'observed':''}" aria-label="${name}，${traces[i]?'已有记录':'暂无记录'}">${plant(i+1)}<span>${name}</span></button>`).join('')}</div>
    <div id="gardenDetail"></div>
    <p id="gardenNote" role="status">${sample?'范文不会触发生长。示例里的操作只留在本示例。':'打勾的地方有你的记录。可以跳步，花园不计分。'}</p>
   </div>`
  dialog.querySelector('.gardenClose').onclick=()=>dialog.close()
  $('gardenPreview').onclick=preview
  dialog.querySelectorAll('[data-event]').forEach((b,i)=>b.onclick=()=>detail(i))
  showLevel(level)
  detail(selected??Math.min(level,4))
 }
 function open(){
  if(teach||dialog.open||document.body.classList.contains('inDraft'))return
  $('plantNotice')?.remove();refresh();render()
  dialog.showModal();dialog.scrollTop=0
 }
 return {mount,schedule,open}
})()
