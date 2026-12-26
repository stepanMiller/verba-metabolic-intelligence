import {useStory,observeStory} from './story.js?v=112'
import {chapters,parts,times,screens,interactions,organNames,response,questions,replies} from './scenes.js'
import {notes,refs,citations} from './script.js'
const $=(s,e=document)=>e.querySelector(s), $$=(s,e=document)=>Array.from(e.querySelectorAll(s)), stage=$('main'), panel=$('#panel'), pad=n=>String(n).padStart(2,'0')
const icons={
back:'M20 12H4m7-7-7 7 7 7',next:'M4 12h16m-7-7 7 7-7 7',cross:'M5 5l14 14M5 19 19 5',
menu:'M8 5h13M8 12h13M8 19h13M3 5h.4M3 12h.4M3 19h.4',full:'M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6',
note:'M5 3h14v18H5zM9 8h6m-6 4h6m-6 4h3',play:'M7 4l13 8-13 8Z',pause:'M8 5v14m8-14v14',
plus:'M4 12h16M12 4v16',minus:'M4 12h16',reset:'M4 10a8.2 8.2 0 1 1 1.8 7M4 4v6h6',
film:'M4 5h16v14H4zm6 4 5 3-5 3z',more:'M9 6l6 6-6 6',help:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M9 9a3 3 0 1 1 5 2c-1 1-2 1-2 3m0 3h.1',
eye:'M2 12q10-15 20 0-10 15-20 0M9 12a3 3 0 1 1 6 0 3 3 0 1 1-6 0',focus:'M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0'
}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[k]+'"/></svg>'
const btn=(a,l,i='',c='',hidden=false)=>'<button data-a="'+a+'" class="'+c+'" aria-label="'+l+'" title="'+l+'">'+(i?icon(i):'')+(hidden?'':'<span>'+l+'</span>')+'</button>'
const press=(name,items,cur)=>'<div class="choices" role="group" aria-label="'+name+'">'+items.map((t,i)=>'<button data-a="set'+i+'" aria-pressed="'+(i===cur)+'">'+t+'</button>').join('')+'</div>'
const jump=(to,l)=>'<button class="line" data-go="'+to+'">'+l+icon("next")+'</button>'
const goLink=n=>'#'+String(n).padStart(2,'0')
let now=-1,ch=0,lab=null,entry=null,choice=0,sel=-1,reduced=false,token=0,raf=0,pauseTime=.05,tab=null
const media=matchMedia('(prefers-reduced-motion: reduce)')
let less=media.matches,scrollMode=useStory(),story=null,sections=[]
function toggleMotion(){
 document.body.classList.toggle('still',less)
 if(less)for(const s of $$('section.lab',stage))s.model?.pause?.()
}
toggleMotion()
const menu=$('#menu')
menu.innerHTML=btn('menu','Главы','menu','index')+btn('note','Заметки врача','note','',true)+btn('full','Полный экран','full','',true)
function footer(){
 if(scrollMode){$('footer').replaceChildren();return}
 let h=$('footer')
 if(now===0){h.innerHTML='<div class="author">Юлия Кондальская <small>Врач-терапевт, кардиолог</small></div>'+btn('help','Управление','help','quiet');return}
 h.innerHTML='<button class="counter" data-a="menu" aria-label="Открыть главы"><b>'+pad(ch+1)+'</b><span>/</span>12</button><span class="where">'+chapters[ch]+'</span><div class="rail" aria-label="Шкала глав">'+chapters.map((name,i)=>'<button data-go="'+(i*2+1)+'" class="'+(i<ch?'past':i===ch?(now%2?'half':'whole'):'')+'" title="'+pad(i+1)+' · '+name+'" aria-label="'+name+'" '+(i===ch?'aria-current="step"':'')+'></button>').join('')+'</div><div class="turn">'+btn('back','Назад','back','circle',true)+btn(now===24?'home':'next',now===24?'Сначала':'Дальше',now===24?'reset':'next','circle prime',true)+'</div>'
}
const cover='<p class="kicker rub">Инсулинорезистентность</p><h1>'+screens[0][1]+'</h1><p class="metadata">Интерактивная лекция <i></i> 12 глав <i></i> 22 минуты</p><div class="actions">'+btn('next','Начать лекцию','next','pill primary')+'<button class="watch" data-a="film"><b>'+icon('play')+'</b>Фильм <small>1:06</small></button></div>'
function extra(k){
 if(interactions[k])return press('Сравнение',interactions[k].map(x=>x[0]),choice)+'<p class="out answer" aria-live="polite"></p>'+(k==='risk'?'<div class="detail-key"><span></span></div>':'')
 switch(k){
 case 'question':return '<div class="nextline">'+jump(2,'Проследить путь глюкозы')+'</div>'
 case 'villi':return btn('why','Как работают ворсинки?','plus','line')
 case 'gland':return jump(6,'Рассмотреть островок')
 case 'islet':return btn('why','Куда попадает инсулин?','plus','line')
 case 'fusion':return jump(9,'Сравнить в 3D')
 case 'context':return btn('why','Что ещё влияет на риск?','plus','line')
 case 'chart':return press('Сценарий',['Обычный ответ','Компенсация','Её недостаточно'],1)+'<p class="out answer" aria-live="polite"></p>'
 case 'heart':return jump(18,'Обсудить факторы риска')
 case 'ogtt':return btn('why','Что такое HOMA-IR?','plus','line')+'<p class="fine">Врач выбирает тест с учётом ваших факторов риска и предыдущих результатов.</p>'
 case 'return':return jump(24,'Перейти к вопросам')
 case 'questions': return '<div class="qList">'+questions.map((q,i)=>'<button data-a="q'+i+'" aria-expanded="false"><b>'+pad(i+1)+'</b><span>'+q+'<small hidden>'+replies[i]+'</small></span>'+icon('plus')+'</button>').join('')+'</div><div class="last">'+jump(9,'Сравнить ответ')+btn('film','Фильм · 1:06','play','line')+btn('refs','Источники','note','line')+btn('home','Сначала','reset','line')+'</div>'
 default:return ''
 }
}
const explain={
 villi:['Ворсинки тонкой кишки','Эти крошечные выросты увеличивают площадь всасывания. Глюкоза проходит через клетки на их поверхности и попадает в расположенные внутри капилляры. Оттуда кровь направляется к печени.'],
 islet:['Два разных пути','Бета-клетки островков выделяют инсулин в мелкие кровеносные сосуды. Другие клетки этой же железы образуют пищеварительный сок. Он попадает по протокам в кишечник.'],
 context:['Риск складывается из нескольких факторов','Имеют значение в том числе наследственность, возраст, двигательная активность и сон. По одному внешнему признаку или объёму жировой ткани врач не может определить, как ваши мышцы отвечают на инсулин.'],
 ogtt:['Что такое HOMA-IR?','Это косвенная оценка по значениям глюкозы и инсулина натощак. Результат зависит в том числе от метода измерения инсулина и особенностей обследуемой группы. Единого порога для всех нет. По одному индексу диагноз не ставят. Большинству людей для обычного скрининга диабета измерение инсулина не требуется.']
}
const captions={islet:'Выделение инсулина',fusion:'Пузырьки у мембраны',test:'Клетки крови',return:'Завтрак'}
function art(d){
 let [l,,,a,alt,k,m]=d
 if(l.includes('lab'))return '<div class="space"><canvas tabindex="0" aria-label="'+alt+'. Поворот стрелками, масштаб плюсом и минусом"></canvas><div class="relations" hidden></div><span class="loading" role="status">Загружаем 3D…</span><div class="viewer">'+btn('explore','Осмотреть','eye','os')+btn('view','Ракурс врача','focus','',true)+(k==='map'?btn('flow','Повторить движение по стрелке','reset','flow',true):'')+btn('zoomout','Отдалить','minus','',true)+btn('zoomin','Приблизить','plus','',true)+'</div></div>'
 if(l==='curves')return graph()
 if(k==='risk'||k==='habits'){
   const first=k==='risk'?'pressure':'walk'
   const portrait=k==='risk'?'<img class="person" loading="lazy" src="art/hero.webp" alt="">':''
   return '<figure class="art">'+portrait+'<div class="feature"><img class="artwork" loading="eager" src="art/'+first+'.webp" alt=""></div></figure>'
 }
 let cap=(k==='heart'||m||k==='gland')?'<figcaption>'+(m?btn('excerpt',captions[k],'play','playcut'):alt)+'</figcaption>':''
 return '<figure class="art"><img class="artwork" loading="'+(scrollMode&&k?'lazy':'eager')+'" src="art/'+a+'.webp" alt="'+alt+'" draggable="false">'+(m?'<video playsinline muted preload="none" src="art/'+m+'.mp4" aria-label="'+captions[k]+'"></video>':'')+cap+'</figure>'
}
function draw(n,hash=true){
 if(!Number.isInteger(n)||n<0||n>24)n=0
 if(panel.open)dismiss()
 if(scrollMode){story.jump(n,!less&&Math.abs(now-n)<=2);return}
 if(now===n)return
 let keep=(Math.ceil(now/2)===Math.ceil(n/2)&&ch>=4&&ch<=5&&lab)
 if(entry)leaveStudy()
 if(keep){
   now=n;document.body.dataset.plan=n;$('.active',stage).dataset.n=n; reduced=now%2===0
   if(ch===4){lab.pause();lab.setResistance(reduced);if(reduced&&lab.time<.19)lab.seek(.89)}
   else {sel=reduced?3:-1;lab.select(sel)}
   updateLab(); footer(); announce(hash);return
 }
 cancelAnimationFrame(raf)
 if($('.active',stage))dropLab($('.active',stage))
 lab=null; entry=null
 const id=++token
 const prev=$('.active',stage)
 if(prev){
   const vid=$('video',prev);if(vid)vid.pause()
   prev.classList.remove('active');prev.inert=true
   setTimeout(()=>prev.remove(),less?0:560)
 }
 now=n;ch=Math.max(0,Math.ceil(n/2)-1)
 let d=screens[n],[layout,title,body,a,alt,k]=d
 choice=n===15?1:0;reduced=n%2===0;sel=n===12?3:-1
 document.body.classList.toggle('dark',layout.includes('night'))
 document.body.classList.toggle('home',n===0)
 document.body.dataset.plan=n
 $('meta[name=theme-color]').content=layout.includes('night')?'#170b0e':'#faf6ef'
 const s=makePlan(n)
 stage.append(s)
 if(k==='chart'){initGraph();setChoice(1)}
 if(interactions[k])setChoice(0)
 if(layout.includes('lab')){s.weak=reduced;s.selected=sel;buildLab(s)}
 if(d[6]){
   let v=$('video',s)
   v.onended=()=>{if(s.classList.contains('active'))vstate(v,false)}
   v.onpause=()=>vstate(v,false);v.onplay=()=>vstate(v,true)
   v.onloadeddata=()=>v.classList.add('ready')
   v.onerror=()=>{v.classList.remove('ready');$('figcaption',s).textContent=alt}
   if(!less&&n!==8&&n!==6)v.play().catch(()=>{})
 }
 footer();announce(hash)
 if(n>0&&screens[n+1]?.[3]){let pic=new Image();pic.src='art/'+screens[n+1][3]+'.webp'}
}
function makePlan(n){
 const d=screens[n],[layout,title,body,a,alt,k]=d,ch=Math.max(0,Math.ceil(n/2)-1)
 let s=document.createElement('section');s.className=layout+' active';s.dataset.n=n
 const focusText={3:'Тонкая кишка',4:'Воротная вена',5:'Поджелудочная железа',6:'Бета-клетки',7:'Скелетная мышца',8:'Клеточная мембрана',13:'Жировая ткань',14:'Висцеральный жир',15:'После одинакового завтрака',16:'Вернёмся к анализу',17:'Сердце и сосуды',20:'Глюкозотолерантный тест',21:'Захват глюкозы',22:'Повседневные привычки'}
 let h='<p class="kicker">'+pad(ch+1)+' <i></i> '+(focusText[n]||chapters[ch])+'</p>' 
 if(n===9||n===10)h='<p class="kicker">05 <i></i> Мышечная клетка</p>'
 if(n===11||n===12)h='<p class="kicker">06 <i></i> Метаболическая карта</p>'
 let copy=h+'<h2>'+title+'</h2>'+(body?'<p class="lead">'+body+'</p>':'')+(layout.includes('lab')?labControls(k):extra(k))
 s.innerHTML=art(d)+'<article>'+(n===0?cover:copy)+'</article>'

 if(scrollMode){
  s.classList.remove('active')
  if(n===0)$('article',s).insertAdjacentHTML('beforeend','<div class="author">Юлия Кондальская <small>Врач-терапевт, кардиолог</small></div>')
 }
 return s
}
function announce(hash){
 if(hash&&location.hash!==goLink(now)){try{history.replaceState(null,'',goLink(now))}catch{}}
 $('#announce').textContent=now?'Глава '+(ch+1)+'. '+chapters[ch]+'. Часть '+(now%2?1:2):'Вернуться на обложку'
}
function vstate(v,play){
 let b=$('button',v.parentElement);if(!b)return
 let text=play?'Пауза':v.ended?'Повторить':captions[screens[+v.closest('section').dataset.n][5]]||'Воспроизвести'
 b.innerHTML=icon(play?'pause':v.ended?'reset':'play')+'<span>'+text+'</span>';b.setAttribute('aria-label',text);b.title=text
}
function setChoice(i,s=$('.active',stage)){
 let d=screens[+s.dataset.n],k=d[5],options=$$('.choices button',s)
 if(!options[i])return
 choice=i;options.forEach((b,x)=>b.setAttribute('aria-pressed',x===i))
 s.dataset.choice=i
 if(k==='chart'){updateGraph(s);return}
 if(k==='cell'||k==='map'){reduced=!!i;if(k==='cell')lab?.setResistance?.(reduced);updateLab();return}
 $('.answer',s).textContent=interactions[k][i][1]
 if(k==='balance')$('h2',s).innerHTML=i?'Глюкоза может <em>повыситься.</em>':d[1]
 const alt={fat:['hero','tile4'],tour:['hero','hero','tile1'],exercise:['tile1','fibre'],habits:['walk','food','sleep'],risk:['pressure','lipids','smoke','family']}
 const desc={
   habits:['Работа мышц бедра при ходьбе','Овсяная каша с грушей и ягодами','Ночной отдых'],
   risk:['Сердце и аорта','Атеросклеротическая бляшка в стенке артерии','Внутренняя поверхность кровеносного сосуда','Два поколения семьи']
 }
 if(k==='risk'){
   const key=$('.detail-key',s)
   key.hidden=i===3
   $('span',key).textContent=['Сердце и аорта · увеличенный фрагмент','Частица ЛПНП и бляшка в стенке артерии · масштаб условный','Эндотелий · увеличенный фрагмент сосуда',''][i]
 }
 if(k==='habits'){
   s.classList.toggle('night',i===2)
   if(s.classList.contains('active'))setTheme(s)
 }

 if(alt[k]){
   let im=$('.artwork',s),src='art/'+alt[k][i]+'.webp'
   im.alt=desc[k]?.[i]||interactions[k][i][0]
   if(im.getAttribute('src')!==src){
     im.loading='eager'
     im.getAnimations?.().forEach(a=>a.cancel())
     im.src=src
     if(!less&&!scrollMode)im.animate([{opacity:.25},{opacity:1}],{duration:490,easing:'ease-out'})
   }
 }
 if(k==='test'&&i) $('video',s)?.pause()
}

const glucose=[
 ['Сначала сравним уровни до завтрака.','Инсулин уже может быть выше, хотя глюкоза почти та же.','В этом примере и до завтрака глюкоза уже выше.'],
 ['После еды повышаются и глюкоза, и инсулин.','Глюкоза почти такая же, хотя инсулина больше.','Глюкоза поднимается выше, даже при усиленной секреции инсулина.'],
 ['Глюкоза и инсулин возвращаются к исходному уровню.','Глюкоза приблизилась к исходной. Инсулин всё ещё выше обычного.','Глюкоза дольше остаётся повышенной.']
]
function graph(){
 const plot=(name,i)=>'<div class="plot"><h3>'+name+'</h3><svg preserveAspectRatio="none" viewBox="0 0 500 110" role="img" aria-label="'+name+' после еды"><path class="grid" d="M4 5H496M4 55H496M4 105H496"/><path class="base"/><path class="trace"/><path class="ruler"/><circle r="5"/></svg></div>'
 return '<div class="graph"><div class="legend"><b>Выбранный ответ</b><span>Обычный ответ</span></div>'+plot('Глюкоза')+plot('Инсулин')+'<input id="meal" aria-label="Время после еды" type="range" min="0" max="100" value="36"><div class="under"><span>До еды</span><span>После еды</span><span>Позже</span></div><p class="fine">Учебный пример. Шкалы условны и различаются. Это не результаты анализов.</p></div>'
}
function initGraph(){const sl=$('#meal',scrollMode?stage:$('.active'));sl.oninput=()=>updateGraph(sl.closest('section'))}
function updateGraph(s=$('.active')){
 let choice=+s.dataset.choice,t=+$('#meal',s).value/100;$('.legend b',s).textContent=['Обычный ответ','Компенсация','Её недостаточно'][choice];$('.legend span',s).hidden=choice===0;$('.answer',s).textContent=glucose[t<.09?0:t<.58?1:2][choice]
 $$('.plot',s).forEach((p,j)=>{
  function xy(z,m){
    const x=Math.max(0,z-.09),w=x/((j?.16:.20)+(m===2&&!j?.085:0))
    const bump=w*w*Math.exp(2-2*w)
    return [4+492*z,97-((j?[0,10,10]:[0,0,9])[m]+(j?[40,73,73]:[46,49,76])[m]*bump)]
  }
  for(let [key,m] of [['.base',0],['.trace',choice]])$(key,p).setAttribute('d',Array.from({length:101},(_,i)=>(i?'L':'M')+xy(i/100,m).join(' ')).join(''))
  const [x,y]=xy(t,choice);$('circle',p).setAttribute('cx',x);$('circle',p).setAttribute('cy',y);$('.ruler',p).setAttribute('d','M'+x+' 0V109')
 });$('#meal',s).setAttribute('aria-valuetext',t<.09?'До еды':t<.58?'После еды':'Позже')
}
function labControls(k){
 const mode=press('Чувствительность к инсулину',['Обычная','Сниженная'],+reduced)
 return '<p class="micro">Чувствительность к инсулину</p>'+mode+
 (k==='cell'?'<h3 class="phase"></h3><p class="answer"></p><div class="scrub">'+btn('play','Пуск','play','circle',true)+'<input class="timeline" type="range" min="0" max="1000" value="50" aria-label="Фаза клеточного ответа">'+btn('again','Повторить','reset','',true)+'</div><div class="steps">'+['Рецептор','Сигнал','GLUT4','Глюкоза'].map((p,i)=>'<button data-a="phase'+i+'">'+p+'</button>').join('')+'</div><p class="fine">Подача инсулина одинакова. Время, размеры и число молекул условны.</p>':
 '<div class="pick">'+organNames.map((n,i)=>'<button data-a="organ'+i+'">'+n+'</button>').join('')+'</div><p class="answer" aria-live="polite"></p><p class="fine">Стрелки показывают обмен через кровь. Размеры образцов условны.</p>')
}
const phases=['Связывание','Передача сигнала','Переносчики GLUT4','Вход глюкозы']
const phaseText=[
 ['Светлая молекула обозначает инсулин. Он связывается с рецептором снаружи клетки.','Здесь инсулина столько же. В этом примере рецептор по-прежнему связывает его.'],
 ['Внутри клетки сигнал передаётся дальше. Он помогает пузырькам с GLUT4 двигаться к мембране.','Внутри клетки сигнал передаётся слабее. К мембране направляется меньше пузырьков.'],
 ['Пузырьки сливаются с мембраной. Тёмно-красные белки GLUT4 оказываются на поверхности клетки.','С мембраной сливается меньше пузырьков. На поверхности оказывается меньше белков GLUT4.'],
 ['Через GLUT4 в мышцу поступает глюкоза. В модели глюкоза показана золотистыми точками.','За то же время в мышцу поступает меньше глюкозы. Перенос продолжается. Так может проявляться инсулинорезистентность.']
]
function dropLab(s){
 if(!s?.classList.contains('lab')||!s.ticket)return
 s.ticket=null
 if(s===sections[now]&&entry)leaveStudy()
 if(s.model){
  s.pose=s.model.snapshot()
  s.moment=s.model.time
  if(s.model===lab){cancelAnimationFrame(raf);lab=null}
  s.model.destroy();s.model=null
  // Browsers cap the number of live WebGL contexts. Retire only detached scenes.
  s.cleanup?.();s.cleanup=null
  const retired=$('canvas',s).getContext('webgl2')
  if(retired&&!retired.isContextLost())retired.getExtension('WEBGL_lose_context')?.loseContext()
 }
 s.cleanup?.()
 const can=$('canvas',s)
 if(!can.hidden){
   const clean=can.cloneNode(false)
   clean.removeAttribute('width');clean.removeAttribute('height')
   can.replaceWith(clean)
   $('.loading',s).hidden=false
 }
}
async function buildLab(s){
 if(s.ticket||$('.offline',s))return
 const k=screens[+s.dataset.n][5],id=s.ticket=Symbol(),current=()=>s.classList.contains('active')
 const update=()=>{if(current()){lab=s.model;updateLab()}}

 const can=$('canvas',s),status=$('.loading',s)
 try{
  const mod=await import(k==='cell'?'./cell/cell.js':'./map/map.js')
  if(s.ticket!==id)return
  const obj=mod.mount(can,p=>{
   if(s.ticket!==id)return
   s.selected=p
   if(scrollMode)story.pin(+s.dataset.n)
   if(current()){sel=p;updateLab()}
  })
  s.model=obj
  if(k==='cell'){
    obj.setResistance(s.weak);obj.seek(s.moment??(s.weak?.89:.08))
  }else{
    await obj.ready
    if(s.ticket!==id)return
    obj.setResistance?.(!!s.weak)
    obj.select(s.selected)
  }
  if(s.pose){if(k==='map')s.pose.focus=s.selected;obj.restore(s.pose)}
  status.hidden=true;update()
  const restore=()=>{if(s.ticket===id)status.hidden=true}
  const lost=()=>{if(s.ticket===id){status.hidden=false;status.textContent='Графика приостановлена. ';status.insertAdjacentHTML('beforeend',btn('reload','Загрузить заново','reset','line'))}}
  can.addEventListener('webglcontextrestored',restore);can.addEventListener('webglcontextlost',lost)
  s.cleanup=()=>{can.removeEventListener('webglcontextrestored',restore);can.removeEventListener('webglcontextlost',lost)}
 }catch(e){
  if(s.ticket!==id)return
  console.error(e)
  s.model?.destroy?.();s.model=null;can.hidden=true
  status.innerHTML='Объёмный режим недоступен. Показана иллюстрация.'+btn('reload','Повторить','reset','line')
  $('.viewer',s).hidden=true;$('.space',s).classList.add('offline')
  $('.space',s).insertAdjacentHTML('afterbegin','<img alt="Медицинская иллюстрация" src="art/'+screens[+s.dataset.n][3]+'.webp">')
  pauseTime=reduced?.89:.08
  if(k==='cell'){$('[data-a=play]',s).hidden=true;$('[data-a=again]',s).hidden=true}
  update()
 }
}
function updateLab(){
 let s=$('.active');if(!s?.classList.contains('lab'))return
 $$('.choices button',s).forEach((b,i)=>b.setAttribute('aria-pressed',i===+reduced))
 s.weak=reduced;s.selected=sel
 const out=$('.answer',s)
 if(ch===5){
   lab?.setResistance?.(reduced)
   $$('.pick button',s).forEach((b,i)=>b.setAttribute('aria-pressed',i===sel))
   const rel=$('.relations',s)
   rel.hidden=sel>=0||!lab||!!entry
   const endpoints=reduced?['Меньше глюкозы в мышцу','Выработка глюкозы снижается слабее','Секреция может расти','Распад жира тормозится слабее']:['Захват глюкозы','Снижение выработки глюкозы','Секреция инсулина','Замедление распада жира']
   rel.innerHTML=endpoints.map((v,i)=>'<span>'+v+'</span>').join('')
   out.textContent=sel<0?(reduced?'Если ткани слабее отвечают на инсулин, поджелудочная может усилить его выделение. Выберите ткань, чтобы увидеть её роль.':'Поджелудочная выделяет инсулин в кровь. Как на этот сигнал ответят три ткани? Выберите образец.'):response[sel][+reduced]
   if($('.offline img',s))$('.offline img',s).src='art/'+(['tile1','tile3','pancreas','tile4'][sel]||'hero')+'.webp'
   return
 }
 cancelAnimationFrame(raf)
 const t=lab?.time??pauseTime,idx=t<.19?0:t<.38?1:t<.72?2:3,live=!!lab?.playing
 let b=$('[data-a=play]',s),label=live?'Пауза':t>=1?'Ещё раз':'Пуск'
 if(label!==b.title){
  b.innerHTML=icon(live?'pause':t>=1?'reset':'play');b.title=label;b.setAttribute('aria-label',label)
 }
 let slider=$('.timeline',s);slider.value=Math.round(1000*t)
 if($('.phase',s).textContent!==phases[idx]||out.textContent!==phaseText[idx][+reduced]){
  $('.phase',s).textContent=phases[idx];out.textContent=phaseText[idx][+reduced]
  $$('.steps button',s).forEach((b,i)=>b.setAttribute('aria-pressed',i===idx))
  slider.setAttribute('aria-valuetext',phases[idx])
 }
 slider.oninput=()=>{
   if(scrollMode&&s!==sections[now])story.pin(+s.dataset.n)
   seek(slider.value/1000)
 }
 if(live)raf=requestAnimationFrame(updateLab)
}
function seek(t){
 const s=$('.active',stage)
 if(!s||screens[now][5]!=='cell')return
 s.moment=t;lab?.pause();pauseTime=t;lab?.seek(t);updateLab()
}
function play(){if(!lab)return;lab.playing?lab.pause():lab.play();updateLab()}
function view(){if(ch===4)lab?.resetView();else{sel=-1;lab?.reset();updateLab()}}
function study(){
 if(!lab||!$('.active .loading')?.hidden)return
 if(entry){leaveStudy();return}
 lab.pause?.();entry={sel,reduced,t:lab.time,camera:lab.snapshot()}
 $('.active').classList.add('exploring')
 const b=$('.active .os');b.innerHTML=icon('back')+'<span>К лекции</span>';b.title='К лекции';b.setAttribute('aria-label',b.title)
 $('.active canvas').focus({preventScroll:true});if(scrollMode)$('.active').scrollIntoView({block:'start'});updateLab()
}
function leaveStudy(){
 if(!entry)return
 reduced=entry.reduced;sel=entry.sel
 if(ch===4){lab.setResistance(reduced);seek(entry.t)}
 lab.restore(entry.camera)
 entry=null;$('.active').classList.remove('exploring')
 const b=$('.active .os');b.innerHTML=icon('eye')+'<span>Осмотреть</span>';b.title='Осмотреть';b.setAttribute('aria-label',b.title)
 updateLab()
}

const sourceList=ids=>'<ol class="sources">'+ids.map(x=>'<li value="'+x+'"><a target="_blank" rel="noopener noreferrer" href="'+refs[x-1][1]+'">'+refs[x-1][0]+'</a></li>').join('')+'</ol>'
function dismiss(){let v=$('video',panel);if(v){v.pause();v.removeAttribute('src');v.load()}panel.close();panel.replaceChildren();tab=null}
function popup(k){
 lab?.pause?.();$('.active video')?.pause()
 if(panel.open)dismiss()
 tab=k;let title,content
 if(k==='menu'){
  title="Главы лекции"
  content='<div class="toc">'+parts.map((p,i)=>'<div><p class="kicker">'+['I','II','III'][i]+' <i></i> '+p+'</p>'+chapters.slice(4*i,4*i+4).map((n,j)=>{let a=i*4+j;return '<button '+(ch===a&&now?'aria-current="true"':'')+' data-go="'+(2*a+1)+'"><b>'+pad(a+1)+'</b><span>'+n+'</span><small>'+times[2*a]+'</small></button>'}).join('')+'</div>').join('')+'</div><div class="last">'+btn('home','Обложка','back','line')+btn('film','Фильм','play','line')+btn('refs','Источники','note','line')+btn('help','Управление','help','line')+'</div>'
 }else if(k==='note'){
  title=now?chapters[ch]:'Заметки врача'
  const i=Math.max(0,now-1)
  content=(now?'':'<p>В лекции 12 глав. На каждый из 24 планов отведено время для разговора и показа. Переходите дальше, когда закончите объяснение. Фильм можно включить отдельно в конце.</p>')+
  '<p class="kicker">'+times[i]+' · '+times[i+1]+' <i></i> План '+pad(i+1)+' / 24</p><p class="reading">'+notes[i]+'</p><p class="kicker">К этой главе</p>'+sourceList(citations[ch])+'<div class="last">'+btn('refs','Все источники','note','line')+btn('help','Управление','help','line')+'</div>'
 }else if(k==='refs'){
  title="Материалы лекции"
  content='<p>Лекция для взрослых. Это учебные примеры. Выбор исследований и оценка результатов требуют индивидуальной консультации врача.</p><h3>Медицинские источники</h3>'+sourceList(refs.map((_,i)=>i+1))+
  '<h3>Клиническая редакция</h3><p>До показа пациентам требуется согласовать с врачом VERBA модель GLUT4 и пределы её упрощения, сценарии компенсации, показания и ограничения анализов, безопасность нагрузки.</p>'+
  '<h3>Визуальные материалы</h3><p>Степан Миллер · MILLER Studio для VERBA. Раскадровка Metabolic Intelligence, VERBA Heart, фильм VERBA IR v4. Сцену завтрака сняли Los Muertos Crew, <a href="https://www.pexels.com/license/" target="_blank" rel="noreferrer">Pexels</a>. Бытовой эпизод иллюстративный, состояние здоровья участников не описывается.</p><p>Анатомическая основа карты и фильма предоставлена BodyParts3D, The Database Center for Life Science (CC BY-SA 2.1 Japan) и Z-Anatomy (CC BY-SA 4.0). Адаптация MILLER Studio, <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>. <a target="_blank" href="./map/licence-anatomie.txt">Атрибуция</a>. Микроскопические процессы представлены в условном масштабе. В главах 9 и 11 использованы также иллюстрации, созданные с применением ИИ. Изображения людей не описывают состояние их здоровья. <a target="_blank" href="./OFL.txt">Лицензия шрифтов</a>.</p>'
 }else if(k==='help'){
  title="Как вести лекцию"
  content='<p>На телефоне и планшете листайте лекцию по вертикали. На компьютере используйте стрелки. Содержание позволяет сразу перейти к нужной главе.</p><p>В главах 05 и 06 начните движение пальцем по горизонтали для поворота модели. Вертикальное движение прокручивает страницу даже над моделью. Для масштаба используйте два пальца или колесо. На карте можно приостановить или повторить движение по стрелке. «Осмотреть» запоминает текущий шаг. «К лекции» возвращает объяснение на паузе.</p><div class="keys">'+[['← →','Предыдущий и следующий план'],['Пробел','Пуск и пауза процесса или видео'],['1 / 2','Первое и второе состояния'],['R','Исходный ракурс'],['+ / −','Приблизить или отдалить'],['N / M','Заметки врача и главы'],['F','На весь экран'],['Esc','Закрыть окно или выйти из осмотра']].map(([x,y])=>'<div><b>'+x+'</b>'+y+'</div>').join('')+'</div><p>Стрелки в области 3D управляют камерой. Чтобы продолжить лекцию с клавиатуры, верните фокус за пределы модели клавишей Tab.</p>'+btn('motion',less?'Включить плавные переходы':'Уменьшить движение','eye','line')
 }else if(k==='film'){
  title='Инсулинорезистентность'
  content='<video playsinline controls preload="metadata" src="art/verba-ir-v4.mp4" poster="art/breakfast.webp" aria-label="Фильм VERBA об инсулинорезистентности"><track kind="subtitles" src="art/subs.vtt" srclang="ru" label="Русский"></video>'
 }else if(k==='full'){
  title='Режим показа';content='<p>В этом окне браузер ограничил переход на весь экран. Можно скрыть вспомогательные элементы лекции и оставить стрелки. Чтобы вернуться, нажмите F или кнопку в правом верхнем углу.</p>'+btn('stage','Скрыть меню','full','pill')
 }else if(k==='why'){[title,content]=explain[screens[now][5]];content='<p class="reading">'+content+'</p>'+sourceList(citations[ch])}
 else return
 panel.className=k;panel.innerHTML='<div class="panelHead"><h2 id="panelTitle">'+title+'</h2>'+btn('close','Закрыть','cross','circle',true)+'</div>'+content
 panel.showModal();panel.scrollTop=0
 if(k==='film')$('video',panel).play().catch(()=>{})
}
function stageMode(on){
 document.body.classList.toggle('stageMode',on)
 const full=$('#menu [data-a=full]')
 full.title=on?'Вернуть меню':'Полный экран'
 full.setAttribute('aria-label',full.title)
}
async function fullscreen(){
 if(document.body.classList.contains('stageMode')){stageMode(false);return}
 try{const d=document,el=d.documentElement
  if(d.fullscreenElement||d.webkitFullscreenElement)await (d.exitFullscreen||d.webkitExitFullscreen).call(d)
  else await (el.requestFullscreen||el.webkitRequestFullscreen).call(el)
 }catch{popup('full')}
}
function excerpt(){let v=$('.active video');if(v){if(v.paused)v.play().catch(()=>{});else v.pause()}}
function act(a,b){
 if(['menu','note','refs','why','film','help'].includes(a)){popup(a);return}
 if(a.startsWith('set')){
   setChoice(+a.slice(3))
   // A switch can be tapped as soon as it enters the bottom of a phone screen.
   // Keep the explanation in view without capturing scroll or moving an aligned plan.
   if(scrollMode&&(now===18||now===22)){
     const s=sections[now]
     const last=$('.detail-key:not([hidden])',s)||$('.answer',s)
     const more=last.getBoundingClientRect().bottom-innerHeight+16
     if(more>1){
       const room=$('.choices',s).getBoundingClientRect().top-$('header').getBoundingClientRect().bottom-8
       if(room>0)window.scrollBy({top:Math.min(more,room),behavior:less?'instant':'smooth'})
     }
   }
   return
 }
 if(a.startsWith('organ')){let i=+a.slice(5);sel=i===sel?-1:i;lab?.select(sel);updateLab();return}
 if(a.startsWith('phase')){seek([.11,.3,.57,.89][+a.slice(-1)]);return}
 if(/^q\d/.test(a)){
  let state=b.getAttribute('aria-expanded')==='true'
  $$('.active .qList button').forEach(x=>{
    let open=x===b&&!state
    x.setAttribute('aria-expanded',open);$('small',x).hidden=!open
  });return
 }
 switch(a){
  case 'stage':dismiss();stageMode(true);break
  case 'reload':location.reload();break
  case 'close':dismiss();break
  case 'motion':less=!less;toggleMotion();dismiss();break
  case 'home':draw(0);break
  case 'back':draw(now-1);break
  case 'next':draw(now+1);break
  case 'full':fullscreen();break
  case 'flow':lab?.toggleFlow?.();break
  case 'play':play();break
  case 'again':seek(0);lab?.play();updateLab();break
  case 'explore':study();break
  case 'view':view();break
  case 'zoomin':lab?.nudge(0,0,1.2);break
  case 'zoomout':lab?.nudge(0,0,1/1.2);break
  case 'excerpt':excerpt();break
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b)return
 if(scrollMode&&b.closest('section'))story.pin(+b.closest('section').dataset.n)
 if(b.hasAttribute('data-go')){draw(+b.dataset.go);return}
 if(b.dataset.a)act(b.dataset.a,b)
})
panel.addEventListener('cancel',e=>{e.preventDefault();dismiss()})
panel.addEventListener('click',e=>{if(e.target===panel){let r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss()}})
document.addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey)return
 let k=e.key.toLowerCase()
 if(panel.open){if((tab==='menu'&&e.code==='KeyM')||(tab==='note'&&e.code==='KeyN'))dismiss();return}
 if(e.target.matches('input')&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','End','Home'].includes(e.key))return
 if(lab&&(e.target.matches('canvas')||entry)&&k.startsWith('arrow')){
    e.preventDefault();lab.nudge((k==='arrowright')-(k==='arrowleft'),(k==='arrowup')-(k==='arrowdown'),1);return
 }
 if(k==='arrowright'||k==='pagedown'){if(now<24)draw(now+1)}
 else if(k==='arrowleft'||k==='pageup'){if(now>0)draw(now-1)}
 else if(k==='home')draw(0)
 else if(k==='end')draw(24)
 else if(k==='escape'&&entry)leaveStudy()
 else if(k==='escape')stageMode(false)
 else if(['1','2','3','4'].includes(k))setChoice(+k-1)
 else if(e.code==='KeyR'&&lab)view()
 else if(e.code==='KeyN')popup('note')
 else if(e.code==='KeyM')popup('menu')
 else if(e.code==='KeyF')fullscreen()
 else if(lab&&['+','=','-','_'].includes(k))lab.nudge(0,0,['+','='].includes(k)?1.15:1/1.15)
 else if(k===' '&&ch===5&&lab&&!entry&&!e.target.matches('button,input'))lab.toggleFlow()
 else if(k===' '&&ch===4&&lab&&!e.target.matches('button,input'))play()
 else if(k===' '&&$('.active video'))excerpt()
 else if(k===' '&&!e.target.matches('button,input')&&now<24)draw(now+1)
 else return
 e.preventDefault()
})
let start
stage.addEventListener('touchstart',e=>{start=e.touches.length===1&&!e.target.closest('button,canvas,input,.space,video')?e.touches[0]:null},{passive:true})
stage.addEventListener('touchend',e=>{
 if(scrollMode||!start)return
 let t=e.changedTouches[0],x=start.clientX-t.clientX,y=start.clientY-t.clientY;start=null
 if(Math.abs(x)>58&&Math.abs(x)>Math.abs(y)*2)draw(Math.min(24,Math.max(0,now+Math.sign(x))))
},{passive:true})
document.addEventListener('visibilitychange',()=>{if(document.hidden){lab?.pause?.();$$('video').forEach(v=>v.pause())}})
window.addEventListener('hashchange',()=>draw(+location.hash.slice(1),false))

function setTheme(s){
 let dark=s.classList.contains('night')
 document.body.classList.toggle('dark',dark)
 $('meta[name=theme-color]').content=dark?'#170b0e':'#faf6ef'
}
function activate(n){
 if(now===n)return
 const prev=sections[now]
 if(entry)leaveStudy()
 if(prev){
  prev.classList.remove('active')
  $('video',prev)?.pause()
  prev.model?.pause?.()
  if(prev.model)prev.moment=prev.model.time
 }
 cancelAnimationFrame(raf)
 const s=sections[n]
 s.classList.add('active');setTheme(s)
 now=n;ch=Math.max(0,Math.ceil(n/2)-1)
 document.body.classList.toggle('home',n===0)
 document.body.dataset.plan=n
 choice=Number(s.dataset.choice)||0;lab=s.model||null
 reduced=s.weak;sel=s.selected;pauseTime=s.moment??(reduced?.89:.08)
 if(s.classList.contains('lab')){updateLab();buildLab(s)}
 if(!less&&[19,23].includes(n)&&!s.shown&&!panel.open){
  s.shown=true;$('video',s).play().catch(()=>{})
 }
 announce(true)
}
function launch(n){
 document.body.toggleAttribute('data-scroll-story',scrollMode)
 document.documentElement.classList.toggle('story',scrollMode)
 if(!scrollMode){draw(n,false);return}
 history.scrollRestoration='manual'
 $('footer').replaceChildren()
 sections=screens.map((d,i)=>{
  reduced=i%2===0;choice=i===15?1:0
  const s=makePlan(i);s.weak=reduced;s.selected=i===12?3:-1
  const k=d[5]
  if(interactions[k]||k==='chart')setChoice(choice,s)
  if(k==='cell'){
   const phase=i===9?0:3
   $('.phase',s).textContent=phases[phase]
   $('.answer',s).textContent=phaseText[phase][+reduced]
   $('.timeline',s).value=i===9?80:890
   $('.steps button[data-a=phase'+phase+']',s).setAttribute('aria-pressed',true)
  }
  if(k==='map'){
   $('.answer',s).textContent=i===11?'Поджелудочная выделяет инсулин в кровь. Как на этот сигнал ответят три ткани? Выберите образец.':response[3][1]
   if(i===12)$('[data-a=organ3]',s).setAttribute('aria-pressed',true)
  }
  const v=$('video',s)
  if(v){
   v.onended=()=>vstate(v,false);v.onpause=()=>vstate(v,false);v.onplay=()=>vstate(v,true)
   v.onloadeddata=()=>v.classList.add('ready')
   v.onerror=()=>{v.classList.remove('ready');$('figcaption',s).textContent=d[4]}
  }
  return s
 })
 stage.replaceChildren(...sections)
 initGraph()
 story=observeStory(sections,{focus:activate,mount:buildLab,unmount:dropLab,exit:()=>{sections=[]}})
 story.jump(n,false)
 document.fonts.ready.then(()=>{if(scrollMode&&now===n&&n>0)story.jump(n,false)})
}
function currentHash(){const n=Number(location.hash.slice(1));return Number.isInteger(n)&&n>0&&n<=24?n:0}
stage.addEventListener('pointerdown',e=>{
 if(!scrollMode||!e.target.closest('input,canvas'))return
 const s=e.target.closest('section')
 if(s)story.pin(+s.dataset.n)
},{passive:true,capture:true})
let rememberedWidth=innerWidth
window.addEventListener('resize',()=>{
 const next=useStory()
 if(scrollMode===next){
   if(scrollMode&&Math.abs(innerWidth-rememberedWidth)>48)story.jump(now,false)
   rememberedWidth=innerWidth;return
 }
 const n=now;rememberedWidth=innerWidth
 if(panel.open)dismiss()
 if(entry)leaveStudy()
 if(story)story.destroy()
 else {dropLab($('.active',stage));$('.active video')?.pause()}
 stage.replaceChildren();story=null;lab=null;now=-1;scrollMode=next;launch(n)
})
launch(currentHash())
