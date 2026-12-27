/* Local playback. Only the demo has exact timestamps. A saved TTS track
   supports time-based navigation without guessing sentence boundaries. */
;(() => {
  'use strict'
  const sample = 'book/the-last-slice.mp3'
  const starts = [0,5,10.85,15.2,19.62,26.5]
  const stamp = seconds => Math.floor(seconds/60)+':'+String(Math.floor(seconds)%60).padStart(2,'0')
  const clamp = (v,high) => Math.max(0,Math.min(high,Number(v)||0))

  function wave({pcm,sampleRate}) {
    if(!pcm?.length || !Number.isInteger(sampleRate) || sampleRate<8000) throw Error('Empty audio')
    const bytes=pcm.length*2
    const file=new ArrayBuffer(44+bytes), data=new DataView(file)
    const tag=(at,s)=>{for(let i=0;i<s.length;i++)data.setUint8(at+i,s.charCodeAt(i))}
    const u16=(at,n)=>data.setUint16(at,n,true), u32=(at,n)=>data.setUint32(at,n,true)
    tag(0,'RIFF');u32(4,36+bytes);tag(8,'WAVEfmt ');u32(16,16)
    u16(20,1);u16(22,1);u32(24,sampleRate);u32(28,sampleRate*2)
    u16(32,2);u16(34,16);tag(36,'data');u32(40,bytes)
    for(let i=0;i<pcm.length;i++) data.setInt16(44+2*i,Math.round(Math.min(32767,Math.max(-32768,pcm[i]*32768))),true)
    return new Blob([file],{type:'audio/wav'})
  }

  function bind({units,demo,title,onIndex=()=>{},recording=''}) {
    const full=!!recording,track=demo||full
    let duration=full?0:30
    const el=id=>document.getElementById('book'+id)
    const play=el('Play'),prev=el('Prev'),next=el('Next'),speed=el('Speed')
    const range=el('Position'),time=el('Time'),download=el('Download'),info=el('AudioInfo')
    const count=units.length
    const subscriptions=[], exports=new Map()
    const listen=(node,type,fn)=>{
      node.addEventListener(type,fn)
      subscriptions.push(()=>node.removeEventListener(type,fn))
    }
    const baseVoiceRate=.83 // Slow the compact synthesizer for English learners.
    const rate=()=>[.8,1,1.2].includes(Number(speed.value))?Number(speed.value):1
    const label=(button,text)=>{button.title=text;button.setAttribute('aria-label',text)}
    const active=()=>state==='playing'||state==='loading'
    let state='idle', index=-1, seconds=0, closed=false, serial=0
    let audio=null,clipURL=null,localOnly=false,queue=null,utterance=null,watchdog
    let exporting=false
    const status=text=>{if(!closed&&!exporting)info.textContent=text}
    const fileHint=full?'下载本地配音 WAV':demo?'下载示例配音 MP3':'下载离线合成的 WAV，声音可能和播放时不同'
    const hint=()=>full?'本地配音 · WAV':demo?'示例配音 · MP3':localOnly?'离线英语合成音 · WAV':'本机英语朗读 · 下载使用离线合成音'
    function show(value) {
      play.dataset.state=state=value
      label(play,({idle:'播放',loading:'正在加载，点击暂停',playing:'暂停',paused:'继续播放',ended:'重新播放'})[value])
    }
    function display(n,t=0) {
      seconds=clamp(t,duration)
      const changed=n!==index
      index=n
      range.value=String(track?seconds:index+1)
      time.textContent=track?stamp(seconds)+' / '+(duration?stamp(duration):'–:––'):(count?index+1:0)+' / '+count+' 句'
      range.setAttribute('aria-valuetext',time.textContent)
      prev.disabled=full?seconds<=0:index<=0
      next.disabled=full?seconds>=duration:index>=count-1
      if(changed&&count&&!full)onIndex(index)
    }
    function at(t) {
      let n=0
      while(!full && n+1<count && starts[n+1]<=t)n++
      display(n,t)
    }
    function cancelSpeech() {
      clearTimeout(watchdog)
      if(!utterance)return
      utterance.onstart=utterance.onerror=utterance.onend=null
      utterance=null
      try{queue.cancel();if(queue.paused)queue.resume()}catch{}
    }
    function dropAudio() {
      if(audio){
        audio.onplaying=audio.onwaiting=audio.ontimeupdate=audio.onended=audio.onerror=audio.onloadedmetadata=null
        audio.pause();audio.removeAttribute('src');audio.load?.();audio=null
      }
      if(clipURL){URL.revokeObjectURL(clipURL);clipURL=null}
    }
    function failed() {
      if(closed)return
      serial++;cancelSpeech();dropAudio();show('paused')
      status('暂时无法播放，请再点一次播放或下载音频。')
    }
    function advance() {
      if(closed||!active())return
      if(track||index===count-1){
        serial++
        if(track)at(duration)
        else dropAudio()
        show('ended')
      }else jump(index+1)
    }
    function attach(url) {
      const media=audio=new Audio()
      media.preload='metadata'
      media.onplaying=()=>{if(audio===media&&active())show('playing')}
      media.onwaiting=()=>{if(audio===media&&active())show('loading')}
      media.onerror=()=>{if(audio===media)failed()}
      media.onended=()=>{if(audio===media)advance()}
      if(full)media.onloadedmetadata=()=>{
        if(media!==audio||!Number.isFinite(media.duration)||media.duration<=0)return
        duration=media.duration;range.max=String(duration);range.disabled=false
        at(media.currentTime||0)
      }
      if(track)media.ontimeupdate=()=>{
        if(audio===media&&state!=='ended')at(media.currentTime)
      }
      media.src=url
      if(track&&seconds)media.currentTime=seconds
    }
    async function playAudio(job) {
      try{
        if(!audio){
          if(track)attach(recording||sample)
          else{
            const sound=await window.OfflineVoice.synthesize(units[index].text,baseVoiceRate)
            if(closed||job!==serial)return
            clipURL=URL.createObjectURL(wave(sound))
            attach(clipURL)
          }
        }
        audio.playbackRate=rate()
        await audio.play()
        if(!closed&&job===serial&&active())show('playing')
      }catch{if(!closed&&job===serial)failed()}
    }
    function fallback(job) {
      if(closed||job!==serial)return
      localOnly=true
      cancelSpeech()
      status(hint())
      if(active()){show('loading');playAudio(++serial)}
    }
    function narrate(job) {
      try{
        queue=window.speechSynthesis
        const voices=queue.getVoices().filter(v=>v.localService===true&&/^en(?:[-_]|$)/i.test(v.lang))
        const voice=voices.find(v=>/^en[-_]US$/i.test(v.lang))||voices[0]
        if(!voice)return fallback(job)
        const u=utterance=new window.SpeechSynthesisUtterance(units[index].text)
        u.voice=voice;u.lang=voice.lang;u.rate=rate()
        // Never implicitly fall back to a cloud voice.
        if(u.voice!==voice)return fallback(job)
        u.onstart=()=>{
          if(job!==serial||closed)return
          clearTimeout(watchdog)
          if(active())show('playing')
        }
        u.onend=()=>{
          if(job!==serial||closed)return
          clearTimeout(watchdog);utterance=null;advance()
        }
        u.onerror=()=>fallback(job)
        watchdog=setTimeout(()=>fallback(job),3000)
        queue.speak(u)
      }catch{fallback(job)}
    }
    function begin() {
      if(closed||!count||active())return
      if(state==='ended'){move(0,0,true);return}
      if(utterance){
        try{show('playing');queue.resume();return}catch{cancelSpeech()}
      }
      status(hint());show('loading')
      const job=++serial
      if(track||localOnly)playAudio(job)
      else narrate(job)
    }
    function pause() {
      if(closed||!active())return
      const speaking=utterance&&state==='playing'
      show('paused')
      if(speaking&&typeof queue.pause==='function'){
        try{queue.pause();return}catch{}
      }
      serial++;cancelSpeech();audio?.pause()
    }
    function move(n,t,autoplay) {
      if(closed||!count)return
      serial++;cancelSpeech()
      if(track&&audio){
        audio.pause()
        try{audio.currentTime=t}catch{dropAudio()}
      }else dropAudio()
      if(track)at(t)
      else display(n)
      show(track&&duration>0&&t>=duration?'ended':'paused')
      if(autoplay&&state!=='ended')begin()
    }
    function jump(n,autoplay=true) {
      n=Math.floor(clamp(n,count-1))
      move(n,starts[n]||0,autoplay)
    }
    function seek() {
      const value=Number(range.value)
      if(track){if(Math.abs(value-seconds)>.001)move(0,value,active())}
      else if(value!==index+1)jump(value-1,active())
    }
    function release(url) {
      clearTimeout(exports.get(url));exports.delete(url);URL.revokeObjectURL(url)
    }
    async function save() {
      if(closed||!count||exporting)return
      exporting=download.disabled=true
      info.textContent=track?'正在准备配音…':'正在本机生成 WAV，使用离线合成音…'
      let message
      try{
        let url=recording||sample
        if(track&&!recording&&sample.startsWith('https://')){
          const response=await fetch(sample,{credentials:'omit',redirect:'error'})
          if(!response.ok)throw Error('audio')
          const blob=await response.blob()
          if(closed)return
          url=URL.createObjectURL(blob)
          exports.set(url,setTimeout(()=>release(url),60000))
        }
        if(!track){
          const passage=units.map(u=>u.text.trim()).join(' ')
          const sound=await window.OfflineVoice.synthesize(passage,baseVoiceRate*rate())
          if(closed)return
          url=URL.createObjectURL(wave(sound))
          exports.set(url,setTimeout(()=>release(url),60000))
        }
        const a=document.createElement('a')
        a.href=url
        a.download=(String(title||'').replace(/[\\/:*?"<>|\x00-\x1f]/g,' ').trim().slice(0,90)||'My story')+(demo?'.mp3':'.wav')
        document.body.append(a)
        try{a.click()}finally{a.remove()}
        message=full?'已请求下载本地配音 WAV。':demo?'已请求下载示例 MP3。':'已生成离线合成音 WAV，可能与播放时的声音不同。'
      }catch{message='音频下载失败，请稍后重试。'}
      finally{if(!closed){exporting=download.disabled=false;status(message)}}
    }
    range.min=track?'0':'1';range.max=track?String(duration||1):String(Math.max(1,count))
    range.step=track?'0.01':'1'
    range.setAttribute('aria-label',track?'播放进度':'朗读句子')
    play.disabled=range.disabled=download.disabled=!count
    label(download,fileHint);label(prev,full?'后退五秒':'上一句');label(next,full?'前进五秒':'下一句')
    if(full){
      const icons=[prev.innerHTML,next.innerHTML]
      prev.textContent='−5s';next.textContent='+5s'
      subscriptions.push(()=>{prev.innerHTML=icons[0];next.innerHTML=icons[1]})
      range.disabled=true
    }
    show('idle');display(0);status(count?hint():'暂无可朗读的内容。')
    listen(play,'click',()=>active()?pause():begin())
    listen(prev,'click',()=>full?move(0,clamp(seconds-5,duration),active()):jump(index-1))
    listen(next,'click',()=>full?move(0,clamp(seconds+5,duration),active()):jump(index+1))
    listen(range,'input',seek);listen(range,'change',seek)
    listen(speed,'change',()=>{
      if(audio)audio.playbackRate=rate()
      if(utterance)jump(index,active())
    })
    listen(download,'click',save)
    listen(window,'pagehide',pause)
    if(full)attach(recording)
    return {jump,pause,destroy(){
      if(closed)return
      closed=true;serial++
      subscriptions.forEach(off=>off())
      cancelSpeech();dropAudio()
      for(const url of exports.keys())release(url)
    }}
  }
  window.BookPlayer=Object.freeze({bind})
})()
