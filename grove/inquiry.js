// Inspect the current writing session in memory. Never return text from either speaker.
window.Inquiry28 = (() => {
 'use strict'
 const clean=v=>typeof v==='string'?v.slice(0,2400).trim().replace(/\s+/g,' '):''
 const stages=['构思','初稿','修订','完成']
 const control=/^(?:给我一点提示|换个角度想|联系自己的经历|联系题目|回到课堂题目|回到图片|从一次经历切入|从观点切入|还没想好|拓展思路|检查逻辑|检查语法|推敲表达|是否切题|整段建议|比较两稿|请 Iris 读.*|看看第.+句|检查例子能否支持结论|反过来质疑我的观点|还有哪里需要修改|重新检查|给我一点结尾提示|还有别的建议吗|最后一句(?:里 \S+ 这个词|用词)自然吗)[。?？!！]*$/
 function student(t,prev){
  const q=clean(t?.q)
  if(!/[\p{L}]/u.test(q)||t.action||t.d||t.auto||t.automatic||t.system||t.choice||t.suggested||t.trigger==='auto')return ''
  if(t.role&&!['user','learner','student'].includes(t.role))return ''
  if(t.origin&&t.origin!=='typed')return ''
  if(/^(?:外部导入|系统|词典|字典|dictionary|lookup|suggestion|system|tool)$/i.test(clean(t.source)))return ''
  // Some typed requests also trigger coaching (guide=true). Only trust that flag for old logs.
  if(!t.origin&&(t.guide||control.test(q)||[prev?.next,prev?.choices].some(xs=>Array.isArray(xs)&&xs.includes(q))))return ''
  if(/^(?:好[的吧]?|嗯+|知道了|明白了|我懂了|谢谢你?|你好|ok(?:ay)?|thanks?|thank you|hello|hi|yes|no|got it)[ !！?？。.]*$/i.test(q))return ''
  return q
 }
 // Use only Iris's own response for a small, independent description of its form.
 // Revision 'a' also contains excerpts of student writing, so prefer the dedicated fields.
 function iris(t){
  const a=clean(t.question)||clean(t.note)||(t.stage===2?'':clean(t.a))
  const body=a.replace(/「[^」]*」|“[^”]*”|"[^"]*"/g,'')
  if(/[?？]$/.test(body))return '提出追问'
  if(/例如|比如|举个例子|\bfor (?:example|instance)\b/i.test(body))return '给出例子'
  if(/建议你|可以试试|不妨|试着|\b(?:you could|try using)\b/i.test(body))return '提出建议'
  return ''
 }
 const vocab=/语境|词语|单词|词汇|用词|措辞|这[两个]?词|选词|哪个词|词义|搭配|短语|说法|怎么说|怎么译|翻译|英文怎么|英语怎么|怎么用|用英语|用英文|怎样说|如何表达|怎么表达|什么意思|(?:选|用|推荐)\s*(?!ai\b)[a-z]+|地道|\b(?:words?|wording|phrases?|vocabulary|mean(?:s|ing)?|synonyms?|translate|in english|context)\b/i
 const grammar=/语法|时态|过去式|主谓|单复数|拼写|标点|冠词|介词|从句|\b(?:grammar|tense|past form|spelling|punctuation|preposition)\b/i
 const argument=/论据|论点|理由|原因|根据|依据|证据|结论|因果|导致|说服|证明|论证|逻辑|\b(?:evidence|reasoning|reasons?|cause[sd]?|effect|conclusion|argument|support|convinc\w*)\b/i
 const structure=/结构|段落|开头|开篇|结尾|收尾|提纲|大纲|先写|顺序|过渡|衔接|\b(?:outline|paragraph|structure|transition|opening|ending|introduction)\b/i
 const metaphor=/比喻|隐喻|比作|比成|就像|像.{1,24}(?:一样|似的)|\b(?:metaphor\w*|simile|figurative\w*|feels? like)\b/i
 const reader=/读者|读的人|看的人|\b(?:readers?|audience)\b/i
 const context=/语境|场合|情境|上下文|这[个种]情况|这句话里|这句里|这里用|洪水|\b(?:context|situation|in this sentence)\b/i
 const paired=/\b[a-z]+\s*(?:还是|和|与|跟|或(?:者)?|\/|\bvs\.?\s+)\s*[a-z]+\b/i
 const choice=/区别|有什么不同|有何不同|差别|差异|哪个更|哪一个更|哪种更|哪[个种]好|哪[个种]合适|对比|比较一下|还是用|哪个好用|\b(?:versus|vs|differ\w*|compare|which (?:one|word|is|sounds|fits)|instead of)\b/i
 const asks=/[？?]|(?:吗|呢|嘛)[。！!]*$|怎么|如何|为何|为什么|怎样|什么|哪[个种些里一]|能否|能不能|有没有|要不要|是否|是不是|想问|想知道|可不可以|^(?:请|帮我|给我|解释|比较|检查|看看|教我)|^(?:why|what|how|when|where|which|can|could|should|is|are|do|does|please|help|check|explain|compare)\b/i
 const why=/为什么|为何|凭什么|什么原因|什么导致|什么造成|理由是什么|原因是啥|\bwhy\b|\bwhat (?:causes?|makes|leads? to)\b/i
 const doubt=/你确定|我不太相信|你说的.{1,24}对吗|你.{0,14}选.{0,18}不太合适|真(?:的|是).{0,18}[吗么？?]|真的对|不太对|不对吧|说错|不(?:太)?合适(?:吧|啊|[。！!?？]|$)|靠谱吗|我(?:有点)?怀疑|不认同|不同意|我不信|不准确|质疑|反驳|反例|反方|核实|查证|怎么证明|有(?:什么)?依据|\b(?:are you sure|really (?:right|correct)|i (?:doubt|disagree|don[’']t think (?:you|that|this)|am not convinced)|that sounds wrong|verify|counterargument|counterexample|challenge my|how do you know)\b/i
 const plans=/我(?:想|要|打算|准备|计划|决定|会)(?:先|从|用|把|在|写|改|加|讲|删|留|试)|先写.{1,48}(?:再|然后)|\bi (?:plan to|will|intend to|want to|am going to|'?ll) (?:start|begin|write|use|end|add|change|put|cut|keep|describe|show)|\bi['’]ll (?:start|write|end|add|use)\b/i
 const creates=/我(?:试着|试试|写成|写了|改成|改为|改了|的版本|自己写|这样写|这么写|这样改|造了)|这样写可以吗|\bi (?:wrote|rewrote|changed|tried writing)|\bmy (?:own )?(?:version|sentence|draft)\b/i
 const opinion=/我(?:认为|觉得|相信|倾向|选择|更想|更喜欢|更愿意|的观点|的看法|的理由|发现|意识到|选|决定)|\bi (?:think|believe|prefer|choose|chose|realized?|noticed)|\bin my opinion\b/i
 const reason=/因为|所以|因此|原因是|理由是|\b(?:because|therefore|as a result|that is why)\b/i
 const relation=/联系|关联|关系|连起来|联系起来|连接|引出|呼应|衔接|过渡|\b(?:connect\w*|link\w*|relate[ds]?|relationship|tie .{1,30} to)\b/i

 function identify(q,last){
  const ask=asks.test(q)||why.test(q),view=opinion.test(q),plan=plans.test(q)
  const pair=paired.test(q)&&!/(?:\bai\b|观点|结构|方案|人物|情节|主题|方式|方法|原因|故事|比较两稿)/i.test(q)
  const word=vocab.test(q)||pair&&(choice.test(q)||/还是|\//.test(q))
  const hasReader=reader.test(q),image=metaphor.test(q)
  const follow=/^(?:那|但|可是|所以|那又)?(?:为什么|为何|你确定|真的吗|凭什么|为什么不行|why(?: not)?|are you sure|how so|really)(?:呢|吗|呀|啊)?[ ?？。!！.]*$/i.test(q)
  const topic=grammar.test(q)?'语法与拼写':image?'比喻与联想':word?'词语选择':argument.test(q)?'理由与证据':
   structure.test(q)?'篇章结构':hasReader?'读者感受':/场景|情节|人物|细节|动作|经历|\b(?:scene|detail|character|story)\b/i.test(q)?'叙事细节':
   /观点|看法|主题|题目|\b(?:opinion|topic|claim)\b/i.test(q)?'观点与主题':follow&&last?last.topic:'写作思路'
  const step=(type,label,evidence,focus=topic)=>({type,label,evidence,topic:focus})
  if(doubt.test(q)||/^(?:真的吗|really)[?？!！.。]*$/i.test(q)){
   if(/反驳|反方|反例|质疑我的|counterargument|counterexample|challenge my/i.test(q)&&ask)
    return step('challenge','寻找反例','请对方从不同立场检视一个观点。','理由与证据')
   return step('challenge','提出质疑',topic==='词语选择'?'对用词是否恰当提出疑问。':'对一种说法提出异议或要求核实。')
  }
  if(hasReader){
   if(/我(?:想|希望|要|怕|担心).{0,15}(?:读者|读的人|看的人)|\bi (?:want|hope|wish|worry)\b/i.test(q)&&!/[?？]$/.test(q))
    return step('intent','考虑读者','说明自己在意读者会怎样理解这段话。','读者感受')
   if(ask)return step('intent','考虑读者','提出与读者感受或理解有关的问题。','读者感受')
  }
  if(image&&/什么意思|是什么|what is (?:a )?(?:metaphor|simile)/i.test(q))return step('information','了解比喻','询问比喻的含义。')
  if(image&&(ask||view||plan||/比作|比成|就像|一样|我想|我会|像是|\b(?:like a|feels? like|my metaphor)\b/i.test(q)))
   return step('link','联想比喻',ask?'询问能否用一个形象来表达另一层意思。':'尝试用一个形象来说明自己的意思。')
  if(why.test(q))
   return step('reason','追问原因',topic==='词语选择'?'追问这样选词的理由。':follow&&last?'接着上一轮，单独追问理由。':'询问某种说法或现象背后的原因。',topic==='写作思路'?'理由与证据':topic)
  if((choice.test(q)||paired.test(q)&&/(?:还是|vs|\/)/i.test(q)||/\bor\b/i.test(q)&&/\b(?:should i|which|use|say|write)\b/i.test(q))&&(ask||paired.test(q)||view||/^比较|^compare/i.test(q))){
   const words=word||/表达|用法|自然|说法|\b(?:say|use|natural)\b/i.test(q)
   return step('compare',words?'比较表达':'比较方案',words?'对照不同说法的含义或适用情境。':'把不同选择放在一起，讨论它们的差别。',words?'词语选择':topic)
  }
  if(relation.test(q)&&(ask||view||plan||/我想到|让我想起|reminds me/i.test(q)))
   return step('link','联系想法',ask?'询问两部分内容之间有什么联系。':'指出两部分内容之间的联系。')
  if(creates.test(q))return step('create','尝试改写',ask?'提出自己的写法，请对方一起查看。':'提到自己写下或修改的表达。')
  if((view||plan||/^因为|^because\b/i.test(q))&&reason.test(q)&&!ask)
   return step('self','说明理由','在自己的陈述中说明原因或结果。',topic==='写作思路'?'理由与证据':topic)
  if(!ask&&/我想表达|我想强调|我的意思|我希望|\bi (?:want to (?:convey|emphasize|express)|mean to say)\b/i.test(q))
   return step('intent','说明意图','说明自己想传达的意思。')
  if(plan&&!ask)return step('plan','安排写法',structure.test(q)?'说出准备怎样安排文章内容。':'说出自己准备写什么或怎样写。')
  if(view&&!ask)return step('self','表达判断','说出自己的看法或倾向。')
  if(!ask)return null
  if(context.test(q)&&word)return step('information','核对语境','询问某个说法在具体情境中的用法。')
  if(argument.test(q))return step('reason','探讨依据','就原因、证据或推理提出问题。')
  if(structure.test(q))return step('information','询问结构','询问怎样安排文章内容。')
  if(grammar.test(q))return step('information','核对语言','询问语法、拼写或标点的用法。')
  if(word)return step('information','询问表达','询问词义、译法或用法。')
  if(topic==='叙事细节')return step('information','讨论细节','就人物、情节或描写提出问题。')
  if(topic==='观点与主题')return step('information','讨论主题','就题目或观点提出问题。')
  return step('other','提出问题','有提问或请求，具体关注点有待确认。')
 }

 const prompts={
  compare:'把两种选择分别试一遍，哪一种更合适？你用什么来判断？',
  reason:'你会用哪个例子检验这个解释？这个例子能说明什么？',
  challenge:'你对哪一点还有疑问？什么证据能帮你判断？',
  intent:'你最想让读者读出什么？文中哪一个细节能传达这个意思？',
  link:'这两件事在哪一点上相似或相关？你准备怎样写出这层联系？',
  create:'把自己的写法读一遍，哪一点最贴近你的原意？',
  plan:'你准备先写哪一句？为什么从这里开始？',
  self:'你能说说做出这个判断时，考虑了哪些细节吗？',
  information:'得到回应后，你想先试哪一种写法？怎样判断它是否合适？',
  other:'你刚才最想弄清什么？可以指给我看吗？'
 }
 function read(state){
  const steps=[],log=Array.isArray(state?.log)?state.log:[]
  log.forEach((t,i)=>{
   const prev=log[i-1],q=student(t,prev)
   if(!q)return
   const last=steps.at(-1)
   const linked=last&&last.turn===i&&t.stage===prev?.stage&&t.topic===prev?.topic
   const step=identify(q,linked?last:null)
   if(step)steps.push({...step,turn:i+1,stage:Number.isInteger(t.stage)&&stages[t.stage]||'写作',iris:iris(t)})
  })
  const known=steps.filter(x=>x.type!=='other'),first=known[0],last=known.at(-1)
  const middle=known.find(x=>x.label!==first.label&&x.label!==last.label)
  const summary=!first?(steps.length?'有提问记录，具体关注点还需向学生确认。':'暂时没有可辨认的提问或自主陈述。'):
    first===last?last.evidence:known.every(x=>x.label===first.label)?'对话中多次出现「'+first.label+'」。':
    '先是「'+first.label+'」，'+(middle?'中间有「'+middle.label+'」，':'')+'后来是「'+last.label+'」。'
  const question=last?.topic==='词语选择'&&last.type==='compare'?'把两种说法分别放回原句，读者会有什么不同的感受？':
    prompts[(last||steps.at(-1))?.type]||'写这篇文章时，你最想先弄清哪个问题？'
  return {count:steps.length,steps,summary,question}
 }
 return {read}
})()
