// A local practice rubric for the submitted text only. Never infer effort, authorship or ability.
window.BookGrade=(()=>{
 'use strict'
 const names=['内容','逻辑','语法','表达']
 const tokens=t=>t.toLowerCase().replaceAll('’',"'").match(/[a-z]+(?:['-][a-z]+)*/g)||[]
 const label=t=>{
  const words=String(t).replace(/\s+/g,' ').trim().replace(/[.?!。！？]+$/,'').split(' ')
  const part=words.slice(0,5).join(' ').slice(0,39)
  return '“'+part+(words.length>5||words.slice(0,5).join(' ').length>39?'…':'')+'”'
 }
 const sequence=/\b(?:when|after|before|until|while|then|finally|suddenly|first|later|next|one day|yesterday|last (?:night|week|month|year)|at first|in the end)\b/i
 const link=/\b(?:because|although|but|yet|so|since|instead|however|therefore|thus|though|unless|if|for (?:example|instance)|as a result|that is why|which means|this shows)\b/i
 const topic=/\b(?:ai|artificial intelligence|chatgpt|chatbots?|language models?|copilot|gemini|generative tools?)\b/i
 const task=/\b(?:homeworks?|assignments?|schoolwork|essays?|drafts?|class|students?|teachers?|pupils?|exercises?|learning|learn|math|problems?|studying|study|writing|projects?)\b/i
 const claim=/\b(?:should|shouldn't|must|ought to|i (?:think|believe|prefer|agree|disagree|oppose|support)|in my (?:view|opinion)|allowed|banned|can help)\b/i
 const particular=/\b(?:my|her|his|their|our|under|behind|near|beside|between|through|into|inside|outside|at the|on the|in the|with a|one|two|three|red|blue|cold|hot|quiet|sweet|small|slowly|suddenly|for example|for instance)\b|\d+/i
 const action=/\b(?:[a-z]{3,}ed|ate|saw|sat|left|lost|ran|wrote|went|made|spoke|heard|broke|found|took|felt|kept|read|gave|put|sang|came|got|told|thought|brought|knew|held|drew|flew|learnt|met|won|began|cut|hid|stood|fell|became|said|rode|bought|grew|slept|cried|swam|caught|chose|threw|taught|woke|baked|rides?|sees?|plays?|writes?|starts?|tries|makes?|shows?|looks?|checks?|finds?|gives?|saves?|takes?|helps?|teaches|shares?|reads?|learns?|runs?|draws?|offers?|practices?|grows?|opens?|closes?|tastes?|smells?|walks?|sings?|swims?|smiles?|flies)\b/i
 const verb=/\b(?:am|is|are|was|were|can|could|will|would|should|must|has|have|had|do|does|did|may|might|need|cannot|[a-z]+n't|loves?|likes?|go|goes|eat|drink|try|laugh|cry|dream|dance|write|feel|see|think|want|hope|fly|study|work|care|listen|swim|disagree|agree|use|believe|sleep|enjoy|miss|live|speak|bark|shine|bloom|jump|fall|stop|cook|paint|ride|smile|think|walk|plan|draw|rain|snow|skate|talk|build|bake|travel|laugh|watch|carry|get|give|tell|dance|check|learn|teach|win|sing|wait|leave|climb|support|matter|happen)s?\b/i
 const caps=(a,b)=>a.map((n,i)=>Math.min(n,b[i]))
 const letter=/[a-z]/i
 function clause(a){
  if(a.length<2)return false
  if(/^(?:i|we|he|she|it|they|you|that|there|what)'(?:s|m|re|ve|ll|d)$/.test(a[0]))return true
  // A finite verb or a familiar action after a possible subject. This is evidence, not a parser.
  return a.some((word,i)=>{
   if(!i||/^(?:a|an|the|to|of|and|but|for|in|at|on|or|from|with|my|her|his|our|your|its)$/.test(a[i-1]))return false
   if(i===a.length-1&&/^(?:am|is|are|has|have|had|was|were|will|would|should|can|must|could)$/.test(word))return false
   return word.length>1&&(verb.test(word)||action.test(word)||/^(?:[a-z]{3,}(?:ies|ches|shes|zes|xes))$/.test(word))
  })||a.length>=3&&/^(?:i|he|she|it|we|they|you)$/.test(a[0])&&/^[a-z]{3,}$/.test(a[1])&&a.slice(2).some(x=>/^(?:the|in|to|at|my|you|him|her|them|an?|with|on|our|for|his|your)$/.test(x))
 }
 function score(value,free=false){
  const text=String(value??'')
  const lines=DraftLanguage.sentences(text).map((s,index)=>{
   const words=tokens(s.text.replace(/https?:\/\/\S+|www\.\S+|<[^>\n]*>|\S+@\S+/gi,' '))
   return {...s,index,words,key:words.join(' '),clause:clause(words)}
  }).filter(s=>s.words.length)
  const tips=[]
  function tip(title,body,line){
   if(tips.length===3||tips.some(t=>t.title===title))return
   tips.push({title,body,...(line?{index:line.index}:{})})
  }
  function result(points,summary,focus){
   const rows=names.map((name,i)=>({name,points:points?Math.max(0,Math.min(5,points[i])):0}))
   const total=points?rows.reduce((a,r)=>a+r.points,0):null
   return {source:'本地规则',total,rows,tips,summary,focus}
  }
  const seen=new Set(),unique=[],valid=[]
  let repeat
  for(const line of lines){
   if(seen.has(line.key)){repeat??=line;continue}
   seen.add(line.key);unique.push(line)
   if(line.clause)valid.push(line)
  }
  const all=unique.flatMap(x=>x.words)
  const vocab=new Set(all).size
  const first=valid[0],last=valid.at(-1)
  if(!first||vocab<2){
   if(lines.length&&vocab>=2)tip('把词连成句子','从'+label(lines[0].text)+'里选一个人或事物，写清发生了什么。',lines[0])
   else tip('先写一句英文','写出谁做了什么，再加上时间或地点。')
   return result(null,'可判断的英文句子还不够，暂不计分。','先写一个完整的英文句子。')
  }

  // Limit the evidence to distinct English sentences and penalize unusually repetitive passages.
  const body=valid.map(x=>x.text).join('\n'),count=valid.length
  const wc=valid.reduce((n,x)=>n+x.words.length,0)
  const repeatedWords=all.length>=10&&vocab<=Math.max(4,Math.sqrt(all.length))||/\b([a-z]+)(?: \1){3}\b/.test(all.join(' '))
  const repeated=!!repeat||repeatedWords
  const mixed=/[\u3400-\u9fff]/.test(text)
  const hasDetail=valid.some(x=>particular.test(x.text))
  const hasAction=valid.some(x=>action.test(x.text))
  const hasLink=valid.some(x=>link.test(x.text)),hasTime=valid.some(x=>sequence.test(x.text))
  const starts=new Set(valid.map(x=>x.words[0])).size
  const form=/[.!?]["”')\]]*$/.test(last.text)
  const hasTopic=topic.test(body),hasTask=task.test(body)
  const hasClaim=valid.some(x=>claim.test(x.text)&&!/[?？]$/.test(x.text))
  const assigned=!free&&typeof assess==='function'?assess(body):null
  const aligned=assigned?.total!=null&&hasTopic
  const evidence=valid.find(x=>particular.test(x.text)||sequence.test(x.text))
  const old=assigned?.rows
  const proof=window.LocalProof?.scan(text)||[]
  const issue=proof.find(e=>letter.test(text.slice(e.start,e.end)+e.replacement))
  const flags=new Set(proof.map(x=>x.kind))
  for(const h of assigned?.hits||[])flags.add(h.title)
  // Look for developed details and a connection between the ending and an earlier idea.
  const actions=valid.filter(x=>action.test(x.text))
  const anchor=/^(?:there|their|about|where|that|would|could|should|every|again|after|before|because|which|these|those|first|never|really|sometimes|other|through|think|then|still|always|something|little|beautiful|yesterday)$/
  const earlier=new Set(valid.slice(0,-1).flatMap(x=>x.words).filter(x=>x.length>=4&&!anchor.test(x)))
  const closure=last.words.some(x=>earlier.has(x))||/\b(?:finally|in the end|from then on|i (?:learned|understood|realized|decided|now)|ever since|this (?:shows|means|explains|taught)|as a result|that is why|therefore)\b/i.test(last.text)
  const problemKinds=flags.size+Math.floor(Math.max(0,proof.length-flags.size)/3)
  const content=1+Number(count>=2)+Number(hasAction)+Number(hasDetail)+Number(count>=4&&actions.length>=2&&vocab>=20)
  const logic=1+Number(count>=2)+Number(hasLink||hasTime)+Number(hasLink&&hasTime||count>=4&&starts>=3)+Number(count>=3&&closure)
  const lengths=valid.map(x=>x.words.length)
  const varied=lengths.some(n=>n>=10)&&lengths.some(n=>n<=7)
  const expression=Number(form)+Number(!repeated)+Number(starts>=2)+Number(vocab>=12)+Number(vocab>=24&&hasAction&&varied)
  let pts=[content,logic,5,expression]
  if(!free){
   pts[0]=aligned?old[0].points:Number(hasTopic&&hasTask)+2*Number(hasClaim&&hasTopic)+Number(!!evidence&&hasTopic)
   pts[1]=aligned?old[1].points:Math.min(hasTopic?3:1,logic)
   if(aligned)pts[3]=old[3].points
  }
  let cap=[5,5,5,5]
  if(wc<6)cap=[2,1,3,2]
  else if(wc<12||count===1)cap=[3,2,4,3]
  else if(count===2||wc<22)cap=[4,3,5,4]
  if(repeated||unique.length>count*2)cap=caps(cap,[3,3,4,3])
  if(repeatedWords||unique.length*2<lines.length||unique.length>=count*4)cap=caps(cap,[1,1,2,1])
  pts=caps(pts,cap)
  pts[2]=Math.max(0,cap[2]-problemKinds)

  if(repeat)tip('让下一句带来新信息','这句和前面重复了。保留一次，再写一个不同的动作或结果。',repeat)
  else if(repeatedWords)tip('检查重复用词','把反复出现的词圈出来，删掉多余的，再补一句具体的经历。')
  if(!free){
   if(!hasTopic||!hasTask)tip('回应题目','选一项作业，写清你让 AI 做哪一步，哪一步自己做。',first)
   else if(!hasClaim&&!assigned?.stance)tip('说清立场','读完'+label(first.text)+'，读者能看出你赞成哪种做法吗？写下判断。',first)
   else if(!assigned?.example)tip('用经历检验观点','选一次作业，交代你拿到建议后做了什么，再说明结果。',last)
   else if(pts[1]<4)tip('把例子和结论连起来','在例子后写一句，说明结果为什么能支持你的判断。',last)
  }
  if(issue){
   const line=lines.find(x=>x.start<=issue.start&&x.end>issue.start)
   const before=text.slice(issue.start,issue.end)
   tip('核对'+issue.kind,'把“'+before+'”换成“'+issue.replacement+'”试读，结合上下文决定用哪种。',line)
  }else if(assigned?.hits?.length){
   const h=assigned.hits[0]
   tip('核对'+h.title,'对照“'+h.a+'”和“'+h.b+'”，读完整句后再决定是否改动。',valid.find(x=>x.text.includes(h.a)))
  }
  if(free&&!repeated){
   if(count===1)tip('再往下写一步','接着'+label(first.text)+'写下一个动作，或举例说明。',first)
   else if(!hasLink&&!hasTime)tip('让两句话接得更紧','从'+label(first.text)+'到下一句，补出原因或先后顺序。',first)
   else if(/\b(?:it|this|that) (?:was|is|felt|seems?)\b/i.test(last.text))
    tip('写活结尾','在'+label(last.text)+'前补一个动作，让读者自己体会这份感受。',last)
   else if(!hasDetail)tip('补一个看得见的细节','重读'+label(first.text)+'，加一个具体的时间、地点或动作。',first)
  }
  const long=valid.find(x=>x.words.length>30)
  if(!form)tip('检查句末标点','朗读最后一句，按语气补上英文句号、问号或感叹号。',last)
  else if(long)tip('读出停顿','从'+label(long.text)+'开始读，找出意思转折处，试试拆成两句。',long)
  else if(starts===1&&count>=3)tip('变化句首','选一句以“'+first.words[0]+'”开头的话，试试先写时间或地点。',valid[1])
  if(count>=2&&!repeated){
   // A reason, a change of direction or a sequence deserves a different follow-up.
   const relation=valid.find(x=>link.test(x.text))
   const hinge=relation?.text.match(link)?.[0]
   if(hinge&&!tips.some(t=>t.title.includes('例子')||t.title.includes('经历'))){
    const action=/^(?:so|because|since|therefore|thus|as a result|that is why)$/i.test(hinge)?
     '前后，原因能解释结果吗？试着补出中间一步。':
     /^(?:yet|but|instead|though|although|however)$/i.test(hinge)?
     '前后，哪两点形成了对比？把差别写得更清楚。':
     '所在的句子，试着说清它与前一句的关系。'
    tip('梳理句意','读读“'+hinge+'”'+action,relation)
   }
   // A word from the actual text, chosen outside the other tips when possible.
   const unused=valid.filter(x=>!tips.some(t=>t.index===x.index))
   const concrete=/^(?:cake|bread|apples?|chocolate|music|rain|river|light|kite|snow|flowers?|trees?|birds?|books?|voice|wind|ball|bikes?|camera|water|phone|photos?|hints?|answers?|evidence|essay|draft|feedback|sources?)$/
   const line=unused.find(x=>/\b(?:one|two|three|part|piece|slice|cup|glass|bowl|pair|kind|type|bit|little|lot) of\b/i.test(x.text)&&x.words.some(y=>concrete.test(y)))||unused.find(x=>x.words.some(y=>concrete.test(y)))||unused.find(x=>x.words.some(t=>earlier.has(t)))||first
   const word=line.words.filter(t=>concrete.test(t)).at(-1)||line.words.find(t=>earlier.has(t))
   if(word)tip('词语联想','从“'+word+'”联想两个相关词，选一个让原句更具体。',line)
   if(!tips.some(t=>t.title.includes('结尾')))tip('回看结尾','把'+label(last.text)+'和开头放在一起读。结尾能呼应哪个细节？',last)
   if(tips.length<3&&free&&actions.length&&!tips.some(t=>/细节|写活结尾/.test(t.title))){
    const moment=actions.find(t=>t!==last)||first
    tip('放慢一刻','从'+label(moment.text)+'里挑一个动作，拆成两个镜头试写。',moment)
   }
   if(tips.length<3&&free&&!tips.some(t=>/读出停顿|变化句首/.test(t.title))){
    tip('试试朗读','读到'+label(first.text)+'时停一下，前后两句一长一短会更自然吗？',first)
   }
  }
  if(!tips.length)tip('回看开头','读读'+label(first.text)+'，再写一句具体的例子。',first)
  const note=(mixed?'仅看英文部分。':'')+(repeated?'重复内容不增加分数。':count===1?'单句只能提供部分依据。':'')
  return result(pts,note+'本地规则练习分，内容和逻辑仍需人工判断。',tips[0].title)
 }
 function cancel(){pendingGrade=null}
 return {score,cancel}
})()
