// The map is a view of the current task. It never creates a fifth writing stage.
const Islands=(()=>{
 let open=true
 const names=['garden','draft','revise','bloom']
 const labels=['构思','初稿','修订','完成']
 const en=['Brainstorm','Draft','Revise','Finish']
 const desc=['收集关键词，找到想写的故事','独立写初稿，可以查词典','一键修订，逐处查看改动','听定稿朗读，查看分数与建议']
 const tasks=['assigned','free','sample']
 const modes=['指定题目','自由写作','试用示例']
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let still=reduced.matches
 try{still=still||localStorage.getItem('thinktrace.map.still')==='1'}catch{}
 function motion(){
  document.body.classList.toggle('map-still',still)
  const btn=$('mapMotion')
  btn.title=still?'开启动画':'暂停动画'
  btn.setAttribute('aria-label',btn.title)
  btn.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">'+(still?'<path d="M6 4Q6 2 8 3L21 11Q22 12 21 13L8 21Q6 22 6 20Z"/>':'<rect x="5" y="4" width="5" height="16" rx="2"/><rect x="14" y="4" width="5" height="16" rx="2"/>')+'</svg>'
 }
 function toggle(){
  still=!still;motion()
  try{localStorage.setItem('thinktrace.map.still',still?'1':'0')}catch{}
 }
 reduced.addEventListener('change',e=>{if(e.matches){still=true;motion()}})
 function blocked(){
  if(!pendingChat&&!pendingGrade)return false
  notify('请等 Iris 回答完，再切换页面。');return true
 }
 function home(){
  if(blocked())return
  if(!open&&!teach)save()
  open=true;view(false);focusRoot()
 }
 function start(n){
  if(blocked())return
  open=false
  if(n===undefined)view(false)
  else chooseStep(n)
  focusRoot()
 }
 function focusRoot(){
  const root=$('root')
  root.tabIndex=-1;root.focus({preventScroll:true});window.scrollTo(0,0)
 }
 // Positions refer to the four entrances along the village's path.
 const posts=[12.8,36.2,63.35,88.35]
 const signTop=[23.4,26,24.6,15.7]
 const nearest=x=>posts.reduce((best,v,i)=>Math.abs(v-x)<Math.abs(posts[best]-x)?i:best,0)
 const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
 let scene=null
 function stop(){
  if(!scene)return
  scene.abort.abort()
  scene.observer.disconnect()
  if(scene.raf)cancelAnimationFrame(scene.raf)
  scene=null
 }
 function playTown(){
  const world=$('townWorld'),frame=$('townFrame'),hero=$('writer'),sprite=$('writerSprite')
  const signs=[...world.querySelectorAll('.mapIsland')]
  const abort=new AbortController()
  const on=(el,event,fn)=>el.addEventListener(event,fn,{signal:abort.signal})
  const held=new Set()
  let x=posts[s.stage],current=-1,jump=0,velocity=0,last=0,distance=0,face=1
  const observer=new ResizeObserver(()=>position())
  scene={observer,abort,raf:0}
  function position(){
   const full=world.offsetWidth,screen=frame.clientWidth
   const left=clamp(full*x/100-screen/2,0,Math.max(0,full-screen))
   world.style.transform='translateX(-'+Math.round(left)+'px)'
   hero.style.left=x+'%'
   const i=nearest(x)
   if(i!==current){
    current=i
    signs.forEach((sign,k)=>sign.classList.toggle('nearby',k===i))
    $('townEnter').textContent='进入'+labels[i]
    $('whereNow').textContent='当前位置，'+labels[i]+'。按回车进入。'
   }
  }
  function drawHero(walking){
   const step=jump>0?6:walking?2+Math.floor(distance*85)%4:0
   sprite.style.transform='translateY(-'+Math.round(jump*hero.offsetHeight)+'px) scaleX('+face+')'
   sprite.classList.toggle('activeSprite',step!==0)
   sprite.style.backgroundPosition=(step/6*100)+'% 0'
   hero.classList.toggle('jumping',jump>0)
  }
  function reset(){
   held.clear();velocity=jump=last=0
   if(scene?.abort===abort){cancelAnimationFrame(scene.raf);scene.raf=0}
   drawHero(false)
  }
  function tick(t){
   if(scene?.abort!==abort)return
   scene.raf=0
   if(document.querySelector('dialog[open]'))return reset()
   const dt=last?Math.min((t-last)/1000,.05):.016
   last=t
   const dir=Number(held.has('right'))-Number(held.has('left'))
   if(dir)face=dir
   const prev=x
   x=clamp(x+dir*dt*30,3.5,96.5)
   distance+=Math.abs(x-prev)/100
   if(jump>0||velocity>0){
    velocity-=dt*23
    jump=Math.max(0,jump+dt*velocity)
    if(!jump)velocity=0
   }
   position();drawHero(prev!==x)
   if(held.size||jump>0)scene.raf=requestAnimationFrame(tick)
   else last=0
  }
  const run=()=>{if(!scene.raf)scene.raf=requestAnimationFrame(tick)}
  function press(key){
   if(key==='jump'){if(jump===0&&velocity===0)velocity=still?3.2:7.4}
   else held.add(key)
   run()
  }
  function release(key){held.delete(key)}
  const keys={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Space:'jump',ArrowUp:'jump',KeyW:'jump'}
  on(window,'keydown',e=>{
   if(e.altKey||e.metaKey||e.ctrlKey||e.isComposing||document.querySelector('dialog[open]')||e.target.matches?.('input,textarea,select,[contenteditable]'))return
   const key=keys[e.code],button=e.target.closest?.('button')
   if(e.key==='Enter'&&!button){
    e.preventDefault()
    if(!e.repeat)start(current)
    return
   }
   if(!key||(e.code==='Space'&&button))return
   e.preventDefault()
   if(button)frame.focus({preventScroll:true})
   if(!e.repeat)press(key)
  })
  on(window,'keyup',e=>release(keys[e.code]))
  on(window,'blur',reset)
  on(document,'visibilitychange',reset)
  on(document,'focusin',e=>{if(e.target.closest?.('dialog'))reset()})
  document.querySelectorAll('.townKeys [data-key]').forEach(btn=>{
   const k=btn.dataset.key
   on(btn,'pointerdown',e=>{
    if(e.button!==0)return
    e.preventDefault()
    btn.setPointerCapture(e.pointerId)
    press(k)
   })
   for(const type of ['pointerup','pointercancel','lostpointercapture'])on(btn,type,()=>release(k))
   on(btn,'contextmenu',e=>e.preventDefault())
   on(btn,'click',e=>{if(e.detail===0){
    if(k==='jump')press(k)
    else{face=k==='left'?-1:1;x=posts[clamp(current+face,0,3)];position();drawHero(false)}
   }})
  })
  on($('townEnter'),'click',()=>start(current))
  on(frame,'pointerdown',e=>{if(!e.target.closest('button'))frame.focus({preventScroll:true})})
  observer.observe(frame)
  position()
 }
 const star='<svg aria-hidden="true" viewBox="0 0 11 13" shape-rendering="crispEdges"><path fill="#934528" d="M5 0h1v3h2v2h3v3H8v2H6v3H5v-3H3V8H0V5h3V3h2z"/><path fill="#ffcd39" d="M5 2h1v2h1v2h3v1H7v2H6v2H5V9H4V7H1V6h3V4h1z"/><path fill="#fffbd3" d="M5 4h1v5H5zM3 6h5v1H3z"/></svg>'
 const flowerArt=`<svg aria-hidden="true" viewBox="0 0 21 21" shape-rendering="crispEdges">
  <path fill="#3b2757" d="M7 0h7v2h2v3h3v2h2v7h-2v2h-3v3h-2v2H7v-2H5v-3H2v-2H0V7h2V5h3V2h2z"/>
  <path fill="#9958ce" d="M7 3h7v4h4v7h-4v4H7v-4H3V7h4z"/>
  <path fill="#da9aff" d="M7 2h7v5H7zM2 7h5v6H2zM14 7h5v6h-5zM7 14h7v4H7z"/>
  <path fill="#fff3ff" d="M8 2h4v2H8zM2 7h3v2H2zM14 7h3v2h-3z"/>
  <path fill="#62395e" d="M8 6h5v2h2v5h-2v2H8v-2H6V8h2z"/><path fill="#ffbd38" d="M8 8h5v5H8z"/><path fill="#fff49e" d="M8 8h4v2H8z"/></svg>`
 const notebook=`<svg class="bookPixel" aria-hidden="true" viewBox="0 0 34 32" shape-rendering="crispEdges">
  <path fill="#482435" d="M0 9h2V6h4V4h8v1h2v1h2V5h2V4h8v2h4v3h2v18h-9v1h-5v2h-6v-2H9v-1H0z"/>
  <path fill="#ac5532" d="M2 11h30v14h-8v1h-5v2h-4v-2h-5v-1H2z"/>
  <path fill="#d69349" d="M4 8h11v2h5v-2h10v15h-9v1h-3v2h-2v-2h-3v-1H4z"/>
  <path fill="#fff4c5" d="M5 7h2V6h6v1h2v1h1v15h-2v-2H5zm13 1h2V6h7v1h2v14H19v2h-1z"/>
  <path fill="#bc8250" d="M7 10h6v1H7zm0 4h7v1H7zm0 4h5v1H7zm14-3h6v1h-6zm-1 3h5v1h-5z"/>
  <path fill="#4b2a58" d="M17 18v-3h1v-5h2V7h2V5h2V3h2V2h3V1h5v5h-1v3h-2v2h-3v2h-3v2h-4v1h-2v2z"/>
  <path fill="#a667df" d="M19 14v-4h2V8h2V6h2V4h2V3h5v3h-1v2h-2v2h-2v1h-3v2h-3v1z"/>
  <path fill="#f4cdff" d="M20 12V9h2V7h2V5h2V4h2V3h4v1h-3v2h-3v2h-2v2h-2v2z"/></svg>`
 const heading=`<div class="mapIntro">
  <h1>${star}<span data-title="灵感小镇">灵感小镇</span>${star}</h1>
  <div class="townHints"><span><kbd>←</kbd><kbd>→</kbd> 移动</span><span><kbd>空格</kbd> 跳跃</span><span><kbd>Enter</kbd> 进入</span><span>也可直接点击地点</span></div>
  <p class="touchHint">点击地点进入，或用下方按键探索</p></div>`
 function island(name,i){
  return `<button class="mapIsland ${name}" style="--x:${posts[i]}%;--top:${signTop[i]}%" onclick="Islands.start(${i})" aria-label="${i+1} · ${labels[i]} ${en[i]}，${desc[i]}"><span class="landSign"><b>${i+1}</b>${labels[i]}</span></button>`
 }
 const trail=`<div id="townFrame" tabindex="0" role="group" aria-label="灵感小镇。左右键移动，空格跳跃，回车进入当前位置。">
   <div id="townWorld">
    <div class="townLife" aria-hidden="true">${Array.from({length:10},(_,i)=>'<i style="left:'+(3+i*2)+'%;animation-delay:-'+i*1.72+'s"></i>').join('')}
     <div class="townSmoke"><b></b><b></b><b></b></div>
    </div>
    ${names.map(island).join('')}
    <div id="writer" aria-hidden="true"><div id="writerSprite"></div></div>
   </div>
  </div>
  <span id="whereNow" role="status"></span>
  <div class="townKeys" role="group" aria-label="探索小镇">
   <button data-key="left" aria-label="向左走">◀</button><button data-key="right" aria-label="向右走">▶</button>
   <button data-key="jump">跳跃</button><button id="townEnter">进入构思</button>
  </div>`
 function draw(){
  const root=$('root'),task=ThinkTask.get(),slot=tasks.indexOf(task.space)
  const progress=!!(s.stage||s.draft.trim()||s.log.length||s.visits.length||s.words.length||s.versions.length||s.reports.length||s.bloom||planText()||s.complete)
  const title=task.title||'用英语写一件想分享的事'
  const action=s.complete?'回看练习':slot===2?'进入示例':progress?'继续写作':'开始写作'
  root.dataset.stage='map'
  root.innerHTML=heading+trail+`
   <section class="launchPad" aria-label="当前写作任务">
    ${notebook}<div class="mapTask"><div class="mapModes" role="group" aria-label="写作任务">
     ${tasks.map((k,i)=>`<button aria-pressed="${slot===i}" onclick="Islands.pick('${k}')">${modes[i]}</button>`).join('')}
    </div>
    <p class="mapQuestion" dir="auto">${esc(title)}${slot===1?'<button class="mapTitleEdit" aria-label="编辑题目" title="编辑题目" onclick="ThinkTask.titleBox()">'+icon('pen')+'</button>':''}</p></div>
    <button class="mapStart" onclick="Islands.start()"><span class="playPixel" aria-hidden="true"></span>${action}</button>
   </section>
   <div class="mapPrivacy"><svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/></svg>仅用虚构素材 · 本机保存，云端操作会发送相应内容</div>
   <div id="storage" role="alert"></div>`
  motion();playTown()
 }
 function pick(slot){
  ThinkTask.enter(slot)
  if(!modal.open)document.querySelector('.mapModes [aria-pressed=true]')?.focus({preventScroll:true})
 }
 function sync(teacher){
  stop()
  document.body.classList.toggle('inMap',open&&!teacher)
  $('goMap').hidden=teacher||open
  $('mapMotion').hidden=teacher||!open
 }
 $('brand').insertAdjacentHTML('afterbegin','<span class="townLogo">'+flowerArt+'</span>')
 return {home,start,draw,pick,sync,toggle,get visible(){return open},bypass(){open=false}}
})()
