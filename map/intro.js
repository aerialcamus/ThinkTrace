// The opening and the chapter player share a dialog. The town stays mounted behind it.
function playOpening(){
 const dialog=$('movie')
 const opening=$('introTemplate').content.cloneNode(true)
 const hosted=true
 // Keep the welcome screen available even before media delivery is ready.
 const video=opening.querySelector('#introFilm')
 const source=video.getAttribute('src')
 if(hosted){video.preload='none';video.removeAttribute('src')}
 dialog.replaceChildren(opening)
 const film=$('introFilm'), voice=$('introVoice'), play=$('introPlay')
 const resume=$('introResume'), seek=$('introSeek'), clock=$('introClock')
 const welcome=$('introWelcome'), begin=$('welcomeStart'), notice=$('welcomeNotice')
 const screen=dialog.querySelector('.introScreen')
 let request=0, disposed=false
 const active=()=>!disposed&&dialog.open&&film.isConnected
 function finish(){
  if(!active())return
  disposed=true
  film.pause()
  dialog.close()
 }
 function fail(){
  if(!active())return
  finish()
  notify('开场动画未能载入。可以在小镇点「看演示」重试。')
 }
 function sync(){
  const paused=film.paused&&!film.ended
  play.dataset.paused=String(paused)
  play.setAttribute('aria-label',paused?'继续播放':'暂停')
  resume.hidden=!paused
 }
 function reveal(){
  if(!active()||welcome.hidden||film.paused)return
  welcome.hidden=true
  screen.inert=false
  screen.removeAttribute('inert')
  play.focus({preventScroll:true})
 }
 async function run(automatic=false){
  if(!active())return
  const attempt=++request
  resume.hidden=true
  notice.textContent=hosted&&!welcome.hidden?'正在载入有声演示，也可以直接进入小镇。':''
  try{
   // Keep this call synchronous with a real tap. Never start a silent preview.
   await film.play()
   if(attempt===request)reveal()
  }catch(error){
   if(!active()||attempt!==request)return
   if(film.error||error.name==='NotSupportedError')return fail()
   if(welcome.hidden)return sync()
   if(!automatic)notice.textContent='请允许此页面播放声音后重试，或直接进入小镇。'
  }
 }
 function toggle(){
  if(film.paused)run()
  else film.pause()
 }
 const stamp=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
 function progress(){
  const duration=Number.isFinite(film.duration)&&film.duration>0?film.duration:110
  seek.max=duration
  seek.value=film.currentTime
  const elapsed=stamp(film.currentTime)+' / '+stamp(duration)
  clock.textContent=elapsed
  seek.setAttribute('aria-valuetext',elapsed)
  seek.style.setProperty('--watched',100*film.currentTime/duration+'%')
 }
 function sound(){
  voice.dataset.muted=String(film.muted)
  voice.querySelector('span').textContent=film.muted?'开启旁白':'关闭旁白'
 }
 film.muted=false
 sound()
 voice.onclick=()=>{film.muted=!film.muted;sound()}
 begin.onclick=()=>{
  if(hosted&&!film.paused&&film.hasAttribute('src'))return
  if(hosted&&!film.hasAttribute('src'))film.setAttribute('src',source)
  film.muted=false
  if(film.currentTime>0)film.currentTime=0
  run()
 }
 welcome.onkeydown=e=>{
  if(e.target===welcome&&!e.repeat&&(e.key==='Enter'||e.code==='Space')){
   e.preventDefault()
   begin.click()
  }
 }
 seek.oninput=()=>{if(film.readyState)film.currentTime=Number(seek.value)}
 play.onclick=toggle
 resume.onclick=()=>{play.focus({preventScroll:true});run()}
 film.onclick=toggle
 $('welcomeSkip').onclick=$('introSkip').onclick=finish
 film.onloadedmetadata=film.ontimeupdate=progress
 film.onplay=film.onpause=sync
 film.onplaying=()=>{screen.classList.remove('buffering');reveal()}
 film.onwaiting=()=>{if(hosted&&welcome.hidden&&!film.paused)screen.classList.add('buffering')}
 film.addEventListener('pause',()=>screen.classList.remove('buffering'))
 film.onvolumechange=sound
 film.onended=finish
 film.onerror=fail
 function followLink(){if(location.hash)finish()}
 window.addEventListener('hashchange',followLink)
 dialog.addEventListener('close',()=>{
  disposed=true
  window.removeEventListener('hashchange',followLink)
  film.onerror=film.onended=film.onplaying=film.onwaiting=null
  film.pause()
  if(hosted){film.removeAttribute('src');film.load()}
  if(!dialog.open&&$('townFrame')){
   $('root').tabIndex=-1
   $('root').focus({preventScroll:true})
   window.scrollTo(0,0)
  }
 },{once:true})
 dialog.showModal()
 if(film.error)fail()
}
