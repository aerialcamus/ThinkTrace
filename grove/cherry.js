// Brainstorming uses the same workspace as the independent draft.
window.Cherry=(()=>{
 function menu(){
  const task=ThinkTask.get()
  box('写作设置',`<div class="menuList">
    <button onclick="modal.close();ThinkTask.enter('assigned')">指定题目 ${task.space==='assigned'?'✓':''}</button>
    <button onclick="modal.close();ThinkTask.enter('free')">自由写作 ${task.space==='free'?'✓':''}</button>
    <button onclick="modal.close();ThinkTask.enter('sample')">试用示例</button>
    ${task.space==='sample'?'<button onclick="modal.close();ThinkTask.leave()">退出示例</button>':task.space==='free'?'<button onclick="ThinkTask.titleBox()">编辑自由写作题目</button>':''}
    <button onclick="modal.close();view(true)">教师端</button>
    <button onclick="modal.close();Islands.toggle()">${document.body.classList.contains('map-still')?'开启动画':'暂停动画'}</button>
    <button onclick="openTools()">更多写作工具</button></div><p class="muted">请用虚构素材。练习仅保存在当前浏览器中。</p>`)
 }
 function picture(){
  const card=Bloom.current()
  box(card.title,'<img class="groveStill" alt=""><p>'+esc(card.story)+'</p><p class="note">'+esc(card.question)+'</p>')
  const img=$('mc').querySelector('img')
  img.alt=card.alt;img.src=card.url||sceneImages[card.img]
 }
 function browse(){
  const html=IdeaScenes.categories.map(([title,...words])=>'<section><h3>'+title+'</h3><div>'+words.map(word=>'<button type="button">'+word+'</button>').join('')+'</div></section>').join('')
  box('选一个灵感词','<div class="ideaShelf">'+html+'</div><p class="muted">也可以输入自己的词。点「看图」可以查看插画或词卡。</p>')
  $('mc').querySelectorAll('.ideaShelf button').forEach(b=>b.onclick=()=>{
   modal.close();Bloom.chooseTopic(b.textContent)
  })
 }
 function paint(card,b){
  const word=b.word.trim()||'示例 · 压力'
  $('storyLabel').textContent=word+'  ·  '+(card.index+1)+' / '+card.count
  const look=$('ideas').querySelector('.groveLook')
  look.innerHTML=icon('image')+(card.topic==='open'?'看词卡':'看图')
 }
 function choices(m){
  if(pendingChat)requestAnimationFrame(()=>$('groveTalk')?.scrollIntoView({block:'nearest'}))
  const opts=m.querySelector('.choices')
  if(opts){
   const btn=document.createElement('button')
   btn.type='button';btn.onclick=()=>Bloom.guide(0)
   btn.textContent='给我一点提示'
   opts.prepend(btn)
  }
 }
 function expand(){
  const expanded=$('groveTalk').classList.toggle('wideTalk')
  $('extendTalk').setAttribute('aria-expanded',String(expanded))
  $('extendTalk').textContent=expanded?'收起对话':'展开对话'
  $('msgs').scrollTop=$('msgs').scrollHeight
  $('groveTalk').scrollIntoView({block:'nearest'})
 }
 function render(){
  Bloom.onEnter()
  $('root').innerHTML=DraftStudio.bar(0)+`
   <div class="studioBody">
    ${DraftStudio.mast(0)}
    <div id="work" class="groveWork">
     <section id="groveCard" class="studioSheet" aria-label="关键词与情境">
      <div id="ideas"></div>
     </section>
     <section id="groveTalk" class="studioSheet" aria-label="与 Iris 对话">
      <div class="ideaHead">
       <h2>${flower(true)}和 Iris 聊聊</h2>
       <button type="button" id="savedIdeas" onclick="Bloom.library()">我的灵感</button>
      </div>
      <div id="msgs" role="log" aria-live="polite" tabindex="0"></div>
      <div class="inkLine">
       <textarea id="input" aria-label="和 Iris 对话" rows="2" maxlength="2000" placeholder="写下你的想法，中英文都可以…"></textarea>
       <button id="sendBtn" class="studioMain" onclick="send()">发送</button>
      </div>
      <div class="talkOptions">
       <small id="engine">Iris 使用本地规则</small>
       <button type="button" id="brainMode">直接聊</button>
       <button id="extendTalk" aria-expanded="false" aria-controls="msgs" onclick="Cherry.expand()">展开对话</button>
      </div>
     </section>
    </div>
    <div class="stageBottom">
     <span id="pathhint"></span>
     <span id="callNotice" role="status"></span>
     <button id="callTeacher" aria-describedby="callNotice">呼叫老师</button>
     <button class="groveDraft studioMain" onclick="go(1)">开始初稿</button>
    </div>
    <div id="callBanner" hidden></div><div id="storage" role="alert"></div>
   </div>`
  DraftStudio.connectTask(0,()=>$('seedWord').focus())
  Bloom.render($('ideas'))
  bindChat()
 }
 return {render,paint,choices,menu,picture,browse,expand}
})()
