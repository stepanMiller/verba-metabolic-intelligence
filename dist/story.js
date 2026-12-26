// Keep native page scrolling. Camera gestures are scoped to the canvas.
// iPadOS can report a desktop user agent even when a trackpad is connected.
export const useStory=()=>matchMedia('(max-width: 800px), (pointer: coarse) and (max-width: 1440px)').matches ||
  (navigator.maxTouchPoints>1 && /Macintosh|iPad|iPhone|iPod|Android/.test(navigator.userAgent))

export function observeStory(sections, {focus,mount,unmount,exit}) {
  let pinned=null,scheduled=0,release=0
  const animation = new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries){
      target.classList.toggle('onscreen',isIntersecting)
      if(!isIntersecting) {
        target.querySelector('video')?.pause()
        target.model?.pause?.()
      }
    }
  },{rootMargin:'0px 0px -4% 0px'})
  const models=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries){
      if(isIntersecting)mount(target)
      else unmount(target)
    }
  },{rootMargin:'18% 0px 18% 0px'})
  sections.forEach(s=>{animation.observe(s);if(s.classList.contains('lab'))models.observe(s)})
  function sync(){
    scheduled=0
    if(document.querySelector('dialog[open]'))return
    const y=innerHeight*.45
    let active=0
    for(const [i,s] of sections.entries()){
      if(s.getBoundingClientRect().top>y)break
      active=i
    }
    if(pinned!==null){
      const r=sections[pinned].getBoundingClientRect()
      if(r.bottom>40&&r.top<innerHeight-30) active=pinned
      else pinned=null
    }
    focus(active)
    const doc=document.documentElement
    doc.style.setProperty('--read',Math.max(0, Math.min(1,scrollY/Math.max(1,doc.scrollHeight-innerHeight))))
  }
  function schedule(){
    if(!scheduled)scheduled=requestAnimationFrame(sync)
  }
  function free(){pinned=null}
  function clearLater(){
    clearTimeout(release)
    release=setTimeout(()=>{free();schedule()},180)
  }
  function jump(n,animated){
    if(!sections[n])return
    pinned=n
    focus(n)
    sections[n].scrollIntoView({block:'start',behavior:animated?'smooth':'instant'})
    clearLater()
  }
  function scroll(){schedule();clearLater()}
  const events={scroll,resize:schedule,wheel:free,touchstart:free}
  for(const [key,fn] of Object.entries(events))window.addEventListener(key,fn,{passive:true})
  return {jump,sync,pin(n){pinned=n;focus(n)},destroy(){
    cancelAnimationFrame(scheduled);clearTimeout(release)
    for(const [key,fn] of Object.entries(events))window.removeEventListener(key,fn)
    models.disconnect();animation.disconnect()
    sections.forEach(s=>{unmount(s);s.querySelector('video')?.pause()})
    exit()
  }}
}
