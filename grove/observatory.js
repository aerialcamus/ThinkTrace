window.TeacherDashboard=(()=>{
 'use strict'
 const clean=value=>typeof value==='string'?value.trim():''
 const arr=value=>Array.isArray(value)?value:[]
 const get=id=>$('tt-'+id)
 let demo=false,selected=0

 // Navigation is view-only. No student data or name is persisted in the URL.
 function route(){
  const match=/^#teacher(-demo)?(?:-(\d+))?$/.exec(location.hash)
  if(!match)return false
  demo=!!match[1];selected=Math.max(0,Number(match[2]||1)-1)
  return true
 }
 function remember(hash){
  if(location.hash!==hash)try{history.replaceState(null,'',location.pathname+location.search+hash)}catch{}
 }
 function leave(){
  if(/^#teacher(?:-|$)/.test(location.hash))remember('')
  $('teacherModes').hidden=true
  demo=false;selected=0
 }
 function localRecords(state,task){
  const title=task.title||(task.free?'自由写作':'指定题目')
  // Returning to the original for reading must not hide the parallel revision.
  const old=state.savedRevision
  const showOld=old&&old.initial===state.draft&&typeof old.draft==='string'
  const current={name:clean(state.studentName)||'本机学生',title,current:true,
   state:showOld?{...state,draft:old.draft,proof:old.proof,editReason:old.reason,initialText:old.initial}:state}
  // Optional additional records for this same task; different practice spaces are not students.
  const extra=arr(state.studentRecords).filter(r=>clean(r?.name)&&r.state&&typeof r.state.draft==='string')
  return [current,...extra.map(r=>({name:clean(r.name),title,state:r.state}))]
 }

 // Synthetic records are constructed in memory and never enter a learner's writing space.
 function examples(){
  const talk=(q,a)=>({q,a,stage:0,origin:'typed'})
  const sample=(name,title,initialText,draft,log,kind,reason,extras={})=>({name,title,state:{
   stage:3,initialText,draft,log,versions:[initialText,draft],manualEdits:{2:1},reports:[draft],
   snapshots:{0:{decision:{kind,confirmed:true,reason}}},...extras
  }})
  const first='I have trouble finding the right words. I want to describe my anxiety about finals. Which word is more vivid? The dictionary gives me too many choices, and I am drown with options.'
  const draft=first.replace('drown with','drowning in')
  const start=first.indexOf('drown with')
  const proof={source:first,auto:true,edits:[{start,end:start+10,on:true,replacement:'drowning in',origin:'local',kind:'固定搭配',reason:'用 be drowning in 表达应接不暇。'}]}
  return [
   sample('小满','Finding the Right Words',first,draft,[
    talk('洪水的语境里用 flood 合适吗？','例如，用它来写河水漫过街道。'),
    talk('flood 和 drown 有什么区别？','你想让读者看到很多水，还是人在水里的感受？'),
    talk('我能把压力比作洪水吗？','可以试试从人的感受写起。')
   ],'expression','我想让读者感觉我在一大堆词里扑腾，越查越不知道怎么选。',{
    manualEdits:{},proof,proofCredits:{2:{...proof,count:1,sourceVersion:1}}
   }),
   sample('小禾','One More Pass','I missed the shot. I knew Leo trusted me.',
    'I missed the shot. On the very next play, Leo passed me the ball again.',[
     talk('我想让读者感受到信任。','你能想到哪一个动作？'),
     talk('你确定这个建议合适吗？','你最不愿意删掉哪一刻？')
    ],'decline','我想留下投丢的那一球。这样读者才知道，他明明看见我失手了，还是愿意把球给我。',{
     suggestions:[{text:'略去第一次投篮',choice:'declined',confirmed:true,reason:'第二次传球的意义和第一次失误有关。'},
     {text:'用一个动作写信任',choice:'adapted',confirmed:true,reason:'我写了紧接着的传球，让读者自己判断。'}]
    }),
   sample('子墨','Should School Start Later?','I think school should start later.',
    'I think school should start later because some students need an hour to get to school. However, some families need to drop their children off early.',[
     talk('我该如何解释我的观点？','可以试试写一个例子。'),
     talk('有没有反例？','谁可能有不同的看法？')
    ],'change','我开始只想到了通勤很久的同学，后来想到我爸爸每天七点就要上班。')
  ]
 }
 const clip=WritingNotes.clip
 const say=v=>'<p>'+esc(v)+'</p>'
 const pill=v=>'<span class="tt-tag">'+esc(v)+'</span>'
 function quote(q,showSource=false){
  if(!q)return ''
  const {body,mark,number,source}=q
  const k=mark?body.indexOf(mark):-1
  const words=k<0?esc(body):esc(body.slice(0,k))+'<mark>'+esc(mark)+'</mark>'+esc(body.slice(k+mark.length))
  return '<blockquote class="tt-quote">'+(showSource?'<small>'+esc(source)+' · 第 '+number+' 句</small>':'')+'<span lang="en">'+words+'</span></blockquote>'
 }
 const eventNames={auto:'系统自动修订',adopt:'学生点选采用',restore:'学生恢复原文',keep:'学生保留原文',manual:'手动编辑',undoAll:'学生撤销整轮修订'}
 function eventRow(e){
  const label=(e.origin==='qwen'?'其他来源 · ':e.origin==='local'?'本地规则 · ':'')+(eventNames[e.type]||'来源待核实')
  const span=t=>'<span lang="en">'+esc(t||'（空）')+'</span>'
  const change=e.type==='keep'?span(e.before):e.type==='undoAll'?'撤销 '+e.count+' 处':
   span(e.before)+' <span aria-label="改成" class="tt-arr">→</span> '+span(e.after)
  return '<div class="tt-event"><b>'+esc(label)+'</b> '+change+'</div>'
 }
 function eventSummary(n){
  const trace=n.trace
  if(!trace.length)return n.active.known&&n.active.count?'本轮校对有 '+n.active.count+' 处改动，未记录逐条选择。':''
  const total=type=>trace.filter(e=>e.type===type).reduce((a,c)=>a+c.count,0)
  const phrases=Object.keys(eventNames).filter(k=>total(k)).map(k=>eventNames[k]+' '+total(k)+(k==='manual'?' 次':' 处'))
  return phrases.join('，')+'。'
 }
 function milestone(label,title,body,tone=''){
  return '<li class="tt-point '+tone+'"><div class="tt-point-head">'+pill(label)+'<h3>'+esc(title)+'</h3></div>'+body+'</li>'
 }
 function sequence(n,data){
  const inquiry=n.inquiries
  const speaking=inquiry.steps.map(t=>t.label).filter((v,i,all)=>i===0||v!==all[i-1])
  const labels=speaking.length>4?[...speaking.slice(0,2),'…',speaking.at(-1)]:speaking
  const parts=[]
  if(labels.length)parts.push(milestone('对话',labels.join(' → '),'<button class="tt-link" data-jump="discuss">看提问和 Iris 的回应方式 ↓</button>','tt-talk'))
  const bridge=n.bridge?'<div class="tt-bridge"><h3>把两处放在一起看 · '+esc(n.bridge.dimension)+'</h3>'+say(n.bridge.line)+'</div>':''
  const ordered=n.evidence.length>1&&n.evidence.every(e=>e.sample.source===n.evidence[0].sample.source)
  for(const row of n.evidence){
   const label=row.stage+' · 第 '+row.sample.number
   parts.push(milestone(label+' 句',row.title,quote(row.sample)))
  }
  const explanation=eventSummary(n)
  if(explanation){
   const example=n.trace.find(e=>e.type==='auto'&&/\bdrown/i.test(e.before))
   const personal=n.trace.some(e=>e.type!=='auto')
   const headline=personal?'回看修订中的操作':'系统校对记录'
   parts.push(milestone('修订',headline,say(explanation)+(example?eventRow(example):'')+
    (n.trace.length?'<button class="tt-link" data-jump="edits">查看修改来源 ↓</button>':''),'tt-revise'))
  }
  if(data.reasons.length)parts.push(milestone('理由','学生写下的修改理由',say(clip(data.reasons.at(-1),155)),'tt-own'))
  const choice=data.suggestions.find(x=>x.confirmed&&x.reason&&x.choice==='declined')||data.suggestions.find(x=>x.confirmed&&x.reason)
  if(choice&&!n.decision)parts.push(milestone('取舍',choiceLabels[choice.choice]+' · '+clip(choice.text,45),say(clip(choice.reason,110)),'tt-own'))
  if(n.decision)parts.push(milestone('完成',n.decision.label,n.decision.reason?say('“'+clip(n.decision.reason,200)+'”'):'<small>学生确认了这个选择，未补充理由。</small>','tt-own'))
  else if(data.reflections.length)parts.push(milestone('反思','学生确认的回顾',say(clip(data.reflections.at(-1),130)),'tt-own'))
  if(!parts.length)return ''
  return '<section class="tt-panel tt-path"><h2>'+icon('clock')+'思维轨迹</h2>'+
   (ordered?'<p class="tt-caption">同一稿的摘录按句序排列，思考的先后可以问问学生。</p>':'')+
   '<ol>'+parts.join('')+'</ol>'+bridge+'</section>'
 }
 const choiceLabels={direct:'直接采用',adapted:'调整后采用',declined:'没有采用'}
 function archive(record,data){
  const n=data.note,{state,current}=record
  const details=(id,title,contents,hint='')=>contents?'<details id="tt-'+id+'"><summary>'+esc(title)+(hint?'<small>'+esc(hint)+'</small>':'')+'</summary><div class="tt-inside">'+contents+'</div></details>':''
  const inquiry=n.inquiries
  const turns=inquiry.steps.map(t=>'<li><b>第 '+t.turn+' 轮 · '+esc(t.stage)+' · '+esc(t.label)+'</b>'+say(t.evidence)+(t.iris?'<small>Iris '+esc(t.iris)+'</small>':'')+'</li>').join('')
  const events=n.trace.map(t=>'<div class="tt-log"><small>'+(t.version?'V'+t.version:'当前')+(t.kind&&t.type!=='manual'?' · '+esc(t.kind):'')+'</small>'+eventRow(t)+'</div>').join('')
  const v=arr(state.versions)
  const history=v.map((t,j)=>typeof t==='string'?'<h3>V'+(j+1)+esc(Proof.credit(state,j+1))+'</h3><blockquote>'+esc(t)+'</blockquote>'+(state.notes?.[j+1]?say('修改理由 · '+state.notes[j+1]):''):'').reverse().join('')
  const compare=n.first&&n.body&&n.first!==n.body?diffText(n.first,n.body):n.body?'<blockquote>'+esc(n.body)+'</blockquote>':''
  const choices=data.suggestions.filter(x=>x.confirmed).map(x=>'<h3>'+choiceLabels[x.choice]+' · '+esc(x.text)+'</h3>'+(x.reason?say(x.reason):'')).join('')
  const entries=n.decisions.map(d=>'<h3>第 '+(d.k+1)+' 稿 · '+esc(d.label)+'</h3>'+(d.reason?say(d.reason):'')).join('')
  const reasons=data.reasons.map(x=>say('修改理由 · '+x)).join('')
  const reflection=data.reflections.map(x=>say('确认的反思 · '+x)).join('')
  const feedback=current&&arr(state.reports).length?reportList():''
  const pieces=[
   details('discuss','对话中的关注点',turns?say(inquiry.summary)+'<ol>'+turns+'</ol><small>只概括自主输入的内容与回应形式，不展示对话原文。先后顺序不能证明某个想法来自 Iris。</small>':''),
   details('edits','修改来源',events?'<small>按保存版本列出操作。同一处在两次保存之间只保留最后的选择。自动修改不计作学生的决定。</small>'+events:''),
   details('versions','文稿与版本对照',compare+(history?'<h3>保存的版本</h3>'+history:''),v.length?v.length+' 个版本':''),
   details('decisions','学生的选择与理由',choices+entries+reasons+reflection),
   details('grades','写作反馈与评分',feedback),
   details('transfer','独立迁移挑战',clean(state.done)?say(clean(state.done)):'')
  ].join('')
  return pieces?'<section class="tt-details"><h2>'+icon('book')+'写作记录</h2>'+pieces+'</section>':''
 }


 function render(){
  const task=ThinkTask.get(),records=demo?examples():localRecords(s,task)
  if(!records[selected])selected=0
  const record=records[selected],data=TeacherAnalysis.analyze(record.state),n=data.note
  remember('#teacher'+(demo?'-demo':'')+(selected?'-'+(selected+1):''))
  const modes=$('teacherModes'),bar=$('teacher').closest('header')
  if(modes.parentNode!==bar)bar.append(modes)
  modes.hidden=false
  for(const mode of [true,false]){
   const btn=get(mode?'demo':'local')
   btn.setAttribute('aria-pressed',String(demo===mode))
   btn.onclick=()=>{
    if(demo===mode)return
    demo=mode;selected=0;view(true)
   }
  }
  const banner=record.current?'<div id="callBanner" role="status" aria-atomic="true" hidden></div>':''
  const source=demo?'虚构示例':wordExercise||task.space==='sample'?'本机试写':'本机记录'
  const list=records.length>1?records.map((r,i)=>`<button type="button" data-pick="${i}" aria-pressed="${i===selected}">${esc(r.name)}</button>`).join(''):esc(record.name)
  const hero=`<section class="tt-lead">
   <div class="tt-copy">
    <div class="tt-kicker">${icon('spark')}思维亮点 <span>·</span> ${esc(n.dimension)}</div>
    <h2 id="tt-line">${esc(n.title)}</h2>
    ${quote(n.feature,true)}
    <p>${esc(n.line)}</p>
    ${n.empty?'<button class="tt-action" id="tt-try">查看虚构示例 →</button>':''}
   </div>
   <img alt="" src="${n.art==='sea'?'grove/paper-sea.svg':'draft/flowers.svg'}" width="290" height="192">
  </section>`
  const teaching=`<section class="tt-panel tt-teach">
   <h2>${icon('pen')}教学契机</h2>
   <div class="tt-ask">
    <h3>可以这样问学生</h3>
    <p id="tt-question" aria-live="polite">${esc(n.ask)}</p>
    <button class="tt-link" id="tt-change"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M3 10a9 9 0 0 1 16-4l2 3m0-6v6h-6m6 5a9 9 0 0 1-16 4l-2-3m0 6v-6h6"/></svg> 换个问法</button>
   </div>
   <h3>听学生怎么说</h3><p>${esc(n.listen)}</p>
   ${n.extra?'<div class="tt-other"><small>再看一处 · 元认知</small><h3>'+esc(n.extra.title)+'</h3>'+say(n.extra.body)+'</div>':''}
  </section>`
  $('root').innerHTML=banner+`<article id="observatory">
    <div class="tt-heading"><div><h1>思维观察室 <small>V30.4</small> ${localBadge()}</h1><p>${esc(source)}<span>·</span>${esc(record.title)}</p></div>
     <div class="tt-pick" role="group" aria-label="选择学生">${list}</div></div>
    ${hero}
    <div class="tt-columns${n.empty?' tt-solo':''}">${sequence(n,data)}${teaching}</div>
    ${archive(record,data)}
    <p class="tt-source">${demo?'虚构示例仅供体验，不会写入学生记录。':'仅显示当前浏览器中的练习。'}本地规则整理，不展示对话原文或查词记录。思维线索供面谈参考，不作能力评级。</p>
   </article><div id="storage" role="alert"></div>`
  const root=$('observatory')
  root.querySelectorAll('[data-pick]').forEach(btn=>btn.onclick=()=>{
   selected=Number(btn.dataset.pick);view(true)
   $('observatory').querySelectorAll('[data-pick]')[selected].focus({preventScroll:true})
  })
  root.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>{
   const entry=get(b.dataset.jump)
   if(!entry)return
   entry.open=true
   entry.querySelector('summary').focus({preventScroll:true})
   entry.scrollIntoView({block:'start'})
  })
  if(get('try'))get('try').onclick=()=>get('demo').click()
  let swapped=false
  get('change').onclick=()=>{
   swapped=!swapped;get('question').textContent=swapped?n.alt:n.ask
  }
 }
 return {route,render,leave,localRecords}
})()
