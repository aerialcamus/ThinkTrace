// Teachers can inspect drafts, saved decisions and kinds of question. No grades or raw turns here.
window.WritingNotes=(()=>{
 'use strict'
 const text=v=>typeof v==='string'?v.trim():''
 const list=v=>Array.isArray(v)?v:[]
 const norm=s=>text(s).replace(/\s+/g,' ')
 const clip=(s,n=100)=>norm(s).length<=n?norm(s):norm(s).slice(0,n-1)+'…'
 const sentences=v=>DraftLanguage.sentences(v).map(({text},i)=>({text,n:i+1}))
 const wordCount=v=>(v.match(/[a-z]+(?:['’-][a-z]+)*/gi)||[]).length
 const many=/\b(?:too many (?:\w+ ){0,2}(?:choices|options|words|expressions|answers)|overwhelmed (?:by|with) (?:\w+ ){0,3}(?:choices|options))\b/i
 const water=/\bdrown(?:s|ing|ed)? (?:in|with|under) (?:(?:a sea of|all of|all|my|the|too many|too much|so many|so much|endless|different|these|those|countless|our|his|her) ){0,3}(?:options|choices|words|ideas|homework|paperwork|messages|emails|information|work|assignments|books|debt|tasks|exams|worries|fear|anxiety|questions|memories|pressure)\b/i
 const search=/\b(?:trouble|difficulty|struggl\w*|hard|difficult|can['’]t|cannot|couldn['’]t|unsure|not sure)\b[^.!?]{0,65}\b(?:words?|expressions?|phrases?|describe|express|say)\b/i
 const precise=/\b(?:more vivid|more precise|more natural|right word|more accurate|more expressive|better word|best word)\b/i
 const emotion=/\b(?:trust(?:ed)?|sad|happy|nervous|anxious|scared|afraid|angry|proud|worried|excited|lonely|disappointed|frustrated|embarrassed|teamwork)\b/i
 const action=/\b(?:passed (?:me |him |her )?the ball|(?:my )?(?:hands?|knees|legs|voice) (?:started to shake|were shaking|shook|trembled|was shaking)|(?:my )?heart (?:pounded|raced|was racing|was beating)|(?:stood up|on my feet) cheering|(?:smiled|looked down|held my breath|clenched my fists|wiped (?:away )?my tears|hugged me|gave me a hug|put (?:his|her) (?:hand|arm)|tears rolled|bit my lip|took a deep breath|squeezed my hand|shar(?:e|ed) (?:her|my|his)))\b/i
 const reason=/\b(?:because(?: of)?|one reason|the reason|due to|that['’]s why|as a result|therefore|so that)\b/i
 const example=/\b(?:for example|for instance|such as|one example (?:is|was))\b/i
 const contrast=/\b(?:however|although|even though|on the other hand|some (?:students|people|others) (?:say|think|believe|might|may|argue)|but (?:some|other|many)|others (?:think|believe|say|may|might))\b/i
 const turn=/\b(?:but|yet|instead|finally|then|after that|in the end|at first|the next (?:day|morning))\b/i
 const view=/\b(?:i (?:think|believe|agree|disagree|feel that)|in my opinion|in my view|we should)\b/i
 const sense=/\b(?:i (?:realized|realised|noticed|wondered|found out|used to think|learned that)|at first i thought|now i (?:know|think|understand)|it made me (?:think|realize))\b/i
 const image=/\b(?:like (?:a|an|the) (?:bird|lion|storm|sea|ocean|mountain|wave|river|butterfly|dream|mirror|cloud|star|knife|flower|sun|light|shadow|rocket|fish|stone|drum|tree|rainbow|feather|bridge)|(?:a|an) (?:mountain|sea|ocean|flood|wave) of (?:homework|fear|books|worries|ideas|people|voices|choices|questions|work|sadness)|butterflies in my stomach|my heart sank)\b/i
 const cues=[
  [contrast,'引入转折','一处转折，值得读一读前后两句','转折让读者有机会看到另一面。可以一起找找，后一句是在补充条件，还是在提出不同的立场。','哪一位读者可能不同意你的观点？你会怎么回应？','如果删掉这处转折，读者会漏掉什么？','听学生能否说清另一种立场，以及它在什么情况下成立。'],
  [reason,'逻辑补充','试着把理由和结果连起来','原文出现了因果线索。让学生沿着这句话，讲一讲两件事如何发生联系。','从你给的理由到这个结果，中间还发生了什么？','换一个情境，这个理由还成立吗？','听学生能否补出因果之间的一步，或说出例外。'],
  [example,'举例说明','把想法落到一个例子上','举例提供了一个可以追问的落脚点。可以请学生把这个例子与它要说明的想法配成一对。','为什么挑这个例子？它最能说明前面哪句话？','如果换一个例子，你还想让读者相信同一件事吗？','听例子中的哪一个细节支持了观点。'],
  [sense,'回看想法','给自己的想法留了一个转弯处','文中出现了回看经历的说法。值得追问的是，哪一次观察促使作者这样想。','在这件事之前，你会怎样回答同一个问题？','哪件小事让你开始这样想？','听学生能否指向一个具体的时刻。'],
  [action,'动作细节','让读者从动作里寻找含义','这里有一个看得见的动作。可以先让读者描述自己看到了什么，再请学生解释选择这个细节的用意。','你想让读者从这个动作里读出什么？','如果只留一个动作，你会留下哪一个？','听动作、人物关系与读者感受之间的联系。'],
  [precise,'比较表达','开始考虑词语带给读者的感受','原文提到了表达效果。可以请学生把心里考虑过的两个词放回同一句中比较。','你在哪两个词之间犹豫过？分别读一遍，听起来有什么不同？','如果给不同的读者看，你会换一个词吗？','听学生用什么标准做选择。'],
  [search,'觉察困难','把写作时的困难写了出来','作者把寻找表达时的困难写进了文章。可以追问最难做的那个决定。','你记得自己卡在哪个词上吗？当时做了什么？','下次再遇到这个困难，你会先试哪一步？','听学生能否描述困难出现的时刻和用过的办法。'],
  [turn,'行文顺序','文中有一个值得停下来的转折点','顺序或转折提示了前后两部分的关系。可以请学生指出，读者在这里需要注意什么变化。','读到这里，读者对后面的事会有怎样的预期？','把这两处交换次序，故事还一样吗？','听学生怎样安排读者获得信息的先后。'],
  [view,'表达立场','从一句明确的看法出发','作者亮出了自己的立场。可以从这句话往回找，让他指出自己最有把握的一条依据。','如果有人持不同意见，你准备先讲哪件事说服他？','怎样的证据会让你改变看法？','听学生是否能给出具体理由，或说明立场的边界。'],
  [emotion,'感受与经历','从一个感受词进入故事','原文给出了一种感受或关系。请学生找一个片段，让读者也能感受到它。','不用这个词，你会写哪个瞬间，让读者自己体会？','如果换另一个人物来讲，他会怎样描述这一刻？','听情绪和具体经历是怎样联系起来的。']
 ]
 const decisions={expression:'我想到了一个特别的表达',change:'我改变了原来的想法',reason:'我补充了一个重要的理由',decline:'我没有接受 Iris 的某个建议',discover:'我发现了以前没注意到的问题',other:'其他'}
 function decisionsOf(state){
  return list(state.reports).flatMap((report,k)=>{
   const d=state.snapshots?.[k]?.decision
   if(!d||d.confirmed!==true||!Object.hasOwn(decisions,d.kind))return []
   return [{k,kind:d.kind,label:decisions[d.kind],reason:text(d.reason),report}]
  })
 }
 function quote(row,rx,source){
  if(!row)return null
  const m=rx?.exec(row.text),at=m?.index||0
  const length=row.text.length
  let start=length<=166?0:Math.max(0,Math.min(length-150,at-55))
  if(start>0){
   const boundary=row.text.lastIndexOf(' ',start)
   if(boundary>=start-18)start=boundary+1
  }
  let end=length<=166?length:Math.min(length,Math.max(start+150,at+(m?.[0].length||0)+28))
  if(end<length){
   const boundary=row.text.indexOf(' ',end)
   if(boundary>=end&&boundary<=end+18)end=boundary
  }
  const body=(start?'…':'')+row.text.slice(start,end)+(end<row.text.length?'…':'')
  return {body,mark:m?.[0]||'',source,number:row.n}
 }
 function findChange(before,after){
  if(!before||!after||norm(before)===norm(after))return null
  const left=sentences(before),right=sentences(after)
  const found=rx=>right.find(r=>rx.test(r.text))
  if(emotion.test(before)&&!action.test(before)&&found(action)){
   return {type:'动作细节',title:'后稿多了一个动作细节',line:'前稿直接点出了感受或关系。后稿里多了一个可以看见的动作，读者有机会从细节自己推想。',ask:'这个动作和前稿写的感受有什么联系吗？你希望读者从中看出什么？',alt:'如果去掉表示感受的词，只留这个动作，读者还能体会到什么？',listen:'听学生如何解释动作和感受的关系，或说明自己另有用意。',from:quote(left.find(r=>emotion.test(r.text)),emotion,'前稿'),to:quote(found(action),action,'本稿')}
  }
  for(const [rx,type,title,line,ask,alt,listen] of cues.slice(0,4)){
   const hit=found(rx)
   if(hit&&!rx.test(before))return {type,title,line:'本稿新增了 “'+rx.exec(hit.text)[0]+'”。'+line,ask,alt,listen,from:quote(left[Math.min(left.length-1,hit.n-1)],null,'前稿'),to:quote(hit,rx,'本稿')}
  }
  if(left.length===right.length){
   const delta=right.filter((r,i)=>norm(r.text)!==norm(left[i].text))
   if(delta.length===1){
    const r=delta[0],l=left[r.n-1],word=v=>v.match(/[a-z]+(?:['’-][a-z]+)*|[0-9]+|[^\s]/gi)||[]
    const a=word(l.text),b=word(r.text)
    let i=0,j=0
    while(i<a.length&&i<b.length&&a[i]===b[i])i++
    while(j<a.length-i&&j<b.length-i&&a.at(-1-j)===b.at(-1-j))j++
    const x=a.slice(i,a.length-j).join(' '),y=b.slice(i,b.length-j).join(' ')
    const short=v=>/^[a-z][-a-z’' ]{1,34}$/i.test(v)&&v.split(' ').length<5
    if(short(x)&&short(y)&&i+j>=2&&x.toLowerCase()!==y.toLowerCase()){
     return {type:'词句变化',title:'同一个位置，出现了两种说法',line:'前稿用 “'+x+'”，本稿用 “'+y+'”。只看改动，还无法确定学生想解决什么问题。',ask:'当时想修正语法，还是想表达另一层意思？可以讲讲吗？',alt:'如果给另一位读者看，你还会这样选吗？',listen:'听学生如何描述含义、语气或画面上的区别。',from:quote(l,new RegExp('\\b'+x+'\\b','i'),'前稿'),to:quote(r,new RegExp('\\b'+y+'\\b','i'),'本稿')}
    }
   }
  }
  return null
 }
 // A meeting point for two records. Never claim that a particular reply caused an edit.
 function compareEvidence(n){
  const {inquiries:{steps},decision,change,dimension,feature,trace}=n
  const last=type=>steps.findLast(t=>t.type===type)
  const q=last('challenge'),metaphor=steps.findLast(t=>t.label==='联想比喻')
  const row=(dimension,line,ask)=>({dimension,line,ask})
  if(decision?.kind==='decline'&&q)return row('批判与判断','对话第 '+q.turn+' 轮出现了质疑。完成时，学生也标记了自己没有采纳一条建议。可以问问这两次判断是否有关。','你保留了原来的哪一处？和 Iris 的提议相比，它让读者多看到了什么？')
  if(dimension==='联想与创造'&&metaphor&&feature)return row('联想与创造','第 '+metaphor.turn+' 轮谈到比喻，'+feature.source+'第 '+feature.number+' 句也出现了一个画面。可以请学生回忆这个画面是怎样来的。','这个画面是你一开始就想到的，还是讨论中慢慢变清楚的？')
  if(change&&q?.label==='寻找反例'&&change.type==='引入转折')return row('批判与判断','学生在第 '+q.turn+' 轮询问反例，后稿增加了转折句。可以让学生指出，这句话回应了谁的顾虑。','听完另一个立场，你的主张需要补充什么条件吗？')
  if(change&&last('intent')&&change.type==='动作细节')return row('思维发展','对话中提到了表达意图，后稿又增加了一个动作。让学生说说这个细节和原来的意图是否相符。','请同伴猜猜这个动作是什么意思，和你想表达的一样吗？')
  if(last('compare')&&change?.type==='词句变化')return row('批判与判断','对话中比较过不同说法，稿子里也有词句变化。两处是不是同一个选择，还需要听听学生的解释。','你是根据什么做决定的？把两种说法分别放回原文试试。')
  if(decision?.kind==='decline')return row('批判与判断','学生主动标记了一次没有采纳建议的经历。可以请他找出保留原文的位置，说明理由。','你和 Iris 的想法在哪一点上不同？你是怎么判断的？')
  if(decision?.kind==='change'&&change)return row('元认知','学生说自己改变了想法。请他对照前后两稿，指出哪一处最能说明这个变化。','回头看前稿，什么让你改变了原来的想法？')
  if(trace.some(t=>t.type==='keep'||t.type==='restore'))return row('批判与判断','学生有过保留或恢复原文的操作。还需要确认当时是在比较表达，还是有别的考虑。','挑一处你决定保留的写法，你希望它传达什么？')
  return null
 }
 function observe(state){
  const body=typeof state.draft==='string'?state.draft:''
  const active=Proof.attribution(state,body)
  const trace=Proof.trace?.(state)||[]
  const inquiries=Inquiry28.read(state)
  const decisions=decisionsOf(state)
  const chosen=decisions.at(-1)
  const decision=chosen&&chosen.k===state.reports.length-1&&chosen.report===body?chosen:null
  const source=active.known?active.source:body
  const first=text(state.initialText)||text(state.base)||text(state.versions?.[0])||source
  const isDraft=!!text(state.initialText)||!!text(state.base)||state.stage===1
  const isSame=norm(first)===norm(source)
  const initialLabel=isDraft?'初稿':isSame?'当前稿':'前稿'
  const currentLabel=active.known&&active.count?'校对前':isSame?initialLabel:'当前稿'
  const start=sentences(first),now=sentences(source)
  const original=rx=>start.find(r=>rx.test(r.text))
  const present=rx=>now.find(r=>rx.test(r.text))
  const evidence=[],add=(stage,title,sample,detail='')=>{if(sample)evidence.push({stage,title,sample,detail})}
  // Detect a change against the input of a verified manual edit, never a past proof pass.
  const versions=list(state.versions)
  const idx=versions.lastIndexOf(source)+1
  const base=state.manualFrom??(idx>0?state.manualEdits?.[idx]:undefined)
  const previous=Number.isInteger(base)&&base>0&&base<=versions.length?text(versions[base-1]):text(base)
  const mixed=trace.some(e=>['auto','adopt','restore','undoAll'].includes(e.type))||Object.keys(state.proofCredits||{}).length>0
  const change=findChange(previous||(!mixed?first:''),source)
  const nudge=inquiries.steps.findLast(x=>['challenge','compare','create','intent','link','self','reason'].includes(x.type))
  const info={inquiries,decision,decisions,trace,evidence,active,words:wordCount(body),change,initialLabel,first,source,body}
  const finish=(dimension,title,line,ask,alt,listen,art='garden')=>{
   const n={...info,dimension,title,line,ask,alt,listen,art}
   n.bridge=compareEvidence(n)
   if(n.bridge)n.alt=n.bridge.ask
   return n
  }
  const wet=original(water)||present(water)
  if(wet){
   const inFirst=!!original(water)
   const label=inFirst?initialLabel:currentLabel
   const target=water.exec(wet.text)[0]
   const choices=/\b(?:options|choices)\b/i.test(target)
   const quoteWater=quote(wet,water,label)
   if(choices&&inFirst){
    const early=original(search),goal=original(precise),manyRow=original(many)
    const points=[[early,search,'找不到合适的表达'],[goal,precise,'关注表达是否生动'],[manyRow,many,'发现选项太多也会为难']].filter(([r])=>r&&r.n<wet.n).sort((a,b)=>a[0].n-b[0].n)
    const used=new Set()
    for(const [row,rx,title] of points){
     if(used.has(row.n))continue
     used.add(row.n);add(initialLabel,title,quote(row,rx,initialLabel))
    }
    if(early&&early.n<wet.n&&manyRow&&manyRow.n>=early.n&&manyRow.n<=wet.n)info.extra={title:'从找不到词，到不知道怎么选',body:'开头写寻找合适的表达，后文又提到选项太多。这里可以追问，查到更多词以后，选择的标准是什么？'}
   }
   add(label,choices?'把选择的压力写成被水淹没':'用水的画面写出压力',quoteWater)
   info.feature=quoteWater
   const at=source.indexOf(wet.text)+wet.text.indexOf(target)
   const fixed=active.known&&source.includes(wet.text)&&active.changes.some(e=>e.start<at+target.length&&e.end>at&&/drowning in/i.test(e.after)&&/drown/i.test(e.before))
   const meaning=choices?'面对太多选项的压力':'难以招架的感受'
   return finish('联想与创造',choices?'把选项写成了能淹没人的水':'用“被淹没”写出压力',
    label+'里的 “'+target.split(' ')[0]+'” 让人联想到在水里挣扎。读者能从这个画面里感受到'+meaning+'。'+(fixed?'系统后来修正了搭配，比喻在校对前就有了。':''),
    '你怎么想到用水来写这种感受？换成 overwhelmed，读者脑海里的画面会有什么不同？',
    choices&&/\bfinals?\b/i.test(wet.text+' '+first)?'如果你只能留下两个词来写考前的心情，你会选哪两个来比较？为什么？':'如果把这个比喻再往下写一句，你会让读者看见什么？',
    '听学生能否比较两个表达带来的画面和语气，并说出自己更想保留哪一种。','sea')
  }
  const simile=original(image)||present(image)
  if(simile){
   const label=original(image)?initialLabel:currentLabel
   info.feature=quote(simile,image,label)
   add(label,'用熟悉的事物描写感受',info.feature)
   return finish('联想与创造','借一个画面，写出抽象的感受','文中出现了 “'+image.exec(simile.text)[0]+'”。可以请学生解释，两件事之间究竟哪里相像。','你最想借这个画面让读者感受到什么？','把这个比喻换成直接说明，读起来有哪里不同？','留意学生能否指出两个事物之间具体的相似点。','sea')
  }
  if(change){
   if(active.known&&active.count)change.to.source='校对前'
   info.feature=change.to
   add('前稿','对照原来的写法',change.from)
   add(change.to.source,change.title,change.to)
   return finish(change.type==='词句变化'?'两稿对照':change.type==='回看想法'?'元认知':'思维发展',change.title,change.line,change.ask,change.alt,change.listen)
  }
  if(nudge&&inquiries.steps.length>1){
   if(now.length)add(currentLabel,'回到稿件寻找对应写法',quote(now[0],null,currentLabel))
   return finish(['self'].includes(nudge.type)?'元认知':nudge.type==='create'?'联想与创造':'批判与判断',nudge.label,inquiries.summary,inquiries.question||'回到文章里，哪一句最能看出你的决定？','Iris 给出的想法，哪一处你没有照做？为什么？','留意学生怎样用自己的目标解释选择。')
  }
  if(decision?.reason){
   if(now.length)add(currentLabel,'对照这次提交的文字',quote(now[0],null,currentLabel))
   return finish(decision.kind==='decline'?'批判与判断':'元认知','学生给自己的选择写下了理由',decision.label+'。可以请学生对照文中的句子，讲讲这个决定是怎么做出的。','你能指给我看，这个决定改变了文中的哪一处吗？','如果再写一次，你还会做同样的选择吗？','听学生提供的依据，以及他想达到的效果。')
  }
  for(const [rx,type,title,line,ask,alt,listen] of cues){
   const row=present(rx)
   if(!row)continue
   info.feature=quote(row,rx,currentLabel)
   const priorRow=now[row.n-2]
   if(priorRow)add(currentLabel,'先读前一句',quote(priorRow,null,currentLabel))
   add(currentLabel,type,info.feature)
   if(!priorRow&&now[1])add(currentLabel,'再读下一句',quote(now[1],null,currentLabel))
   return finish([reason,contrast,example,turn].includes(rx)?'逻辑与推理':[sense,search].includes(rx)?'元认知':[emotion,action].includes(rx)?'联想与创造':'批判与判断',title,line,ask,alt,listen)
  }
  if(inquiries.count)return finish('构思线索',inquiries.steps.at(-1).label,inquiries.summary,inquiries.question||'这次讨论让你想写下哪一件事？','你想先试哪种写法？','听学生怎样把对话里的问题转化为自己的决定。')
  if(now.length){
   info.feature=quote(now[0],null,currentLabel)
   add(currentLabel,'文章的起点',info.feature)
   if(now.length>1)add(currentLabel,'读到结尾',quote(now.at(-1),null,currentLabel))
   return finish('一起细读',now.length>1?'把开头和结尾放在一起读':'从学生写下的第一句谈起','这次先保留原文。可以请学生说说自己最在意的一处，再结合下一稿观察。','你最不愿删掉哪几个词？它们让读者知道了什么？','如果只再写一句，你会写什么？','听学生指明一处具体表达，并说出保留它的理由。')
  }
  return {...finish('等待记录','先从一句话开始','学生写下想法、提出问题或留下初稿后，这里会显示可供讨论的线索。','你最想让读者记住哪一刻？','如果先写一句，你最想写什么？','给学生时间想一想，再请他讲一件小事。'),empty:true}
 }
 return {observe,clip,wordCount}
})()
