/* Local, suggestion-only English checks. Offsets refer to the original JS string. */
;(function (host) {
  'use strict'
  const typos = new Map(Object.entries({
    teh:'the', thier:'their', freind:'friend', freinds:'friends', frend:'friend',
    firend:'friend', frist:'first', becuase:'because', becasue:'because', beacuse:'because',
    becouse:'because', becaus:'because', beacause:'because', befor:'before',
    realy:'really', relly:'really', reallly:'really', verry:'very', intresting:'interesting',
    intersting:'interesting', intrested:'interested', diffrent:'different', diffent:'different',
    diffrence:'difference', importent:'important', improtant:'important', speical:'special',
    beatiful:'beautiful', beautifull:'beautiful', beutiful:'beautiful', beautful:'beautiful',
    usefull:'useful', helpfull:'helpful', wonderfull:'wonderful', carefull:'careful',
    alotof:'a lot of', alway:'always', usualy:'usually', finaly:'finally', especialy:'especially',
    sucess:'success', succesful:'successful', sucessful:'successful', happend:'happened',
    writting:'writing', writeing:'writing', runing:'running', swiming:'swimming',
    recieve:'receive', recieved:'received', beleive:'believe', belive:'believe',
    achive:'achieve', acheive:'achieve', enviroment:'environment', langauge:'language',
    goverment:'government', knowlege:'knowledge', tommorow:'tomorrow', tomorow:'tomorrow',
    yeaterday:'yesterday', yesturday:'yesterday', yestarday:'yesterday', togather:'together',
    scool:'school', shcool:'school', schol:'school', homwork:'homework', homewrok:'homework',
    studing:'studying', studnet:'student', studnets:'students', lerning:'learning',
    peaple:'people', poeple:'people', pepole:'people', famliy:'family', familly:'family',
    bascketball:'basketball', baskeball:'basketball', basketbal:'basketball', footbal:'football',
    playying:'playing', libary:'library', libray:'library', excercise:'exercise',
    anser:'answer', answear:'answer', exmaple:'example', exampel:'example', problam:'problem',
    quesiton:'question', qustion:'question', opionion:'opinion', opinon:'opinion',
    experiance:'experience', expereince:'experience', happyness:'happiness', excieted:'excited',
    definetely:'definitely', definately:'definitely', embarassed:'embarrassed',
    rember:'remember', woud:'would', coud:'could', shoud:'should', cna:'can',
    wiht:'with', wih:'with', taht:'that', whith:'with', whta:'what', tihs:'this',
    anothor:'another', somthing:'something', somethink:'something', althought:'although',
    alreay:'already', unfortunatly:'unfortunately', menas:'means', diffficult:'difficult'
  }))
  const verbs = new Map()
  const third = new Map()
  // Only frequent, unambiguous classroom verbs. Keep irregular forms explicit.
  for (const entry of (
    'go:went:goes come:came do:did:does have:had:has get:got give:gave make:made '+
    'take:took find:found tell:told say:said meet:met write:wrote draw:drew learn:learned '+
    'eat:ate drink:drank think:thought buy:bought bring:brought see:saw feel:felt '+
    'know:knew swim:swam run:ran sleep:slept ride:rode drive:drove hear:heard '+
    'sing:sang speak:spoke spend:spent leave:left forget:forgot teach:taught:teaches '+
    'win:won lose:lost choose:chose understand:understood begin:began sit:sat build:built '+
    'like:liked love:loved live:lived enjoy:enjoyed play:played help:helped work:worked '+
    'walk:walked watch:watched:watches use:used want:wanted need:needed hope:hoped '+
    'study:studied:studies try:tried:tries fly:flew:flies worry:worried:worries '+
    'finish:finished:finishes wash:washed:washes visit:visited talk:talked listen:listened '+
    'practice:practiced decide:decided open:opened climb:climbed stop:stopped '+
    'ask:asked share:shared start:started prefer:preferred read:read keep:kept '+
    'remember:remembered believe:believed happen:happened change:changed arrive:arrived '+
    'wait:waited allow:allowed plan:planned save:saved explain:explained agree:agreed'
  ).split(' ')) {
    const [base,past,three=base+'s'] = entry.split(':')
    verbs.set(base,{base,past,three})
    third.set(three,base)
  }
  const nounSubjects = new Set(('brother sister mother father mom dad friend cousin teacher classmate '+
    'uncle aunt grandma grandpa dog cat school son daughter').split(' '))
  const nounPlural = new Set('friends parents classmates students teachers dogs cats children people'.split(' '))
  const be = new Set(['am','is','are','was','were',"isn't","aren't","wasn't","weren't"])
  const feelings = /^(?:sure|certain|afraid|anxious|nervous|worried|happy|sad|ready|excited|tired|confident|comfortable|interested|confused|proud|scared|angry|good|bad|familiar|able|willing)$/
  const skipToken = /(?:https?:\/\/|www\.)[^\s<>]+|[\w.+%-]+@[\w.-]+\.[a-z]{2,}|\b[\w-]+(?:\.[\w-]+)*\.(?:com|net|org|io|cn|edu|html?|js|png|txt|md)\b|<[^>\r\n]+>|`[^`\r\n]*`/gi
  const normalize = s => s.toLowerCase().replace(/’/g,"'")
  function matchCase(source,replacement) {
    if(source.includes('’'))replacement=replacement.replace(/'/g,'’')
    if(source.length>1&&source===source.toUpperCase())return replacement.toUpperCase()
    return /^[A-Z]/.test(source)?replacement[0].toUpperCase()+replacement.slice(1):replacement
  }
  function articleFor(word) {
    if(word==='English')return 'an'
    if (/^(?:AI|API|MRI|MBA|FBI|USB|URL|EU|NBA|MP3|HTML|UN|UK|USA)$/.test(word))
      return /^[AEFHILMNORSX]/.test(word)?'an':'a'
    if(!/^[a-z]{2,}$/.test(word))return ''
    if(/^(?:hour|honest|honor|honour|heir)/.test(word))return 'an'
    if(/^(?:one$|once$|uniform|university|unicorn|unique|union|unit(?:$|ed)|user|useful|usual|euro|ewe)/.test(word))return 'a'
    if(/^(?:umbrella|uncle|under|ugly|unusual|urgent|unhappy|unknown|unfair|unforgettable)/.test(word))return 'an'
    if(/^(?:u|eu|herb|historic|x|hon|uni|one|once|ouija)/.test(word))return ''
    return /^[aeio]/.test(word)?'an':'a'
  }
  // Advice that depends on the writer's meaning is never a grading signal.
  // scan() returns corrections only. review() adds optional, initially off items.
  function inspect(input,withAdvice) {
    if(typeof input!=='string'||!input)return []
    const text=input.replace(skipToken,m=>'\u0000'.repeat(m.length))
    const suggestions=[]
    function offer(start,end,replacement,kind,reason){
      if(end<=start||replacement===input.slice(start,end))return
      suggestions.push({start,end,replacement,kind,reason})
    }
    function advice(start,end,replacement,kind,reason){
      if(!withAdvice)return
      suggestions.push({start,end,kind,reason,optional:true,note:replacement===null,
        replacement:replacement??input.slice(start,end)})
    }
    const words=[]
    for(const m of text.matchAll(/[\p{L}\p{M}\p{N}_]+(?:['’\-][\p{L}\p{M}\p{N}_]+)*/gu)){
      words.push({raw:m[0],word:normalize(m[0]),start:m.index,end:m.index+m[0].length})
    }
    function adjacent(a,b){return !!a&&!!b&&/^[ \t]+$/.test(text.slice(a.end,b.start))}
    function follows(i,pattern){
      return adjacent(words[i-1],words[i])&&pattern.test(words[i].word)
    }
    function change(t,replacement,kind,reason){offer(t.start,t.end,matchCase(t.raw,replacement),kind,reason)}
    function clauseStart(i) {
      const prev=words[i-1],subject=words[i]
      const gap=text.slice(prev?prev.end:0,subject.start)
      if(!prev||/[.!?;:,。！？；：，\n]/.test(gap))return true
      return adjacent(prev,subject)&&/^(?:but|because|so|while|when|although|though|then|usually|sometimes|today|now|yesterday)$/.test(prev.word)
    }
    for(let i=0;i<words.length;i++){
      const t=words[i],next=words[i+1],prev=words[i-1],word=t.word
      if(t.raw==='i')change(t,'I','大小写','表示“我”的代词 I 要大写。')
      else if(/^i['’](?:m|d|ve|ll)$/.test(t.raw))change(t,'I'+t.raw.slice(1),'大小写','缩写里的 I 也要大写。')
      else if(typos.has(word)&&(/^[a-z]+$/.test(t.raw)||/^[A-Z][a-z]+$/.test(t.raw)))
        change(t,typos.get(word),'拼写','核对一下字母顺序和拼法，常见写法是 '+typos.get(word)+'。')
      if((word==='a'||word==='an')&&adjacent(t,next)){
        const article=articleFor(next.raw)
        if(article&&article!==word)change(t,article,'冠词',next.raw+' 以'+(article==='an'?'元':'辅')+'音开头，前面用 '+article+'。')
      }
      // Restrict the bare singular object to writing verbs. A noun can
      // modify the next word, as in "writing English essay titles".
      if(/^(?:write|writes|wrote|written|writing|drafting|revise|revising|finish|finished|submit|submitted)$/.test(word)){
        const english=follows(i+1,/^english$/),k=english?i+2:i+1
        if(follows(k,/^(?:essay|article|letter|story|report)$/)&&
          (!adjacent(words[k],words[k+1])||/^(?:for|at|about|on|in|by|to|with|but|and|when|before|after|every|yesterday|today|tomorrow)$/.test(words[k+1].word))){
          const noun=words[k].word,article=english?'an':articleFor(words[k].raw)
          if(article)offer(next.start,words[k].end,article+' '+(english?'English'+text.slice(next.end,words[k].end):next.raw),
            '冠词',noun+' 是单数可数名词。'+(english?'English':noun)+' 以'+(article==='an'?'元':'辅')+'音开头，泛指时用 '+article+'。')
        }
      }
      if(word==='dictionary'&&clauseStart(i)&&(!prev||/[.!?。！？\n]/.test(text.slice(prev.end,t.start)))){
        const k=follows(i+1,/^(?:sometimes|often|always|usually|also)$/)?i+2:i+1
        if(follows(k,/^(?:gives|offers|provides|shows|helps|contains|lists|explains|tells|suggests|includes|has|is)$/))
          offer(t.start,t.end,'A dictionary','冠词','dictionary 是单数可数名词。泛指一本词典用 a dictionary，特指某一本可用 the。')
      }
      // Only the figurative sense. Leave literal drowning and passive
      // constructions such as "was drowned out by the music" alone.
      if(/^(?:am|is|are|was|were|i'm|he's|she's|we're|you're|they're)$/.test(word)&&
        follows(i+1,/^(?:drown|drowning|drowned)$/)&&follows(i+2,/^(?:with|in)$/)&&
        (next.word==='drown'||words[i+2].word==='with')){
        let k=i+3
        if(follows(k,/^(?:too|so)$/))k++
        if(follows(k,/^(?:many|much)$/))k++
        if(follows(k,/^(?:options|choices|information|homework|work|assignments|emails|messages|debt|paperwork)$/)){
          const suggest=next.word==='drowned'&&!/^(?:options|choices)$/.test(words[k].word)?advice:offer
          suggest(next.start,words[i+2].end,'drowning in','动词搭配','要表达“多得应付不过来”，可以用 be drowning in。这里用 drowning 表示当时的状态，再用 in 引出具体事物。')
        }
      }
      if(withAdvice){
        const gap=prev?text.slice(prev.end,t.start):''
        if(word==='while'&&/^,[ \t]+$/.test(gap)&&follows(i+1,/^[a-z]+ing$/))
          advice(prev.end,t.end,' '+t.raw,'停顿','如果 while 引出的是动作发生的时间，可以去掉前面的逗号。想强调停顿时也可以保留。')
        if(word==='but'&&next&&/^,[ \t]+$/.test(text.slice(t.end,next.start))&&/^(?:i|we|they|you|he|she|it)$/.test(next.word))
          advice(t.start,t.end+1,t.raw,'停顿','but 直接连接两个分句时，通常只在它前面停顿。如果后面是插入语，再考虑保留逗号。')
        if(word==='wanna'&&adjacent(prev,t)&&/^(?:i|we|they|you)$/.test(prev.word))
          advice(t.start,t.end,'want to','语气','wanna 偏口语。正式作文里可以用 want to，对话中可以保留原来的说法。')
        if(/^[\p{Script=Han}]{1,12}$/u.test(t.raw)&&prev&&/[A-Za-z]$/.test(prev.raw)&&
          (/^[ \t]*["“'‘「]$/.test(gap)||(/^(?:very|so|really|feel|say|quite|too)$/.test(prev.word)&&adjacent(prev,t)))){
          const tip=t.raw==='难'?'描述题目很难，可以用 difficult。想说自己很难选，可以用 I find it hard to choose。':'先想一想这个词在句子中的意思，再换成合适的英文。'
          advice(t.start,t.end,null,'中文用词',tip+'如果是有意引用中文，可以保留。')
        }
        if(word==='know'&&adjacent(prev,t)&&(prev.word==="didn't"||(prev.word==='not'&&adjacent(words[i-2],prev)&&words[i-2].word==='did'))&&
          follows(i+1,/^(?:which|what|who|where|how|whether|if)$/)){
          for(let k=i+2;k<=i+5&&adjacent(words[k-1],words[k]);k++){
            if(!/^(?:is|are)$/.test(words[k].word))continue
            const aux=words[k],back=aux.word==='is'?'was':'were'
            advice(aux.start,aux.end,back,'时态','如果说的是当时的情况，可以用 '+back+'。如果这个判断现在仍成立，可以保留 '+aux.word+'。')
            break
          }
        }
      }
      if(!clauseStart(i))continue
      let subj=t.raw,singular=/^(?:he|she|it)$/.test(word),first=word==='i',j=i+1
      if(/^(?:my|your|his|her|our|their|the)$/.test(word)&&adjacent(t,next)&&(nounSubjects.has(next.word)||nounPlural.has(next.word))){
        subj+=' '+next.raw;singular=nounSubjects.has(next.word);j++
      }else if(!/^(?:i|we|you|he|she|it|they|people|children|students)$/.test(word))continue
      if(!adjacent(words[j-1],words[j]))continue
      let adverb=false
      if(/^(?:always|often|usually|sometimes|really|also|never)$/.test(words[j].word)){
        adverb=true;j++
        if(!adjacent(words[j-1],words[j]))continue
      }
      const verb=words[j],v=verb.word
      const isThird=third.has(v),base=isThird?third.get(v):v,entry=verbs.get(base)
      const begin=words[i-1]?.word==='yesterday'&&/^[,， \t]+$/.test(text.slice(words[i-1].end,t.start))&&clauseStart(i-1)
      let ending=false
      if(!begin&&(entry||be.has(v))&&!adverb){
        // Do not carry "yesterday" over another verb or a clause boundary.
        for(let k=j+1;k<Math.min(words.length,j+10);k++){
          const token=words[k]
          if(!adjacent(words[k-1],token))break
          if(token.word==='yesterday'){ending=true;break}
          if(!/^(?:the|an?|my|our|his|their|your|her|to|for|at|in|on|with|a|home|school|park|class|friend|friends|music|football|tennis|basketball|homework|game|aunt|grandma|grandmother|parents|family|dinner|brother|sister|book|library|movie|cinema|bus|bike|zoo|beach|food|apple|pizza|lunch|breakfast|car|dog|cat|water|store|market|museum|english|letter|shopping|swimming|running|hiking|soccer|games)$/.test(token.word))break
        }
      }
      const past=(begin||ending)&&!adverb
      // A noun can take a reduced relative clause ("Students not ready
      // for the test can wait"), so only use this pattern with pronouns.
      if(!adverb&&/^(?:i|we|you|they|it|he|she)$/.test(word)&&/^(?:not|very|so)$/.test(v)){
        let k=j+1
        if(v==='not'&&follows(k,/^(?:very|quite|really|so)$/))k++
        if(follows(k,feelings)){
          const was=begin||follows(k+1,/^yesterday$/)
          const copula=was?(first||singular?'was':'were'):(first?'am':singular?'is':'are')
          offer(verb.start,words[k].end,copula+' '+input.slice(verb.start,words[k].end),
            '缺少 be',words[k].raw+' 是形容词，用 '+copula+' 把它和主语 '+(first?'I':subj)+' 连起来。')
        }
      }
      if(be.has(v)){
        let target=(past||/^w/.test(v))?(first||singular?'was':'were'):(first?'am':singular?'is':'are')
        if(v.includes("'"))target=target==='am'?'am not':target+"n't"
        change(verb,target,past?'时态':'主谓一致',past?'yesterday 表示过去，搭配 '+subj+' 用 '+target+'。':'主语 '+subj+' 在这里搭配 '+target+'。')
      }else if(/^(?:don'?t|doesn'?t|didn'?t)$/.test(v)){
        const target=past||v.startsWith('did')?"didn't":singular?"doesn't":"don't"
        const kind=past?'时态':v.replace("'","")===target.replace("'","")?'拼写':'主谓一致'
        change(verb,target,kind,kind==='拼写'?'否定缩写中要保留撇号。':past?'yesterday 表示过去，否定用 didn’t。':subj+' 作主语，一般现在时的否定用 '+target+'。')
        const after=words[j+1]
        if(adjacent(verb,after)&&third.has(after.word))
          change(after,third.get(after.word),'动词形式','否定助动词后面的动词用原形。')
      }else if(entry){
        if(past){
          if(entry.past!==v)change(verb,entry.past,'时态','yesterday 表示过去，'+base+' 的过去式是 '+entry.past+'。')
        }else if(singular!==isThird){
          if(/^(?:students|people|children)$/.test(word)&&isThird&&!/^(?:is|has|does)$/.test(v))continue
          change(verb,singular?entry.three:base,'主谓一致',subj+(singular?' 是第三人称单数，一般现在时用 '+entry.three+'。':' 作主语，一般现在时用动词原形 '+base+'。'))
        }
      }
    }
    const marks={'，':',','。':'.','！':'!','？':'?','；':';','：':':'}
    for(const m of text.matchAll(/[ \t]*[,;:!?.，。！？；：]/g)){
      const from=m.index,to=from+m[0].length,mark=m[0].slice(-1)
      if(!/[a-zA-Z]/.test(text[from-1]||''))continue
      const right=text.slice(to,to+32),follow=right.trimStart()
      if(/^[\p{Script=Han}]/u.test(follow)||/^\u0000/.test(right))continue
      const normal=marks[mark]||mark
      const beginsWord=/^[a-zA-Z]/.test(right)
      if(normal==='.'&&beginsWord){
        if(!marks[mark]&&(!/^[A-Z][a-z]/.test(right)||/(?:\b(?:Mr|Mrs|Dr|Ms|Prof|St|Jr|Sr|vs)|\b[A-Za-z])$/i.test(text.slice(Math.max(0,from-6),from))))continue
      }
      if(beginsWord&&normal===':'&&/^(?:https?|ftp)$/i.test(text.slice(Math.max(0,from-5),from).trim()))continue
      const replacement=normal+(beginsWord?' ':'')
      const reason=marks[mark]?'这里是英文句子，试试英文标点。':beginsWord?'标点和后面的单词之间留一个空格。':'英文标点紧跟前面的单词。'
      offer(from,to,replacement,'标点',reason)
    }
    suggestions.sort((a,b)=>a.start-b.start||b.end-a.end)
    const result=[]
    for(const s of suggestions)if(!result.length||s.start>=result[result.length-1].end)result.push(s)
    return result
  }
  host.LocalProof=Object.freeze({scan:input=>inspect(input,false),review:input=>inspect(input,true)})
})(window)
