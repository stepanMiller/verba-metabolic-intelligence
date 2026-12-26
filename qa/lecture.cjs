// Run with 'node qa/lecture.cjs chromium' or 'node qa/lecture.cjs webkit'.
// Tests the checked-out dist only. No deployment or external page requests. Optional local captures on CI.
const { chromium, webkit } = require('playwright');
const { createServer } = require('node:http');
const { once } = require('node:events');
const fs = require('node:fs');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');
const engine = process.argv[2];
if (!['chromium', 'webkit'].includes(engine)) throw Error('Unsupported engine');
const root = fs.realpathSync(path.resolve(__dirname, '../dist'));
const mime = {js:'text/javascript',html:'text/html',css:'text/css',mp4:'video/mp4',webp:'image/webp',woff:'font/woff',vtt:'text/vtt'};
const server = createServer((req, res) => {
  try {
    const name = decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    const file = fs.realpathSync(path.join(root, name === '/' ? 'index.html' : name));
    if (!file.startsWith(root + path.sep)) throw Error('outside dist');
    const stat = fs.statSync(file);
    if (!stat.isFile()) throw Error('not a file');
    const size = stat.size;
    const headers = {'content-type':mime[path.extname(file).slice(1)] || 'application/octet-stream','accept-ranges':'bytes'};
    const m = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
    const start = m ? Number(m[1]) : 0, end = m?.[2] ? Math.min(+m[2],size-1) : size-1;
    if (start>end) return res.writeHead(416, {'content-range':'bytes */'+size}).end();
    if (m) headers['content-range']='bytes '+start+'-'+end+'/'+size;
    res.writeHead(m?206:200,{...headers,'content-length':end-start+1});
    if(req.method==='HEAD')return res.end();
    const input = fs.createReadStream(file,{start,end});
    input.on('error',()=>res.destroy()); res.on('close',()=>input.destroy()); input.pipe(res);
  } catch {res.writeHead(404).end()}
});
const rows = [], errors = new Set(), limits = new Set();
const log = s => { rows.push(s); console.log(s); };
const brief = e => String(e.message||e).split('\n')[0].slice(0,180);
const verify = (test,msg) => { if(!test)throw Error(msg); };
const run = async (browser,label,width,height,touch,base) => {
  const key = label+' '+width+'x'+height;
  const context = await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,
    locale:'ru-RU',deviceScaleFactor:1,serviceWorkers:'block'});
  const page=await context.newPage();
  page.setDefaultTimeout(6500);
  const issue = message=>errors.add(key+' '+message);
  const caveat = message=>limits.add(key+' '+message);
  const check = async (name,fn) => {
    try { return await fn(); } catch(e){ issue(name+' '+brief(e)); return false; }
  };
  page.on('pageerror',e=>issue('page '+brief(e)));
  page.on('response',r=>{if(r.status()>=400)issue('HTTP '+r.status()+' '+new URL(r.url()).pathname)});
  const browserErrors=[];
  page.on('console',e=>{if(e.type()==='error')browserErrors.push(e.text().slice(0,180))});
  await context.route('**/*',r=>/^(blob:|data:)/.test(r.request().url())||r.request().url().startsWith(base+'/')?r.continue():r.abort());
  const cdp = touch&&engine==='chromium'?await context.newCDPSession(page):null;
  const metrics={plans:0,gl:[],choices:0,gestures:[],maxOverflow:0,film:'unverified'};
  // Desktop keeps the original canvas mounted for both plans of a chapter.
  const section=n=>page.locator(touch?'section[data-n="'+n+'"]':'section.active');
  const capture=async(n,state='')=>{
    if(!process.env.GITHUB_ACTIONS||label!=='chromium')return;
    if(width!==1440&&width!==390&&![9,11,18,22].includes(n))return;
    if(touch&&(n===18||n===22)) {
      await delay(590);
      const below=await section(n).locator('.answer').evaluate(e=>Math.round(e.getBoundingClientRect().bottom-innerHeight));
      verify(below<3,'Answer falls outside viewport: '+below);
      await go(n);
    }
    await page.mouse.move(1,1);
    await delay((n===11||n===12||n===18)?990:720);
    await page.screenshot({type:'jpeg',quality:92,path:'captures/'+width+'x'+height+'-'+String(n).padStart(2,'0')+state+'.jpg'});
  };
  const pressed = button=>button.getAttribute('aria-pressed');
  async function gesture(rect, horizontal=false, pinch=false) {
    const x=rect.x+rect.width*(pinch ? .5 : .32), y=Math.min(height-27,rect.y+rect.height*.56);
    const length=Math.min(horizontal?rect.width*.35:height*.34, horizontal?width-x-8:y-12);
    verify(length>42,'Not enough visible gesture area');
    const dispatch=(type,i)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:
      type==='touchEnd'?[]:pinch?[1,2].map(id=>({id,x:x+(id===1?-1:1)*rect.width*(.10+.008*i),y})):
      [{id:1,x:x+(horizontal?i*length/10:0),y:y-(horizontal?0:i*length/10)}]});
    const before=await page.evaluate(()=>window.scrollY);
    await dispatch('touchStart',0);
    try{for(let i=1;i<=10;i++){await dispatch('touchMove',i);await delay(25)}}finally{await dispatch('touchEnd',10)}
    await delay(450);
    const distance=await page.evaluate(()=>window.scrollY)-before;
    if(horizontal)verify(Math.abs(distance)<8,'Rotation displaced page '+distance);
    else verify(distance>30,'Swipe did not advance page '+distance);
    metrics.gestures.push((pinch?'pinch':horizontal?'X':'Y')+Math.round(distance));
  }
  async function go(n) {
    if(touch) await section(n).evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
    else await page.keyboard.press('PageDown');
    await page.waitForFunction(n=>!!document.querySelector('section.active')&&+document.body.dataset.plan===n,n,{timeout:4500});
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))));
  }
  const glTest=async n=>{
    const s=section(n);
    await page.waitForFunction(n=>{
      const sp=+document.body.dataset.plan===n&&document.querySelector('section.active .space');
      return !!sp && (sp.classList.contains('offline')||sp.querySelector('.loading')?.hidden||!sp.querySelector('.loading'));
    },n,{timeout:22000});
    if(await s.locator('.offline').count()){
      if(metrics.gl2)throw Error('WebGL2 available, but scene fallback');
      caveat('WebGL2 unavailable on runner, fallback only '+n);return;
    }
    const canvas=s.locator('canvas');
    if(n===11){
      await page.waitForFunction(()=>!!document.querySelector('section.active .exchange:not([hidden])'));
    }
    const g=await canvas.evaluate(c=>{
      const gl=c.getContext('webgl2');
      return {w:gl?.drawingBufferWidth,h:gl?.drawingBufferHeight,lost:gl?.isContextLost(),touch:getComputedStyle(c).touchAction};
    });
    verify(g.w>0&&g.h>0&&!g.lost,'WebGL2 buffer unavailable '+JSON.stringify(g));
    if(touch)verify(g.touch.includes('pan-y')||g.touch==='auto','Canvas blocks vertical touch '+g.touch);
    metrics.gl.push(n+'@'+g.w+'x'+g.h);
    await capture(n);
    if(n===9||n===11){
      const toggle=s.locator('[data-a="set1"]');
      await toggle.click();verify(await pressed(toggle)==='true','Response toggle');
      if(n===9){
        const phase=s.locator('[data-a="phase2"]');await phase.click();
        verify(await pressed(phase)==='true'&&(await s.locator('.phase').innerText()).includes('GLUT4'),'GLUT4 phase');
        const play=s.locator('[data-a="play"]'), line=s.locator('.timeline');
        const pos=await line.inputValue(); await play.click();
        await page.waitForFunction(pos=>document.querySelector('section.active .timeline')?.value!==pos,pos);
        await play.click();
      }else{
        const flow=s.locator('[data-a="flow"]');
        // Start a fresh full cycle instead of racing the end of the initial animation.
        await page.waitForFunction(()=>document.querySelector('section.active [data-a=flow]')?.title.startsWith('Повторить'),null,{timeout:12000});
        await flow.click();
        verify((await flow.getAttribute('title')).startsWith('Приостановить'),'Flow did not replay');
        await flow.click();
        verify((await flow.getAttribute('title')).startsWith('Продолжить'),'Flow did not pause');
        await flow.click();
        verify((await flow.getAttribute('title')).startsWith('Приостановить'),'Flow did not resume');
        metrics.flow=true;
        for(let i=0;i<4;i++){
          const organ=s.locator('[data-a="organ'+i+'"]');
          if(await pressed(organ)!=='true')await organ.click();
          verify(await pressed(organ)==='true','Organ '+i);
          if(width===1440||width===390)await capture(n,'-organ'+i);
        }
        await s.locator('[data-a=view]').click();
        await page.waitForFunction(()=>{
          const rel = document.querySelector('section.active .relations');
          return rel&&!rel.hidden&&getComputedStyle(rel).opacity==='1'&&!document.querySelector('section.active canvas[data-returning]');
        });
        verify((await s.locator('.relations span').count())===4,'Map overview labels');
      }
      if(cdp){
        await go(n);
        await delay(400);
        const box=await canvas.boundingBox();
        verify(box&&box.width>50&&box.height>50,'Invisible canvas');
        const pose=()=>s.evaluate(el=>el.model.snapshot());
        const start=await pose();
        await check('rotate '+n,async()=>{
          await gesture(box,true);
          const rotated=await pose();
          verify(JSON.stringify(rotated.turns??rotated.yaw)!==JSON.stringify(start.turns??start.yaw),'Pose unchanged on horizontal drag');
        });
        await check('pinch '+n,async()=>{
          await gesture(box,true,true);
          verify((await pose()).zoom>start.zoom,'Zoom unchanged on pinch');
        });
        await gesture(box);
      }
    }
  }
  try{
    await page.goto(base+'/',{waitUntil:'domcontentloaded'});
    await section(0).locator('h1').waitFor();
    Object.assign(metrics,await page.evaluate(async()=>{
      await document.fonts.ready;
      const a=document.createElement('video');
      const gl=document.createElement('canvas').getContext('webgl2');
      const info={readyMS:Math.round(performance.now()),gl2:!!gl,codec:!!a.canPlayType('video/mp4; codecs="avc1.42E01E"'),
        story:document.body.hasAttribute('data-scroll-story'),width:innerWidth};
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
      return info;
    }));
    Object.assign(metrics,await page.evaluate(()=>{
      const resources=performance.getEntriesByType('resource');
      const scriptOrModel=resources.filter(r=>/\/(cell|map)\//.test(r.name));
      return {initialBytes:resources.reduce((sum,r)=>sum+r.transferSize,0),modelRequestsAtCover:scriptOrModel.length};
    }));
    verify(metrics.modelRequestsAtCover===0,'Model resources fetched on cover');
    verify(metrics.story===touch,'Unexpected scroll-story mode '+JSON.stringify(metrics));
    await check('author',async()=>{
      const ok=await page.evaluate(()=>[...document.querySelectorAll('body *')].some(el=>{
        if(![...el.childNodes].some(t=>t.nodeType===3&&t.textContent.includes('Кондальская')))return false;
        const b=el.getBoundingClientRect(),css=getComputedStyle(el);
        return b.width>10&&b.height>5&&b.top>=0&&b.bottom<=innerHeight+2&&css.visibility==='visible'&&css.opacity!=='0';
      }));
      verify(ok,'Credit hidden or outside first viewport');
    });
    if(touch){
      const ordered=await page.locator('section[data-n]').evaluateAll(a=>a.length===25&&a.every((s,i)=>
        +s.dataset.n===i&&s.offsetHeight>30&&(!i||s.getBoundingClientRect().top>a[i-1].getBoundingClientRect().top)));
      verify(ordered,'Cover + 24 vertically ordered plans expected');
    }
    await check('film',async()=>{
      await page.locator('[data-a="film"]:visible').first().click();
      try{
        const v=page.locator('dialog video');await v.waitFor();
        if(!metrics.codec){caveat('H.264 not reported by engine');metrics.film='no H.264';return}
        await page.waitForFunction(()=>{const v=document.querySelector('dialog video');return !!v&&(v.error||v.currentTime>.1&&v.videoWidth>0)},null,{timeout:12000});
        const f=await v.evaluate(v=>({duration:v.duration,w:v.videoWidth,err:v.error?.code}));
        verify(f.duration>65&&f.duration<68&&f.w>0&&!f.err,'MP4 '+JSON.stringify(f));metrics.film=f.duration;
      }finally{await page.keyboard.press('Escape')}
    });
    verify((await page.locator('section.lab').evaluateAll(els=>els.every(s=>!s.ticket&&!s.model))),'Unexpected eager WebGL');
    metrics.lazy=true;
    await capture(0);
    if(cdp)await check('swipe',()=>gesture({x:0,y:0,width,height}));
    for(let n=1;n<=24;n++){
      const reached=await check('plan '+n,async()=>{
        await go(n);
        const s=section(n);
        const info=await s.evaluate(el=>{
          if(el.dataset.n!==document.body.dataset.plan)throw Error('Mismatched displayed plan');
          const h=el.querySelector('h2'),box=h?.getBoundingClientRect();
          return {heading:h?.textContent?.trim(),layout:!!box&&box.width>0&&box.height>0&&box.left>=-2&&box.right<=innerWidth+2,
            overflow:Math.max(0,document.documentElement.scrollWidth-document.documentElement.clientWidth),
            broken:[...el.querySelectorAll('img')].some(i=>i.complete&&i.currentSrc&&!i.naturalWidth)};
        });
        metrics.maxOverflow=Math.max(metrics.maxOverflow,info.overflow);
        verify(info.heading&&info.layout&&!info.broken&&info.overflow<=2,JSON.stringify(info));
        metrics.plans++;return true;
      });
      if(!reached){if(!touch)break;continue}
      if(n>=9&&n<=12)await check('3D '+n,()=>glTest(n));
      if((n<9||n>12)&&![18,22].includes(n))await capture(n);
      const counts={2:3,4:2,7:2,13:2,15:3,16:2,18:4,19:2,21:2,22:3};
      if(counts[n])await check('switch '+n,async()=>{
        if(touch&&[18,22].includes(n))await delay(670);
        const s=section(n),choices=s.locator('.choices button');
        const count=await choices.count();
        verify(count===counts[n],'Choices '+count);
        const answers=new Set(),riskRows=[];
        for(let i=0;i<count;i++){
          const b=choices.nth(i);await b.click();verify(await pressed(b)==='true','Option '+i);metrics.choices++;
          answers.add((await s.locator('.answer').innerText()).trim());
          const art={18:['pressure','lipids','smoke','family'],22:['walk','food','sleep']}[n];
          if(art){
            await capture(n,'-'+art[i]);
            if(n===18)riskRows.push(await s.locator('.choices').evaluate(el=>el.offsetTop));
            const im=s.locator('.artwork');
            verify(await im.getAttribute('src')==='art/'+art[i]+'.webp','Illustration '+i);
            verify(await im.evaluate(async el=>{await el.decode();return el.naturalWidth>0&&el.getBoundingClientRect().width>0}),'Broken image '+i);
          }
        }
        verify(!answers.has('')&&answers.size===count,'Expected different explanations');
        if(n===18){
          metrics.riskRowShift=Math.max(...riskRows)-Math.min(...riskRows);
          verify(metrics.riskRowShift<=1,'Risk switch displacement '+riskRows.join(','));
        }
        if(n===15){
          const graph=s.locator('input[type="range"]');
          await graph.press('End');verify(await graph.inputValue()==='100','Timeline');
          verify(await s.locator('.plot .trace[d]').count()===2,'Glucose and insulin curves');
        }
      });
      if(n===14&&touch)await check('offscreen release',async()=>{
        await page.waitForFunction(()=>[...document.querySelectorAll('section.lab')].every(s=>!s.model&&!s.ticket));
        metrics.released=true;
      });
      if(n===24)await check('questions',async()=>{
        const q=section(24).locator('.qList button');verify(await q.count()===3,'Question count');
        for(let i=0;i<3;i++){
          const b=q.nth(i);await b.click();
          verify(await b.getAttribute('aria-expanded')==='true'&&await b.locator('small').isVisible(),'Question '+i);
        }
      });
    }
    if(!touch&&label==='Chrome')await check('end of film',async()=>{
      await section(24).locator('[data-a=film]').click();
      await page.waitForFunction(()=>document.querySelector('dialog video').currentTime>.05);
      await page.locator('dialog video').evaluate(v=>{v.currentTime=v.duration-1.2});
      await page.waitForFunction(()=>document.querySelector('dialog video').ended);
      await page.keyboard.press('Escape');metrics.endOfFilm=true;
    });
    if(touch&&metrics.gl.length===4)await check('restore after rotation',async()=>{
      await go(9);
      await page.waitForFunction(zoom=>document.querySelector('section.active')?.model?.snapshot().zoom>=zoom,cdp?1.01:0.1);
      verify(await pressed(section(9).locator('[data-a="set1"]'))==='true','Lost response after re-entry');
      await page.setViewportSize({width:height,height:width});
      await page.waitForFunction(w=>innerWidth===w&&+document.body.dataset.plan===9,height);
      await delay(500);
      verify(await section(9).evaluate(e=>e.classList.contains('active')&&Math.abs(e.getBoundingClientRect().top)<6),'Rotation changed plan');
      await go(11);
      await page.waitForFunction(()=>document.querySelector('section.active')?.model&&document.querySelector('section.active .loading').hidden);
      verify(await pressed(section(11).locator('[data-a="set1"]'))==='true','Lost map response after re-entry');
      await page.setViewportSize({width,height});await delay(450);
      verify(await section(11).evaluate(e=>e.classList.contains('active')&&Math.abs(e.getBoundingClientRect().top)<6),'Map orientation changed plan');
      metrics.returnAndRotate=true;
    });
  }catch(e){issue(brief(e))}finally{
    if(browserErrors.length)log(key+' console '+[...new Set(browserErrors)].slice(0,3).join(' | '));
    log(key+' '+JSON.stringify(metrics));await context.close();
  }
};
(async()=>{
  server.listen(0,'127.0.0.1');await once(server,'listening');
  const base='http://127.0.0.1:'+server.address().port;
  const sizes=[[1440,900,false],[390,844,true],[844,390,true],[820,1180,true],[1180,820,true]];
  const runEngine=async(name,sizes,channel)=>{
    const browser=await ({chromium,webkit})[engine].launch({channel,headless:true,
      args:engine==='chromium'?['--enable-unsafe-swiftshader','--use-angle=swiftshader']:[]});
    try{
      log(name+' '+browser.version()+' · Linux emulation only');
      for(const [w,h,t] of sizes) await run(browser,name,w,h,t,base);
    }finally{await browser.close()}
  };
  const group = process.argv[3]||'all';
  const selected = sizes.filter(([,h],i)=>group==='all'||(group==='desktop'?i===0:group==='phone'?i===1||i===2:i===3||i===4));
  await runEngine(engine,selected);
  if(engine==='chromium'&&(group==='all'||group==='desktop')){
    if(fs.existsSync('/opt/google/chrome/chrome'))await runEngine('Chrome',[sizes[0]],'chrome');
    else limits.add('Stable Chrome absent from runner');
  }
})().catch(e=>errors.add(brief(e))).finally(()=>{
  server.close();server.closeAllConnections();
  for(const s of limits)log('::warning::'+s);
  for(const s of errors)log('::error::'+s);
  log('Failures '+errors.size+' · limits '+limits.size);
  if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,'\n### '+engine+' · VERBA 1.1\n\n```text\n'+rows.join('\n')+'\n```\n');
  if(errors.size)process.exitCode=1;
});
