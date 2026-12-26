// VERBA | Four tissue specimens. All surfaces are rendered from local meshes.
const vertex=`#version 300 es
precision highp float;
precision highp int;
layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
layout(location=2) in float ambient;
layout(location=3) in vec2 tile;
layout(location=4) in vec2 props;
out vec3 Nw,P,local;
out vec2 uv;
out float ao,tint;
flat out int part;
uniform mat3 rot;
uniform vec4 pos;
uniform float aspect,depth;
void main(){
 local=point;
 Nw=rot*normal;
 P=rot*point;
 uv=tile;
 ao=ambient;
 part=int(props.x+.5);
 tint=props.y/255.;
 float z=P.z*pos.z;
 gl_Position=vec4((P.x*pos.z+pos.x)/aspect,P.y*pos.z+pos.y,-.102*z+depth,1.-z*.15);
}
`;
const fragment=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec3 Nw,P,local;
in vec2 uv;
in float ao,tint;
flat in int part;
uniform int organ;
uniform mat3 rot;
uniform vec4 pos;
uniform sampler2D grains,skin,thread,pan,finish,plexus;
uniform float motion;
out vec4 color;
float sat(float x){return clamp(x,.0,1.);}
float sq(float x){return x*x;}
float lobe(vec3 n,vec3 v,vec3 l,float w){
 vec3 h=normalize(v+l);
 float nl=sat(dot(n,l)),nv=max(.055,dot(n,v)),nh=sat(dot(n,h));
 float d=1.-nh*nh*(1.-w);
 float f=.025+.975*pow(1.-sat(dot(v,h)),5.);
 float k=nl*sqrt(w+nv*nv*(1.-w))+nv*sqrt(w+nl*nl*(1.-w));
 return nl*f*w/(6.2832*d*d*max(k,.008));
}
float wrap(float dotV,float x){return sat((x+dotV)/(1.+x));}
void main(){
 vec3 N=normalize(Nw);
 vec3 V=normalize(vec3(0.,.02,5.8)-P*pos.z);
 vec3 L=normalize(vec3(-1.97,3.38,3.12)-P);
 vec3 bounce=normalize(vec3(3.17,1.52,.61)-P);
 vec3 soft=normalize(vec3(3.72,-1.46,2.61)-P);
 vec3 strip=normalize(vec3(-2.21,1.75,-1.32)-P);
 vec3 source=normalize(vec3(-1.18,.16,3.05)-P);
 vec2 a=vec2(local.x+.40*local.z,local.y-.45*local.z);
 vec2 b=vec2(local.x*.55-local.y*.63+.22*local.z,local.z*1.12+.41*local.y);
 vec3 g=texture(grains,2.62*a,-.38).rgb-.5;
 vec3 cloud=texture(grains,b*1.14,-.22).rgb-.5;
 vec3 hi=texture(grains,b*4.8+.034*g.rb,-.62).rgb-.5;
 vec3 n=texture(skin,.96*a+.013*cloud.rb,-.40).rgb-.5;
 vec3 s=texture(skin,2.11*b+.012*g.rg,-.48).rgb-.5;
 vec3 detail=n*.72+s*.54;
 float back=sat(1.-dot(N,V));
 float headlight=sat(dot(N,L));
 vec3 M=N;
 vec3 base;
 float rough=.0053,spec=.76,fill=.26,ss=.38;
 vec3 under=vec3(.33,.075,.026);
 float ambient=clamp(ao,.0,1.);
 float blood=0.;
 if(organ==2){
  vec3 al=texture(pan,uv,-.42).rgb;
  vec3 nt=texture(finish,uv,-.33).rgb*2.-1.;
  vec3 relief=rot*vec3(nt.x,nt.z,-nt.y);
  M=normalize(mix(N,relief,smoothstep(0.,.014,min(uv.x,1.-uv.x))*.94));
  float end=1.-smoothstep(-.975,-.918,local.x);
  if(end>0.){
   vec2 pole=vec2(.36-.50*local.z,.993-.51*local.y);
   vec3 cap=textureLod(pan,pole,.6).rgb;
   al=mix(al,cap,end);
   vec3 grad=textureLod(finish,pole,.45).xyz-textureLod(finish,pole,6.1).xyz;
   M=normalize(mix(M,N+rot*vec3(.0,grad.z,grad.x)*1.85,end));
  }
  M=normalize(M+.13*g+.102*hi);
  base=al*vec3(1.075,1.012,.94)*(1.+.084*hi.g-.045*cloud.g);
  rough=.00246+.0014*hi.b;spec=1.12;
  ss=.52;fill=.295;under=vec3(.42,.195,.08);
 }else if(organ==0){
  vec2 fibre=vec2(uv.x*1.54,uv.y*2.23);
  vec2 section=texture(thread,fibre+vec2(.5,.64),-.35).rb-.5;
  vec3 st=texture(thread,fibre+vec2(.005,.002)*section.xy,-.5).rgb-.5;
  vec3 sheen=texture(thread,vec2(uv.x*.62,uv.y*1.71)+vec2(st.b*.018,section.x*.003),-.42).rgb-.5;
  if(part==1){
   st=texture(thread,vec2(uv.x+.337*tint,uv.y*.093+tint),-.6).rgb-.5;
   sheen.g*=.41;
   sheen.b+=.27*sin(4.57*uv.x+4.22*tint)*tint;
  }
  vec3 tangent=normalize(rot*vec3(1.,.12-.31*(local.x+.2)+.22*sin(3.*local.x),.15));
  vec3 crossfall=normalize(cross(N,tangent));
  float shine=st.r+.59*sheen.r+.27*sheen.g;
  M=normalize(N+crossfall*(shine*.57+st.b*.34)+rot*(hi*.088+g*.049));
  float fascicle=st.b*.82+st.g*.61+sheen.b*.60;
  float pale=sat(.04+.60*sheen.b+.20*fascicle+.24*st.r);
  if(part==0)pale=sat(pale+tint*(.87+.245*st.g));
  vec3 meat=vec3(.69,.161,.142)+vec3(.266,.106,.076)*fascicle;
  if(part==1)meat+=vec3(.036,.008,.004)+vec3(.117,.046,.042)*(tint-.5);
  base=mix(meat,vec3(1.0,.838,.717),pale)*(.918+.27*shine+.21*fascicle+.112*g.r+.15*detail.r);
  if(part==2)base=vec3(.905,.614,.491)*(.821+.08*g.r);
  rough=.0037+.001*st.b+.002*hi.g;spec=1.08;
  ss=.33;fill=.24;
  under=vec3(.37,.065,.025);
 }else if(organ==1){
  float pigment=detail.r+.6*g.r+.87*cloud.g+.47*s.b;
  float trace=sat((n.g-.027)*2.41+sat(s.g)*.69);
  M=normalize(N+rot*(g*.153+hi*.091+vec3(s.g,n.b,s.r)*.061));
  vec3 liver=vec3(.512,.141,.148)+vec3(.168,.044,.035)*pigment+vec3(.085,.028,.036)*detail.b;
  liver=mix(liver,vec3(.713,.226,.182),trace*.33);
  base=liver*(1.+.072*hi.g+.082*s.b-.045*cloud.b);
  if(part==1)base=mix(base,vec3(.90,.628,.489)*(.91+.18*cloud.g),.75);
  if(part==2)base=vec3(.40,.43,.231)*(.86+.24*cloud.g);
  rough=.0037+.002*hi.r+.0024*cloud.g;spec=.91;
  fill=.29;ss=.28;under=vec3(.262,.063,.043);
 }else{
  float lobules=.69*n.b+.35*s.b+.35*cloud.g-.79*hi.b;
  float bead=sat(.52+lobules-.67*n.g);
  vec3 gel=mix(vec3(.848,.501,.209),vec3(.933,.828,.512),bead);
  float vein=sat((n.g-.108)*2.35+smoothstep(.17,.48,s.g)*.51);
  base=mix(gel,vec3(.91,.39,.24),.45*vein);
  base*=.96+.155*(tint-.42)+.083*s.r+.095*g.b;
  spec=.98;rough=.0033+.002*g.g;
  under=vec3(.47,.224,.057);ss=.51;fill=.26;
  M=normalize(N+rot*(g*.239+hi*.153+vec3(s.g,n.b,s.r)*.21));
  vec2 stroma=(uv-.5)*vec2(4./2.2,4./1.342)+.5;
  vec3 vessel=texture(plexus,stroma+.004*hi.rb+.003*n.rg,-.20).rgb;
  float coverage=smoothstep(-.12,.11,local.z);
  float stain=coverage*vessel.r;
  base=mix(base,vec3(.763,.205,.13)*(.977+.17*n.r+.09*hi.g),stain*.83);
  M=normalize(M+rot*vec3((vessel.bg-.5)*.38,.0)*coverage);
  spec*=1.-.13*stain;
 }
 float nl=dot(N,L),bl=dot(N,bounce),sl=dot(N,soft);
 float keyReturn=.67*wrap(nl,ss)+.14*wrap(dot(M,L),ss*.83);
 float face=sat(dot(N,V));
 float light=.187+keyReturn+.255*wrap(bl,.36)+fill*wrap(sl,ss)+.068*face;
 float occlusion=(organ==0&&part==1)?.55+.45*ambient:.34+.66*ambient;
 vec3 scatter=under*(.39*(1.-headlight)+.16*sq(back)+.17*(1.-ambient));
 vec3 c=(base*light*vec3(1.009,.98,.965)+scatter)*occlusion;
 c+=vec3(.076,.022,.009)*(.6+.4*sat(dot(N,strip)))*sq(back)*ambient;
 float rim=wrap(dot(N,strip),.11);
 c+=vec3(.12,.069,.025)*rim;
 float dry=.0018*motion;
 float varnish=.91*lobe(M,V,L,rough+.002+dry)+.47*lobe(M,V,soft,rough+.0018+dry)+.26*lobe(M,V,source,rough+.0013+dry);
 varnish+=.57*lobe(M,V,bounce,.00285+dry)+.63*lobe(M,V,strip,.0038+dry);
 vec3 energy=c*c+spec*(.31+.69*ambient)*varnish*vec3(1.,.935,.83);
 c=sqrt(max(energy,vec3(0.)));
 c=c/(1.+.15*max(vec3(.0),c-.77));
 
 color=vec4(c,pos.w);
}
`;
const backVertex=`#version 300 es
precision highp float;
out vec2 q;
void main(){
 q=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
 gl_Position=vec4(q,1.,1.);
}
`;
const backFragment=`#version 300 es
precision highp float;
in vec2 q;
uniform float focus,aspect;
uniform sampler2D grains;
out vec4 color;
void main(){
 vec2 p=q*vec2(aspect,1.);
 vec3 bloom=vec3(.142,.054,.043)*exp(-dot(p-vec2(-.42,.42),p-vec2(-.42,.42))*.78);
 vec3 dust=texture(grains,p*.82).rgb-.5;
 vec3 c=vec3(.064,.023,.031)+bloom*.71+vec3(.031,.011,.016)*max(0.,1.-dot(q,q));
 c+=vec3(.017)*dust.g;
 c+=vec3(.034,.014,.011)*exp(-dot(p,p)*1.2)*focus;
 color=vec4(c,1.);
}
`;
const mix=(a,b,r)=>a+(b-a)*r;
const limit=(x,a,b)=>Math.max(a,Math.min(x,b));
const initial=()=>[[0,0],[0,0],[0,0],[0,0]];
function turn(yaw,pitch,roll){
 const c=Math.cos(yaw),s=Math.sin(yaw),d=Math.cos(pitch),t=Math.sin(pitch),z=Math.cos(roll),w=Math.sin(roll);
 return [c*z,d*w+t*s*z,t*w-d*s*z, -c*w,d*z-t*s*w,t*z+d*s*w, s,-t*c,d*c];
}
// A support estimate keeps the specimens inside their own fields during orbit.
function fitView(xyz,m,x,y,w,h,bounds){
 const padX=.99*w,padY=.99*h;
 const left=x===0?-padX:x<0?-padX:0,right=x===0?padX:x<0?0:padX;
 const bottom=bounds?.[0]??(y===0?-padY:y<0?-padY:0),top=bounds?.[1]??(y===0?padY:y<0?0:padY);
 const dl=x-left,dr=right-x,db=y-bottom,dt=top-y;
 let factor=0;
 for(let j=0;j<xyz.length;j+=33){
   const a=xyz[j],b=xyz[j+1],c=xyz[j+2];
   const X=m[0]*a+m[3]*b+m[6]*c,Y=m[1]*a+m[4]*b+m[7]*c;
   const Z=.15*(m[2]*a+m[5]*b+m[8]*c);
   factor=Math.max(factor,(X+Z*right)/dr,(-X-Z*left)/dl,(Y+Z*top)/dt,(-Y-Z*bottom)/db);
 }
 return .971/factor;
}
function layout(a,weights,turns=initial(),zoom=1,assets=null,rows=null){
 const all=weights.reduce((s,v)=>s+v,0);
 return weights.map((v,i)=>{
   const row=rows?.[i<2?0:1];
   const h=row?(row[0]+row[1])*.5:[.46,.462,-.466,-.468][i],x=[-.493,.486,-.484,.488][i]*a;
   const near=all-v, scale=Math.min(.433*a,[.91,.647,.91,.72][i]);
   const rot=turn(turns[i][0]+[-.19,-.04,-.075,-.16][i],turns[i][1]+[.07,.045,.064,-.12][i],[.108,.047,-.013,-.045][i]);
   const close=Math.min(.833*a,[1.74,1.24,1.84,1.43][i]);
   let overview=scale*(1+(zoom-1)*.276);
   let fitted=close;
   if(assets){
     if(v<1)overview=Math.min(overview,fitView(assets[i].xyz,rot,x,h,a,1,row));
     if(v>0)fitted=Math.min(fitted,fitView(assets[i].xyz,rot,0,0,a,1));
   }
   const size=mix(overview*(1-.26*near),Math.min(3.10,fitted*zoom),v);
   const r=(1-v)*(1+1.3*near*near);
   return {rot,pos:[x*r,h*r,size,Math.max(0,1-1.56*near)],depth:.28*near-.035*v};
 });
}
function preparePart(buffer){
 const [count,full,quick]=new Uint32Array(buffer,0,3);
 const base=12+16*count;
 if(!count||base+2*(full+quick)!==buffer.byteLength)throw Error("Неверные данные 3D-модели");
 const packed=new Int16Array(buffer,12,count*8);
 const xyz=new Float32Array(count*3);
 for(let n=0,m=0;n<count*8;n+=8){
   xyz[m++]=packed[n]/32767;xyz[m++]=packed[n+1]/32767;xyz[m++]=packed[n+2]/32767;
 }
 return {full,quick,xyz,vertices:new Uint8Array(buffer,12,16*count),elements:new Uint16Array(buffer,base),hit:new Uint16Array(buffer,base+full*2,quick)};
}
// Pick the projected silhouette of the interactive LOD, retaining the exact camera pose.
function intersects(part,view,u,v){
 const m=view.rot,[px,py,k]=view.pos,xyz=part.xyz,index=part.hit;
 if(Math.abs(px-u)>k*1.62||Math.abs(py-v)>k*1.42)return false;
 const projected=part.projection??=(new Float32Array(xyz.length));
 for(let i=0;i<xyz.length;i+=3){
  const x=xyz[i],y=xyz[i+1],z=xyz[i+2];
  const w=1-.15*k*(m[2]*x+m[5]*y+m[8]*z);
  projected[i]=k*(m[0]*x+m[3]*y+m[6]*z)+px-u*w;
  projected[i+1]=k*(m[1]*x+m[4]*y+m[7]*z)+py-v*w;
 }
 for(let j=0;j<index.length;j+=3){
  const a=3*index[j],b=3*index[j+1],c=3*index[j+2];
  const x=projected[a],y=projected[a+1],X=projected[b],Y=projected[b+1];
  if(x*Y-y*X<=0)continue;
  if(X*projected[c+1]-Y*projected[c]>0&&projected[c]*y-projected[c+1]*x>0)return true;
 }
 return false;
}
const surfaces=['weave','derma','striations','capsule','coat-0','plexus'];
const units=['grains','skin','thread','pan','finish','plexus'];
async function loadPart(i,signal){
 const file=await fetch(new URL('./part'+i+'.bin',import.meta.url),{signal});
 if(!file.ok)throw Error('Не удалось получить 3D-модель '+(i+1));
 let data=await file.arrayBuffer();
 if(new DataView(data).getUint16(0)===0x1f8b){
   const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'));
   data=await new Response(stream).arrayBuffer();
 }
 return preparePart(data);
}
async function loadSurface(name,signal){
 const img=new Image();
 signal.throwIfAborted?.();
 const stop=()=>img.removeAttribute('src');
 signal.addEventListener('abort',stop,{once:true});
 try{
  img.src=new URL('./'+name+'.webp',import.meta.url).href;
  await img.decode();return img;
 }finally{signal.removeEventListener('abort',stop)}
}
function buildGPU(gl,parts,images){
 const cleanup=[];
 function allocate(kind,...args){
   const id=gl['create'+kind](...args);
   if(!id)throw Error('WebGL: '+kind);
   cleanup.push(()=>gl['delete'+kind](id));
   return id;
 }
 function program(v,f,names){
  const pg=allocate('Program');
  for(const [type,src] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
   const sh=allocate('Shader',type);gl.shaderSource(sh,src);gl.compileShader(sh);
   if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
   gl.attachShader(pg,sh);
  }
  gl.linkProgram(pg);
  if(!gl.getProgramParameter(pg,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pg));
  gl.useProgram(pg);
  const uniforms={};
  for(const n of names)uniforms[n]=gl.getUniformLocation(pg,n);
  return {pg,...uniforms};
 }
 function buffer(type,data){
  const b=allocate('Buffer');
  gl.bindBuffer(type,b);gl.bufferData(type,data,gl.STATIC_DRAW);
 }
 function destroy(){
   gl.bindVertexArray(null);gl.useProgram(null);
   while(cleanup.length)cleanup.pop()();
 }
 try {
   const bg=program(backVertex,backFragment,['aspect','focus','grains']);
   gl.uniform1i(bg.grains,0);
   const surface=program(vertex,fragment,['rot','pos','aspect','depth','organ','motion',...units]);
   gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
   gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
   const tex=images.map((img,i)=>{
    const t=allocate('Texture');
    gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,i<3?gl.REPEAT:gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.uniform1i(surface[units[i]],i);
    return t;
   });
   const vao=parts.map(part=>{
    const id=allocate('VertexArray');gl.bindVertexArray(id);
    buffer(gl.ARRAY_BUFFER,part.vertices);buffer(gl.ELEMENT_ARRAY_BUFFER,part.elements);
    const attrs=[[0,3,gl.SHORT],[6,3,gl.BYTE],[9,1,gl.UNSIGNED_BYTE],[10,2,gl.UNSIGNED_SHORT],[14,2,gl.UNSIGNED_BYTE]];
    attrs.forEach(([offset,n,type],a)=>{
      gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,n,type,a!==4,16,offset);
    });
    return id;
   });
   gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
   function draw(views,aspect,focus,moving){
    gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.bindVertexArray(null);gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);
    gl.useProgram(bg.pg);
    gl.uniform1f(bg.focus,focus);gl.uniform1f(bg.aspect,aspect);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.enable(gl.BLEND);
    gl.useProgram(surface.pg);gl.uniform1f(surface.aspect,aspect);gl.uniform1f(surface.motion,moving?1:0);
    for(const i of [0,1,2,3].sort((a,b)=>views[b].depth-views[a].depth)){
     const {pos,rot,depth}=views[i];
     if(pos[3]<.001)continue;
     const {full,quick}=parts[i];
     gl.bindVertexArray(vao[i]);gl.uniformMatrix3fv(surface.rot,false,rot);
     gl.uniform4fv(surface.pos,pos);gl.uniform1f(surface.depth,depth);gl.uniform1i(surface.organ,i);
     gl.drawElements(gl.TRIANGLES,moving?quick:full,gl.UNSIGNED_SHORT,moving?full*2:0);
    }
    gl.bindVertexArray(null);
   }
   return {draw,destroy};
 }catch(err){destroy();throw err;}
}

// Link the chosen specimen to the circulation. Positions describe the
// direction of transfer, not a measured rate, concentration or organ size.
// Tissue physiology: NIDDK Insulin Resistance & Prediabetes, PMC6170977.
const routes=[
 ['Кровь','Глюкоза','Мышца'],
 ['Печень','Глюкоза','Кровь'],
 ['Бета-клетки','Инсулин','Кровь'],
 ['Жировая ткань','Жирные кислоты','Кровь'],
 ['Поджелудочная','Инсулин','Три ткани']
];
function circulation(canvas,reduce){
 const lane=document.createElement('div');
 lane.className='exchange';
 lane.setAttribute('aria-hidden','true');
 lane.style.cssText='position:absolute;z-index:2;inset:0 0 auto;display:flex;justify-content:center;align-items:flex-end;pointer-events:none;color:#fff6e7;line-height:1.25;gap:.75em;white-space:nowrap;text-shadow:0 1px 4px #170b0e';
 lane.hidden=true;canvas.after(lane);
 const text=(tag,content,style)=>{
  const node=document.createElement(tag);
  node.style.cssText=style;node.textContent=content;return node;
 };
 const from=text('span','',''),to=text('span','','');
 const path=text('div','','position:relative;text-align:center;align-self:flex-end;flex:0 1 32%;min-width:max-content;max-width:16em;transform:translateY(-.59em);color:var(--silk,#ff9a8d)');
 const label=text('span','','display:block;font-size:.95em;padding:0 .25em .35em');
 const stroke=text('div','','position:relative;width:100%;height:1px;background:currentColor;opacity:.75');
 const head=text('div','','position:absolute;right:0;bottom:0;width:.5em;height:.5em;transform:translate(-.11em,calc(50% - .5px)) rotate(45deg);border-top:1px solid;border-right:1px solid');
 const marker=text('div','','position:absolute;width:.44em;height:.44em;bottom:0;left:0;transform:translate(-50%,calc(50% - .5px));border-radius:100%;background:#ffe4c7;opacity:0');
 path.append(label,stroke,head,marker);lane.append(from,path,to);
 let prev='',pulse,arrival;
 const control=canvas.parentElement.querySelector('[data-a="flow"]');
 const showButton=()=>{
  const playing=pulse?.playState==='running',paused=pulse?.playState==='paused';
  const name=playing?'Приостановить движение по стрелке':paused?'Продолжить движение по стрелке':'Повторить движение по стрелке';
  control.title=name;
  control.setAttribute('aria-label',name);
  control.querySelector('path').setAttribute('d',playing?'M8 5v14m8-14v14':paused?'M7 4l13 8-13 8Z':'M4 10a8.2 8.2 0 1 1 1.8 7M4 4v6h6');
 };
 function run(subdued,manual=false){
  pulse?.cancel()
  pulse=marker.animate([{left:'0%',opacity:0},{opacity:1,offset:.12},{opacity:1,offset:.83},{left:'100%',opacity:0}],{duration:subdued?1980:1280,delay:manual?0:330,iterations:2,easing:'ease-in-out'});
  pulse.onfinish=showButton;showButton();
 }
 function pause(){if(pulse?.playState==='running'){pulse.pause();showButton()}}
 function toggle(){
  if(lane.hidden||!marker.animate)return;
  if(pulse?.playState==='running')pause();
  else if(pulse?.playState==='paused'){pulse.play();showButton()}
  else run(lane.dataset.level==='low',true);
 }
 function update(focus,reduced,w,h,inspecting){
  const state=focus+':'+reduced+':'+inspecting+':'+canvas.closest('section').classList.contains('active');
  if(!inspecting){
   lane.style.fontSize=limit(w*.032,11,Math.min(24,Math.max(14,w*.019)))+'px';
   lane.style.top=(h*.045)+'px';
  }
  if(state===prev)return;
  prev=state;pulse?.cancel();arrival?.cancel();
  lane.hidden=inspecting;control.hidden=inspecting||!marker.animate;
  showButton();
  if(lane.hidden)return;
  [from.textContent,label.textContent,to.textContent]=routes[focus<0?4:focus];
  // An illustrative pulse, always in the same direction. The selected
  // condition is explained in words, never inferred from an exact count.
  const subdued=focus<0?false:focus===0?reduced:!reduced;
  lane.dataset.level=subdued?'low':'normal';
  path.style.color=subdued?'#eac1aa':'#ff9a8d';
  stroke.style.opacity=subdued?'.52':'.95';
  if(!reduce&&!canvas.closest('.still')&&canvas.closest('section').classList.contains('active')&&typeof lane.animate==='function'){
   arrival=lane.animate([{opacity:0},{opacity:1}],{duration:360,easing:'ease-out'});
   run(subdued);
  }
 }
 // Measure the label strip in CSS pixels. Long labels can wrap in narrow
 // viewports, so the available space is different in the two conditions.
 const captions=canvas.parentElement?.querySelector('.relations');
 const toolbar=canvas.parentElement?.querySelector('.viewer');
 let fields;
 function rows(h){
  if(!captions||captions.hidden||captions.children.length!==4)return fields;
  const [a,,b]=captions.children;
  const frame=canvas.getBoundingClientRect();
  const local=pos=>(pos-frame.top)*h/frame.height;
  const start=local(lane.getBoundingClientRect().bottom)+4;
  const above=local(a.getBoundingClientRect().top)-2;
  const below=local(b.getBoundingClientRect().bottom)+2;
  const end=toolbar?Math.min(h-3,local(toolbar.getBoundingClientRect().top)-2):h-3;
  if(above-start<30||end-below<30)return null;
  const clip=px=>1-2*px/h;
  fields=[[clip(above),clip(start)],[clip(end),clip(below)]];
  return fields;
 }
 return {update,rows,pause,toggle,destroy(){pulse?.cancel();arrival?.cancel();lane.remove()}};
}

export function mount(canvas,onPick=()=>{}){
 const gl=canvas.getContext('webgl2',{alpha:false,depth:true,stencil:false,antialias:true,powerPreference:'high-performance'});
 if(!gl)throw Error('Для метаболической карты требуется WebGL 2');
 const ctl=new AbortController(),signal=ctl.signal;
 const reduce=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 const listen=(type,fn)=>canvas.addEventListener(type,fn,{signal,passive:false});
 const oldTouch=canvas.style.touchAction,oldCursor=canvas.style.cursor;
 canvas.style.touchAction='pan-y';canvas.style.cursor='grab';
 const flow=circulation(canvas,reduce);
 let reduced=false,axis='';
 const inspecting=()=>!!canvas.closest('.exploring');
 function setResistance(value){
  if(disposed)return;
  reduced=!!value;
  requestFrame();
 }
 delete canvas.dataset.error;
 canvas.dataset.ready='false';
 let gpu=null,assets,images,disposed=false,lost=false;
 let focus=-1,weights=[0,0,0,0],turns=initial(),zoom=1;
 let views=[],aspect=1,request=0,animation=null,frameTimer=0,moving=false;
 const pointers=new Map();
 let active=-1,tap=false,start=null;
 function requestFrame(){if(!disposed&&gpu&&!request&&!lost)request=requestAnimationFrame(render);}
 function render(time){
  request=0;
  if(disposed||!gpu||lost)return;
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!(w&&h))return;
  if(animation){
   const a=animation,f=limit((time-a.start)/a.duration,0,1);
   const smooth=f*f*(3-2*f);
   weights=a.startWeights.map((v,i)=>{
    if(!a.crossfade)return mix(v,+(i===focus),smooth);
    const t=limit(f*2,0,1),u=limit(f*2-1,0,1);
    return v*(1-t*t*(3-2*t))+ +(i===focus)*u*u*(3-2*u);
   });
   zoom=mix(a.zoom,1,smooth);
   turns=a.startTurns.map(([x,y])=>[x*(1-smooth),y*(1-smooth)]);
   if(f===1)animation=null;
   else requestFrame();
  }
  // The label strip still reserves its measured space while the camera settles.
  canvas.toggleAttribute('data-returning',focus<0&&!!animation);
  const interactive=moving||!!animation;
  // Cap fill rate while manipulating, then redraw the full mesh at display resolution.
  const pixelBudget=moving?418000:interactive?812000:2890000;
  const dpr=Math.min(window.devicePixelRatio||1,2,Math.sqrt(pixelBudget/(w*h)));
  const width=Math.max(1,Math.round(w*dpr)),height=Math.max(1,Math.round(h*dpr));
  if(canvas.width!==width)canvas.width=width;
  if(canvas.height!==height)canvas.height=height;
  aspect=width/height;
  const free=inspecting();
  flow.update(focus,reduced,w,h,free);
  const rows=free?null:flow.rows(h);
  views=layout(aspect,weights,turns,zoom,assets,rows);
  if(!free){
   // Reserve a clear strip above the specimen. Apply the same transform
   // to the picking projection so a touch still follows the visible mesh.
   const reserve=limit(.055+39/h,.12,.28);
   views.forEach((view,i)=>{
    const inset=reserve*weights[i];
    const upper=!rows&&i<2?reserve*(1-weights[i]):0;
    view.pos[1]-=inset*.82+upper*.56;
    view.pos[2]*=1-inset-upper*1.12;
   });
  }
  gpu.draw(views,aspect,weights.reduce((s,x)=>s+x,0),interactive);
  canvas.dataset.ready='true';
 }
 function stopMotion(){
  clearTimeout(frameTimer);moving=false;requestFrame();
 }
 function interact(){
  if(animation){weights=weights.map((_,i)=>+(i===focus));zoom=1;turns=initial();animation=null;}
  moving=true;
  clearTimeout(frameTimer);frameTimer=setTimeout(stopMotion,128);requestFrame();
 }
 function select(i){
  if(disposed||!Number.isInteger(i)||i< -1||i>3)return;
  if(!animation&&focus===i&&zoom===1&&turns.every(([x,y])=>x===0&&y===0))return;
  const crossfade=focus>=0&&i>=0&&i!==focus;
  focus=i;
  canvas.toggleAttribute('data-returning',i<0&&!reduce&&views.length>0&&!canvas.closest('.still'));
  const startTurns=turns.map(([x,y])=>[Math.atan2(Math.sin(x),Math.cos(x)),y]);
  if(reduce||canvas.closest?.(".still")||!views.length){
    animation=null;weights=weights.map((_,j)=>+(i===j));turns=initial();zoom=1;
  }else{
    animation={start:performance.now(),crossfade,duration:crossfade?805:630,startTurns,startWeights:weights.slice(),zoom};
  }
  stopMotion();
 }
 function reset(){select(-1);}
 function move(dx,dy,k,who){
  interact();
  turns.forEach((v,i)=>{
    if(who<0||who===i){
     v[0]+=dx;v[1]=limit(v[1]+dy,-1.38,1.38);
    }
  });
  zoom=limit(zoom*k,.60,focus<0?1.54:2.26);
 }
 function nudge(dx=0,dy=0,scale=1){if(!disposed)move(dx*.205,-dy*.165,scale,focus);}
 function hit(x,y){
   if(!views.length)return -1;
   const rect=canvas.getBoundingClientRect();
   const u=((x-rect.left)/rect.width*2-1)*aspect;
   const v=1-(y-rect.top)/rect.height*2;
   return views.findIndex((view,i)=>view.pos[3]>.45&&intersects(assets[i],view,u,v));
 }
 function pinchDistance(){
  const [a,b]=pointers.values();
  return Math.max(2,Math.hypot(a[0]-b[0],a[1]-b[1]));
 }
 listen('pointerdown',e=>{
   if(!views.length||e.button!==0)return;
   if(e.pointerType!=='touch'){
    e.preventDefault();canvas.setPointerCapture(e.pointerId);
   }
   e.stopPropagation();
   if(!pointers.size)axis=e.pointerType==='touch'?'pending':'free';
   const pos=[e.clientX,e.clientY];
   pointers.set(e.pointerId,pos);
   if(pointers.size===1){
     // Project mesh hit targets only once we distinguish drag from scroll.
     active=-1;tap=true;start=pos;
   }else {tap=false;axis='pinch';}
   canvas.style.cursor='grabbing';
 });
 listen('pointermove',e=>{
   const old=pointers.get(e.pointerId);
   if(!old||axis==='scroll'||(axis==='pinch'&&pointers.size<2))return;
   const pinch=pointers.size>1?pinchDistance():0;
   const now=[e.clientX,e.clientY];
   if(tap){
    const dx=Math.abs(now[0]-start[0]),dy=Math.abs(now[1]-start[1]);
    if(Math.max(dx,dy)<6)return;
    tap=false;
    if(axis==='pending'){
     axis=dx>dy*1.15?'orbit':'scroll';
     if(axis==='scroll')return;
    }
    if(focus<0)active=hit(...start);
   }
   if(e.pointerType!=='touch')e.preventDefault();
   e.stopPropagation();
   pointers.set(e.pointerId,now);
   if(pinch)move(0,0,pinchDistance()/pinch,focus);
   else{
    const speed=4.1/Math.max(canvas.clientHeight,210);
    move((now[0]-old[0])*speed,(now[1]-old[1])*speed,1,focus>=0?focus:active);
   }
 });
 function release(e){
  if(!pointers.delete(e.pointerId))return;
  e.stopPropagation();
  if(pointers.size===0){
   canvas.style.cursor='grab';
   if(e.type==='pointerup'&&tap&&start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])<8){
    const picked=hit(...start);
    if(picked>=0){
     const next=picked===focus?-1:picked;
     select(next);onPick(next);
    }
   }
   active=-1;tap=false;
   if(moving)stopMotion();
  }
 }
 for(const name of ['pointerup','pointercancel','lostpointercapture'])listen(name,release);
 listen('wheel',e=>{
   if(!gpu||(!e.ctrlKey&&canvas.closest('[data-scroll-story]')))return;
   e.preventDefault();e.stopPropagation();
   const pixels=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?240:1);
   move(0,0,Math.exp(limit(-pixels*.00155,-.38,.38)),focus);
 });
 listen('webglcontextlost',e=>{e.preventDefault();lost=true;gpu=null;});
 listen('webglcontextrestored',()=>{
  lost=false;
  if(assets&&!disposed){gpu=buildGPU(gl,assets,images);requestFrame();}
 });
 const resize=new ResizeObserver(requestFrame);resize.observe(canvas);
 function destroy(){
  if(disposed)return;
  disposed=true;ctl.abort();resize.disconnect();cancelAnimationFrame(request);clearTimeout(frameTimer);
  for(const id of pointers.keys())if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
  pointers.clear();canvas.style.touchAction=oldTouch;canvas.style.cursor=oldCursor;
  flow.destroy();gpu?.destroy();
  gpu=assets=images=animation=null;views=[];
  canvas.width=canvas.height=1;delete canvas.dataset.ready;canvas.removeAttribute('data-returning');
 }
 const ready=Promise.all([
   Promise.all([0,1,2,3].map(i=>loadPart(i,signal))),
   Promise.all(surfaces.map(name=>loadSurface(name,signal)))
 ]).then(([parts,imgs])=>{
  if(disposed)return;
  assets=parts;images=imgs;
  if(!lost){gpu=buildGPU(gl,assets,images);render(performance.now());}
 }).catch(error=>{
  if(disposed)return;
  canvas.dataset.error=error.message||'WebGL';
  throw error;
 });
 function snapshot(){return {focus,turns:turns.map(v=>[...v]),zoom}}
 function restore(v){
  animation=null;focus=v.focus;zoom=v.zoom;turns=v.turns;
  weights=weights.map((_,i)=>+(i===focus));stopMotion();
 }
 return {ready,select,setResistance,reset,nudge,destroy,snapshot,restore,pause:flow.pause,toggleFlow:flow.toggle};
}
