// VERBA • Metabolic Intelligence / sarcolemma
// Procedural explanatory anatomy, scale and counts are illustrative.
// Structural and physiological references: PMID 31727777, PMC9106701,
// PMC4816200, PMC9238359. These meshes are not atomistic structures.
const PI=Math.PI,T=2*PI,{sin,cos,sqrt,abs,pow,min,max,floor}=Math;
const clamp=(x,a=0,b=1)=>max(a,min(x,b)),lerp=(x,y,t)=>x+(y-x)*t;
function smooth(a,b,x){const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
function random(seed){return ()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)}
const plus=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const scale=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function norm(a){return scale(a,1/sqrt(dot(a,a)+1e-15))}
function rotate(a,z,y){
 const q=a[0]*cos(z)-a[1]*sin(z);
 return [q*cos(y)-a[2]*sin(y),a[1]*cos(z)+a[0]*sin(z),q*sin(y)+a[2]*cos(y)]
}
function mix(a,b,t){return a.map((x,j)=>lerp(x,b[j],t))}
function catmull(points,t){
 const n=points.length-1,q=t*n,i=min(n-1,floor(q)),f=q-i;
 const a=points[max(0,i-1)],b=points[i],c=points[i+1],d=points[min(n,i+2)];
 return b.map((x,j)=>x+.5*f*((c[j]-a[j])+f*((2*a[j]-5*x+4*c[j]-d[j])+f*(-a[j]+3*x-3*c[j]+d[j]))))
}
function geometry(){
 const vertices=[],indices=[];
 function patch(n,m,get,mat,color,ao,loop=false,open=false){
  const k=vertices.length/11;const p=[];
  for(let i=0;i<=n;i++)for(let j=0;j<m;j++)p.push(get(i/n,j/m));
  for(let i=0;i<=n;i++)for(let j=0;j<m;j++){
   const q=i*m+j,b=p[q];
   const u=sub(p[q+(i<n?m:loop?(1-n)*m:0)],p[q-(i>0?m:loop?(1-n)*m:0)]);
   const a=i>0&&i<n?q:i===0?m+j:(n-1)*m+j;
   let v=sub(p[q+(j===m-1?1-m:1)],p[q-(j===0?1-m:1)]);
   if(dot(v,v)<1e-12)v=sub(p[a+(j===m-1?1-m:1)],p[a-(j===0?1-m:1)]);
   const N=norm(cross(u,v));
   vertices.push(...b,...N,...color,mat,typeof ao==='function'?ao(i/n,j/m,b):ao);
   if(i<n&&(!open||j<m-1)){
    const r=k+q,s=j===m-1?r-m+1:r+1;
    indices.push(r,r+m,s,s,r+m,s+m)
   }
  }
 }
 function blob(c,r,mat,col,amp=0,seed=0,n=8,m=12,ao=1,az=0,ry=0){
  patch(n,m,(u,v)=>{
   const x=sin(u*PI)*cos(T*v),z=sin(u*PI)*sin(T*v),y=cos(u*PI);
   const a=1+amp*(.52*sin(4.2*x+seed*7.32)*cos(4*y+z*3.7-seed)+.29*sin(z*7.3-2*x)*cos(y*6.11+4.3*x+seed)+.18*sin(z*12+seed*1.34)*cos(14*x-7*y));
   return plus(c,rotate([r[0]*x*a,r[1]*y*a,r[2]*z*a],az,ry));
  },mat,col,ao)
 }
 function tube(points,r,mat,col,n=14,m=6,ao=1,rag=0,phase=0){
  const coords=[];
  for(let i=0;i<=n;i++)coords.push(catmull(points,i/n));
  let prev=null,basis=coords.map((p,i)=>{
   const dir=norm(sub(coords[min(n,i+1)],coords[max(i-1,0)]));
   const side=norm(cross(dir,prev||(abs(dir[2])<.81?[0,0,1]:[1,0,0])));
   prev=norm(cross(side,dir));return [prev,side]
  });
  patch(n,m,(u,v)=>{
   const i=Math.round(u*n),p=coords[i],b=basis[i],a=T*v;
   const w=p.length>3?p[3]:r;
   const rad=w*(1+rag*(.53*sin(31*u+phase)+.31*sin(3*a+7*u)*cos(42*u+phase)+.23*sin(8*a+7*u)));
   const x=rad*cos(a),y=rad*sin(a);
   return [p[0]+x*b[0][0]+y*b[1][0],p[1]+x*b[0][1]+y*b[1][1],p[2]+x*b[0][2]+y*b[1][2]]
  },mat,col,ao)
 }
 function pack(){return {vertices:new Float32Array(vertices),indices:new Uint32Array(indices)}}
 return {blob,tube,patch,pack}
}
function camera(w,h,yaw=0,pitch=.09,zoom=1){
 const forward=[sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)],side=[cos(yaw),0,-sin(yaw)],up=cross(forward,side);
 const eye=plus(scale(forward,13.3),[0,.0,0]);
 const ar=w/h;
 const span=max(8.35,4.80*ar)/zoom,fx=2*13.3/span,fy=fx*ar;
 const mat=new Float32Array(16),ne=.19,fa=46,m=(fa+ne)/(ne-fa);
 for(let j=0;j<3;j++){
  mat[j*4]=fx*side[j];mat[4*j+1]=fy*up[j];mat[4*j+2]=m*forward[j];mat[4*j+3]=-forward[j];
 }
 mat[12]=-fx*dot(side,eye);mat[13]=-fy*dot(up,eye);mat[14]=2*fa*ne/(ne-fa)-m*dot(forward,eye);mat[15]=dot(forward,eye);
 return {eye,mat}
}
// Right-handed coordinates. The field is cut across the sarcolemma.
// Positive y faces the interstitial compartment, negative y the myofibre.
const H=(x,z)=>.11+.108*x+.134*sin(x*1.5+.43*z)+.078*cos(1.24*z-.73*x)+.044*sin(3.31*x+2.32*z);
const gold=[.803,.521,.313],burgundy=[.512,.091,.117],ruby=[.607,.122,.168],pearl=[1,.865,.596];
function membrane(g){
 const rnd=random(43802);
 // The outer and inner leaflets have distinct exposed surfaces.
 for(const sign of [-1,1]){
  const lum=sign>0?1:.95;
  g.patch(132,57,(u,v)=>{
   const x=(u-.5)*18,z=1.07-10.7*v;
   return [x,H(x,z)+sign*(.17+.022*sin(9*x+8*z)+.017*cos(12*z-4*x)),z];
  },1,scale([.625,.361,.226],lum),.92,false,true);
  for(let i=0;i<118;i++){
   const x=(i-58.5)*.135;
   let z=1.015+.071*cos(3*x)+.043*rnd();
   const h=H(x,z),y=h+sign*(.171+rnd()*.059);
   let col=scale([.713,.38,.265],(.812+.27*rnd())*lum);
   g.blob([x,y,z],[.087,.073+.028*rnd(),.101],1,col,.315,i,6,8,.964);
   for(const d of [-1,1]){
    let x0=x+d*.028,k=x0+.012*(rnd()-.5);
    const a=[x0,h+sign*.167,z],b=[k+.014*sin(i*3),h+sign*.076,z+.012*cos(i)],c=[x0+.019*rnd()-.01,h-.008*sign,z+.004];
    g.tube([a,b,c],.026,4,scale([.65,.312,.218],.74+.28*rnd()),3,4,u=>.95-.39*u,.24,i)
   }
  }
  for(let i=0;i<226;i++){
    const x=(rnd()-.5)*15,z=1.-3.*rnd()*rnd();
    let r=.055+.088*rnd();
    g.blob([x,H(x,z)+sign*.146,z],[r*1.22,r*.901,r],1,scale([.693,.379,.236],.89+.21*rnd()),.32,i,4,6,.88)
  }
 }
 g.patch(132,6,(u,v)=>{const x=(u-.5)*18,z=.975;return [x,H(x,z)+.44*(v-.43),z]},4,[.435,.177,.142],.77,false,true)
}
function filaments(g){
 const rnd=random(72156);
 for(let group=0;group<3;group++){
  for(let s=0;s<3;s++){
   const path=[];
   for(let i=0;i<=145;i++){
    const x=-7.8+i*.084,a=x*7.54+s*T/3+group,phase=4.16*group;
    path.push([x,-1.934-.051*x-.193*group+.141*cos(x*1.86+phase)+.059*sin(a),
    1.417+group*.261+.179*sin(x*1.02+phase)+.059*cos(a)]);
   }
   g.tube(path,.073,5,scale([.418,.102,.104],1+.183*group),174,6,.93,.36,s+group)
  }
 }
 for(let j=0;j<12;j++){
  const q=-3.51+rnd()*1.67,z=-5.8+5.35*rnd(),slope=-.46+.91*rnd(),r=.05+.08*rnd();
  for(let k=0;k<3;k++){
   const curve=[];
   for(let i=0;i<=64;i++){
    const x=i/4-8,a=x*5.57+2*PI*k/3;
    curve.push([x,q+x*slope+.321*sin(.73*x+j*.74)+.128*cos(1.6*x-.54*j)+r*.67*sin(a),
    z+.29*sin(.86*x)+r*.67*cos(a)]);
   }
   g.tube(curve,r*.82,5,scale([.521,.126,.137],.56+.41*rnd()),96,5,.84,.36,j);
  }
 }
 for(let i=0;i<30;i++){
  const x=(rnd()-.5)*21,z=-8*rnd()-2,y=.73+4*rnd();
  let a=[[x-5,y+.44*sin(x),z],[x-1.5,y,z-.26],[x,y+.26*rnd(),z],[x+1.27,y+.34,z-.6],[x+5,y+.65,z]];
  g.tube(a,.009+.032*rnd(),5,[.552,.208,.125],29,4,.612,.52,1)
 }
 // Fine pericellular and cytoplasmic matrix in the optical background.
 for(let i=0;i<198;i++){
  const x=(rnd()-.5)*18,z=-1.54-rnd()*9,y=(rnd()-.5)*8;
  const rad=.022+rnd()*.103;
  g.blob([x,y,z],[rad,rad*.77,rad*.97],4,[.561,.222,.132],.55,i,4,5,.42+rnd()*.41)
 }
}
function peptide(g,center,dims,col,seed,n=16,ao=1,kind=2){
 const rnd=random(seed*555342+349);
 g.blob(center,scale(dims,.895),kind,scale(col,.89),.382,seed,7,10,ao);
 const avg=(dims[0]+dims[1]+dims[2])/3;
 for(let j=0;j<4;j++){
  const a=j*PI*.5+seed*.165;
  const points=[];
  for(let i=0;i<=10;i++){
   const s=i/10,d=s*PI,p=a+.581*sin(9*s+seed+j)+1.3*s,w=.81+.27*(rnd()-.5);
   const b=plus(center,[w*sin(d)*cos(p)*dims[0],w*cos(d)*dims[1],w*sin(d)*sin(p)*dims[2]]);
   b[3]=avg*(.27+.081*cos(26*s+j));points.push(b)
  }
  g.tube(points,0,kind,scale(col,.86+.23*rnd()),n,5,ao,.174,seed+j)
 }
}
function receptor(g){
 // Two facing alpha-beta halves. The intracellular kinase lobes are
 // separated from the external ligand-binding domains by single spans.
 const cc=[.809,.342,.222];
 for(const sign of [-1,1]){
  const at=(x,y,z=0)=>[x*sign,y,z*sign];
  const c=scale(cc,sign===1?1:.907);
  const path=[at(.088,-.411),at(.105,.062),at(.142,.452,.048),at(.254,.736,.113),at(.394,1.07),at(.111,1.23,-.085),at(-.162,1.152,-.174)];
  g.tube(path,.099,2,scale(c,.944),46,9,1,.175,1);
  for(const [i,[p,r]] of [
   [at(.105,-.48,.043),[.148,.213,.157]],[at(.135,.416,.019),[.14,.218,.137]],
   [at(.246,.748,.075),[.185,.236,.176]],[at(.415,1.03,.05),[.23,.224,.232]],
   [at(.19,1.225,-.068),[.23,.212,.157]],[at(-.199,1.142,-.182),[.232,.195,.164]]
  ].entries())peptide(g,p,r,scale(c,1-.088*cos(i)),i+2*sign,16);
  const gly=[at(.491,1.125,-.07),at(.628,1.266,-.098),at(.717,1.264,-.026),at(.792,1.392,-.021)];
  g.tube(gly,.019,2,c,14,5,.92,.25,5);
  for(let k=1;k<4;k++)g.blob(gly[k],[.059,.052,.07],2,scale(c,1.069),.33,k,5,7);
 }
}
function insulin(g){
 // The two chains are stylised as folded domains rather than an atomic model.
 peptide(g,[.034,0,.011],[.171,.164,.137],pearl,2,18,1,6);
 peptide(g,[-.092,-.022,.038],[.151,.125,.114],scale(pearl,.91),3,18,1,6);
}
function transporter(g){
 // A schematic pair of six-helix bundles, with outward-facing loops.
 for(let j=0;j<2;j++){
  const s=j?-1:1;
  for(let k=0;k<6;k++){
   const a=-1.45+k*.588,q=s*.166*cos(a),z=.193*sin(a);
   let c=scale(j?ruby:burgundy,1.027+.094*cos(k+1.23));
   const p=[];
   for(let i=0;i<=10;i++){
    const y=i*.056-.28,turn=i*3.22+k;
    const x=q+s*(.049+.037*abs(y)*3.1)+.019*sin(turn)+.032*y;
    p.push([x,y,z+.019*cos(turn)+y*.134*s]);
   }
   g.tube(p,.078,3,c,13,6,1,.26,k);
   if(k===0||k===5){
    const z0=k?.168:-.168;
    const m=[[s*.142,.139,z0],[s*.145,.269,z0],[s*.044,.331,z0*.814],[-s*.031,.319,z0*.702],[-s*.107,.267,z0],[-s*.089,.19,z0]];
    g.tube(m,.064,3,c,14,7,1,.24,j)
   }
   if(k>0){
    const top=k%2===0?1:-1,xt=s*(.094+.153*cos(a-.3));
    const l=[[s*(.106+.166*cos(a-.588)),top*.21,.193*sin(a-.588)],
      [xt+.039*s,top*(.319+.032*cos(k)),.223*sin(a-.588)],
      [xt-.061*s,top*(.348+.054*cos(k*.71+j)),.176*sin(a-.284)],
      [xt,top*.304,z+.04],[q+s*.11,top*.206,z]];
    g.tube(l,.064,3,c,14,6,1,.26,k*.166);
    if(k%2===0){
     const spiral=[];
     for(let t=0;t<=10;t++){
      const b=t/10,v=b*T*1.125;
      spiral.push([xt+.079*cos(v)*s-.042*s,top*(.288+.091*sin(b*PI)+.03*cos(v*2)),.197*sin(a-.42)+.078*sin(v)]);
     }
     g.tube(spiral,.045,3,scale(c,.88),14,5,1,.26,k*.63)
    }
   }
  }
 }
}
function vesicle(g){
 g.patch(59,95,(u,v)=>{
  const x=sin(u*PI)*cos(v*T),y=cos(u*PI),z=sin(u*PI)*sin(v*T);
  const p=.013*sin(5.3*x+3*y)*cos(8.6*z-2.6*x)+.012*sin(23*x-11.4*y+1.6*cos(16.2*y))*cos(25.3*z-9.2*y)
   +.009*sin(42.23*z+2.4*cos(38.5*y))*cos(49.15*x-36.4*y);
  return scale([x,y,z],1+p);
 },7,gold,1);
 const rnd=random(927353);
 for(const [k,dir] of [[.396,.794,.439],[-.863,-.23,.486],[.409,-.688,.554],[-.731,.59,.332]].entries()){
   const c=scale(norm(dir),.971);
   peptide(g,c,[.135,.156,.159],[.683,.32,.189],k*3,22,.967);
   peptide(g,plus(c,[.093,.061,-.03]),[.096,.101,.124],[.727,.395,.213],k*5,17,.934);
 }
 for(let i=0;i<25;i++){
  const y=rnd()*2-1,r=sqrt(1-y*y),a=rnd()*T;
  const s=.051+rnd()*.048;
  g.blob(scale([r*sin(a),y,r*cos(a)],.932),[s*.81,s*.83,s],7,scale(gold,.98+.08*rnd()),.27,i,4,6,.93)
 }
}
function glucose(g){
 // Small pyranose-like puckered ring; no atom-specific colours.
 const p=[];
 for(let i=0;i<6;i++){
  const a=i*T/6;
  p.push([.064*cos(a),.064*sin(a),.016*(i%2?1:-1)]);
 }
 for(let i=0;i<6;i++){
  g.blob(p[i],[.05,.051,.044],8,[1,.685,.262],.08,i,4,6);
 }
 g.blob([.101,.06,.02],[.044,.046,.045],8,[1,.784,.475],.16,9,4,6)
}
function buildMeshes(){
 return [
  membrane,filaments,receptor,insulin,transporter,vesicle,glucose,
  (g)=>peptide(g,[0,0,0],[.197,.141,.167],[.683,.267,.174],4,12,.91)
 ].map(fn=>{let g=geometry();fn(g);return g.pack()})
}
// One common clock, identical ligand and camera track in both conditions.
// 0.00–0.19 binding; 0.19–0.38 relay; 0.38–0.72 trafficking;
// 0.72–1.00 glucose entry. Clock and relative counts are not measurements.
function compose(t,resistance,w,h,az,el,magnification){
 const list=[],rn=random(838);
 const size=min(1,w/h/1.57);
 const close=smooth(.296,.53,t)*(1-smooth(.585,.759,t));
 const extra=1+.995*close*size;
 const yaw=az+.032-.072*close,pitch=el+.051-.105*close;
 const focus=clamp(1-abs(az)*.67-abs(el)*.47);
 const target=[.487*close*focus,-.595*close*focus,0];
 const view=camera(w,h,yaw,pitch,extra*magnification);
 for(let i=0;i<3;i++)view.eye[i]+=target[i];
 for(let i=0;i<4;i++)view.mat[12+i]-=view.mat[i]*target[0]+view.mat[i+4]*target[1]+view.mat[i+8]*target[2];
 function draw(id,pos=[0,0,0],s=1,rz=0,ry=0,tint=[1,1,1],twist=0){
   const a=typeof s==='number'?[s,s,s]:s;
   if(max(...a)<.001)return;
   const m=[];
   for(let i=0;i<3;i++){
    let v=[0,0,0];v[i]=a[i];m.push(...rotate(twist?rotate(v,0,twist):v,rz,ry),0);
   }
   m.push(...pos,1);
   list.push({id,m,tint})
 }
 const phase=(u,d)=>smooth(u,u+d,t);
 let x=-1.07,z=.817,y=H(x,z);
 let bind=phase(.005,.185),activate=phase(.177,.064);
 const gain=1-.80*resistance;
 draw(2,[x,y,z],1,.058-.047*bind,0,[1+.21*activate,1+.65*activate,1+.23*activate]);
 draw(3,[x+.48*(1-bind)+.081,y+1.49+.59*(1-bind),z+.171+.165*(1-bind)],1.12,-.28-bind*.57,1.76*bind);
 const relay=[[-.09,-.723,.03],[.102,-.96,-.039],[-.183,-1.144,.051],[-.003,-1.358,.026]];
 for(const [i,p] of relay.entries()){
   let s=phase(.197+i*.038,.047)*gain;
   const pulse=s*(1-phase(.356+i*.032,.119));
   draw(7,plus([x,y,z],p),.86+.144*pulse,.733*i+.124*s,.81*i,[.69+.89*pulse+.05*s,.708+2.92*pulse+.09*s,.776+1.406*pulse+.061*s]);
 }
 // Two smaller off-axis receptors and an existing membrane pool in the distance.
 for(const [x,z,a] of [[-4.46,-2.27,.682],[2.17,-3.29,-.66],[5.43,-.05,.87]]){
  draw(2,[x,H(x,z),z],.866,.10,a,[.718,.689,.65]);
 }
 for(const [x,z] of [[-3.91,.32],[4.04,-.96],[.07,-2.4],[-2.51,-1.48]]){
  draw(4,[x,H(x,z),z],.832,.12,1.87*x,[.89,.82,.80])
 }
 // All three vesicles start in the myocyte. A residual response remains
 // under reduced sensitivity, with fewer carriers recruited at this time.
 const loci=[];
 for(const [k,v] of [[1.064,-1.063,.21,.772,.93],[3.294,-1.071,-.28,.621,3.241],[-2.78,-1.377,-.019,.586,-2.763]].entries()){
  const [cx,cy,cz,r,dest]=v;
  const response=1-(k===1?0:resistance);
  const approach=phase(.38+k*.019,.167)*(.119+response*.881);
  const fusion=phase(.548+k*.031,.098)*response;
  const tx=dest+.059*sin(k*3.83);
  const tz=.738-.019*k;
  const h0=H(tx,tz),gap=.092+.031*k;
  const vx=lerp(cx+.061*sin(10*t+1.2*k),tx,approach);
  const vy=lerp(cy+.051*cos(15*t+k),h0-.215-r-gap,approach);
  const vz=lerp(cz+.05*sin(11*t+1.4*k),tz,approach);
  const mid=[vx,lerp(vy,h0-.075,fusion),vz];
  const scaleR=r*(1-.688*pow(fusion,2.6));
  const cs=[scaleR,max(.067,r*(1-.883*fusion)),scaleR];
  if(fusion<.9995)draw(5,mid,cs,0,.35*k+t*.25);
  // Transporters travel on the vesicle surface. The exposed loops become
  // continuous with the plasma membrane only after the vesicle docks.
  for(let i=0;i<4;i++){
   const a=[1.27,-1.246,2.048,-2.26][i]+k*.102;
   const b=[.229,-1.201,.482,-.816][i]+.086*sin(t*11+k);
   const dir=[sin(a)*cos(b),cos(a),sin(a)*sin(b)];
   const f=phase(.545+k*.031+.008*i,.091)*response;
   const xD=tx+[-.34,.312,-.33,.359][i],zD=tz+(i<2?.35:-.336);
   const p=plus(mid,dir.map((n,j)=>n*cs[j]*.935));
   const pos=mix(p,[xD,H(xD,zD),zD],f);
   let s=lerp(.703*r/.742,.904,f);
   draw(4,pos,s,lerp(-a,.104*cos(1.22*xD)+.083,f),lerp(b,.36+.13*i,f),[.991+.164*f,1.01+.263*f,1.057+.268*f],lerp(.736+k*1.455+i*1.045,-.083+.1*i,f));
   if(i<2)loci.push({pos:[xD,H(xD,zD),zD],on:response,k,i});
  }
 }
 // Each glucose unit approaches an inserted GLUT4, rather than a receptor.
 // A failed trajectory remains outside, on the same side it started on.
 for(let j=0;j<loci.length;j++){
  const {pos,on,k,i}=loci[j];
  for(let b=0;b<2;b++){
   const off=.016*j+.087*b;
   const run=phase(.692+off,.128);
   const ua=phase(.44+off,.316),d=lerp(.51+.85*rn(),.442,ua);
   const x=pos[0]+(rn()-.5)*(1.24-.462*ua)+.065*sin(j*37+13*t+b);
   const y=pos[1]+d+.057*cos(j+10.1*t+b*3.9);
   const z=pos[2]+.17*sin(j*1.28+2.27*t+.83*b);
   const m=smooth(.0,.399,run)*on;
   const after=smooth(.52,1,run)*on;
   const distance=lerp(1.127,1.976,b===0?1:.241)*(k===2?.68:1.);
   const p=[lerp(x,pos[0],m)+after*((i===0?-.31:.37)+.065*sin(t*13+j)),
    lerp(y,pos[1]+.37,m)-.74*on*smooth(.21,.768,run)-distance*after*.746,
    lerp(z,pos[2],m)+.12*after];
   draw(6,p,.862+.135*sin(13*t+j),.89+j*3.14+t*6,.2*cos(t*6+j));
  }
 }
 for(let j=0;j<7;j++){
  const x=-4.62+1.03*j+.109*sin(6*t+j);
  const z=-1.47+rn()*.71;
  draw(6,[x,H(x,z)+.76+rn()*1.22+.12*sin(6*t+j),z],.63+.23*rn(),t*5+j*4,.21*sin(t*8+j),[.886,.91,.85]);
 }
 draw(0);draw(1);
 return {list,view,close};
}
function volume(){
 const n=64,m=8,rng=random(774191),ak=new Uint8Array(n*n*n*4),cells=[];
 for(let i=0;i<m*m*m;i++)cells.push([.025+.95*rng(),.025+.95*rng(),.025+.95*rng(),rng()]);
 let offset=0;
 for(let k=0;k<n;k++)for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=i/8,y=j/8,z=k/8,x0=floor(x),y0=floor(y),z0=floor(z);
  let a=99,b=99,X=0,Y=0,Z=0,K=0;
  for(let h=z0-1;h<=z0+1;h++)for(let l=y0-1;l<=y0+1;l++)for(let f=x0-1;f<=x0+1;f++){
   const p=cells[(h&7)*64+(l&7)*8+(f&7)];
   const dx=x-(f+p[0]),dy=y-(l+p[1]),dz=z-(h+p[2]),d=dx*dx+dy*dy+dz*dz;
   if(d<a){b=a;a=d;X=dx;Y=dy;Z=dz;K=p[3]}else if(d<b)b=d
  }
  const ridge=1-smooth(.01,.189,sqrt(b)-sqrt(a)),s=.39*(1.0-.38*ridge);
  ak[offset++]=255*clamp(.5+X*s);ak[offset++]=255*clamp(.5+Y*s);
  ak[offset++]=255*clamp(.5+Z*s);ak[offset++]=255*clamp(.86-.31*sqrt(a)+.27*(K-.5)-.307*ridge);
 }
 return ak
}
const vertex=`#version 300 es
precision highp float;
layout(location=0) in vec3 p;
layout(location=1) in vec3 n;
layout(location=2) in vec3 albedo;
layout(location=3) in vec2 opt;
uniform mat4 clip,basis;
uniform vec3 tint;
out vec3 pos,normal,base,local;
out vec2 mat;
void main(){
 local=p;
 normal=mat3(basis)*n;
 pos=(basis*vec4(p,1.)).xyz;
 base=albedo*tint;
 mat=opt;
 gl_Position=clip*vec4(pos,1.);
}`;
const fragment=`#version 300 es
precision highp float;
precision highp sampler3D;
in vec3 pos,normal,base,local;
in vec2 mat;
uniform sampler3D texture3;
uniform vec3 eye;
uniform float moving;
out vec4 shade;
float sat(float x){return clamp(x,0.,1.);}
float glint(vec3 n,vec3 h,float k){
 float d=sat(dot(n,h));
 float b=k/(1.+(k-1.)*d*d);
 return b*b;
}
void main(){
 float id=mat.x;
 vec3 N=normalize(normal);
 vec3 V=normalize(eye-pos);
 if(dot(N,V)<0.)N=-N;
 vec3 L=normalize(vec3(-3.22,4.97,-.462)-pos);
 vec3 side=normalize(vec3(4.8,2.9,-2.8)-pos);
 vec3 bounce=normalize(vec3(-1.8,-3.,2.32)-pos);
 vec3 bio=base;
 float lip=float(id<1.5||(id>6.5&&id<7.5));
 float matte=float(id>4.5&&id<5.5);
 vec3 tc=local*(id>6.5&&id<7.5?.87:1.);
 vec4 large=texture(texture3,tc*.345);
 vec4 cells=texture(texture3,tc*1.342+.16*(large.gbr-.5));
 vec4 fine=texture(texture3,tc*3.9+.17*(cells.rgb-.5));
 vec4 speck=texture(texture3,tc*8.72+.08*large.rgb);
 vec3 q=(cells.rgb-.5)*1.26+(fine.rgb-.5)*.842+(speck.rgb-.5)*.638;
 q+=vec3(large.rgb-.5)*.74;
 vec3 M=normalize(N+q*(.619+.378*lip-.21*matte));
 float variation=(large.a-.558)*.32+(cells.a-.558)*.46+(fine.a-.558)*.41+(speck.a-.558)*.41;
 float relief=dot(M-N,L);
 bio*=vec3(.995,1.02,.994)*(1.+variation*1.02+.493*relief);
 bio*=mix(vec3(1.),vec3(1.,.85,.89),sat(.5-cells.a)*lip);
 float face=sat(dot(N,V));
 float fres=pow(1.-face,2.2);
 float diffuse=sat(.27+.63*dot(N,L)+.22*dot(M,L));
 float back=sat(.34+.77*dot(N,side));
 float fill=sat(.21+.77*dot(N,bounce));
 vec3 warmLight=vec3(1.,.931,.805);
 vec3 lit=vec3(.316,.204,.188)+vec3(.91,.911,.942)*diffuse+vec3(.214,.221,.26)*back+vec3(.16,.116,.102)*fill;
 vec3 skin=lit*bio;
 float rough=.024+moving*.005;
 float spec=glint(M,normalize(L+V),rough)*.66+glint(M,normalize(side+V),rough*.64)*1.15;
 spec+=glint(M,normalize(bounce+V),.035)*.114;
 spec+=glint(M,normalize(vec3(-.762,.51,-.44)+V),.024)*.326;
 float rim=.78*sat(dot(N,vec3(-.71,.63,-.29)))+.40*back;
 vec3 halo=vec3(.302,.214,.177)*fres*(.214+rim);
 if(id>6.5&&id<7.5){
   float transmission=pow(sat(dot(N,normalize(vec3(-.6,.76,.197)))),3.1);
   skin+=vec3(.211,.153,.072)*transmission;
   spec*=1.22;
 }else if(id>7.5 || (id>5.5&&id<6.5)){
   skin=base*(.85+.278*diffuse+.087*variation);
   spec*=.782;
 }else if(id>2.5 && id<3.5){
   spec*=.78;halo*=.708;
   skin.g*=.876;
 }else if(id>4.5 && id<5.5){
   halo*=.232;spec*=.124;
 }
 vec3 pigment=skin*mat.y;
 float glow=lip*sat(.76-face)*sat(dot(N,L)+.18);
 pigment+=glow*vec3(.367,.158,.062);
 vec3 result=sqrt(max(vec3(.0001),pigment*pigment+spec*warmLight*(.38+lip*.43)+halo*halo));
 float mist=smoothstep(.41,5.3,-pos.z);
 result=mix(result,vec3(.113,.025,.023),mist*.847);
 shade=vec4(result,1.);
}`;
const screenVertex=`#version 300 es
out vec2 uv;
void main(){
 vec2 v=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
 uv=v;
 gl_Position=vec4(v*2.-1.,0.,1.);
}`;
const screenFragment=`#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 uv;
uniform sampler2D frame,depthMap;
uniform vec2 texel;
uniform float moving,focus;
out vec4 pixel;
float linearD(float z){return (.19*46.)/(46.-z*(46.-.19));}
float sat(float a){return clamp(a,0.,1.);}
float hash(vec2 p){
 vec3 x=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 x+=dot(x,x.yzx+33.33);
 return fract((x.x+x.y)*x.z);
}
void main(){
 vec2 pos=uv-.5;
 float d=linearD(texture(depthMap,uv).x);
 vec3 c=texture(frame,uv).rgb;
 float r=hash(gl_FragCoord.xy);
 float z=max(0.,d-focus-.092)+.782*max(0.,focus-d-.653);
 float blur=smoothstep(.0,2.4,z);
 float spread=blur*.0214+.00048;
 vec2 px=vec2(texel.x/texel.y,1.);
 vec2 dir=vec2(cos(r*6.283185),sin(r*6.283185));
 mat2 rot=mat2(-.73737,-.67549,.67549,-.73737);
 float occ=0.,weights=0.;
 vec3 sky=mix(vec3(.045,.009,.019),vec3(.286,.091,.068),sat(1.25*uv.y-.241*uv.x));
 vec3 g=vec3(0.);
 float count=moving>.5?7.:21.;
 for(int i=0;i<21;i++){
  if(moving>.5&&i>6)break;
  dir=rot*dir;
  float a=(float(i)+.5)/count;
  vec2 q=dir*px;
  float dz=d-linearD(texture(depthMap,uv+q*(.0017+.031*a*a)).x);
  float sampleAO=smoothstep(.002+.094*a*a,.046+.18*a*a,dz)*(1.-smoothstep(.116+.156*a,.594+.19*a,dz));
  occ+=sampleAO;
  if(blur>.002){
   vec2 at=uv+q*sqrt(a)*spread;
   float wt=smoothstep(focus+.13,focus+.63,linearD(texture(depthMap,at).x));
   g+=texture(frame,at).rgb*wt;
   weights+=wt;
  }
 }
 if(weights>.5)c=mix(c,g/weights,smoothstep(0.,.067,blur)*.945);
 c=mix(c,sky,smoothstep(14.2,23.0,d)*.738);
 c*=1.-min(.61,occ/count*1.73);
 c*=1.-.64*dot(pos,pos);
 c+=vec3(.007,.002,.003);
 c+=vec3(.013,.008,.007)*(r-.5);
 pixel=vec4(c,1.);
}`;
// One static set of indexed meshes and two GPU passes. Geometry is shared
// between both conditions, including the receptor, insulin and glucose.
let modelData,noiseData,eviction;
function releaseCache(){
 // Two neighbouring plans use the same mesh. Keep the CPU copy briefly for
 // an immediate remount, then let go of all off-screen geometry and noise.
 clearTimeout(eviction);
 eviction=setTimeout(()=>{modelData=noiseData=null},2500);
}
function renderer(gl){
 clearTimeout(eviction);
 const cleanup=[];
 function own(kind){
  const item=gl["create"+kind]();
  cleanup.push(()=>gl["delete"+kind](item));return item;
 }
 function dispose(){
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindVertexArray(null);gl.useProgram(null);
  for(const free of cleanup.reverse())free();
  cleanup.length=0
 }
 function program(v,f,locations){
  const P=own("Program");
  for(const [kind,src] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
   const shader=gl.createShader(kind);
   gl.shaderSource(shader,src);
   gl.compileShader(shader);
   gl.attachShader(P,shader);
   gl.deleteShader(shader)
  }
  gl.linkProgram(P);
  if(!gl.getProgramParameter(P,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(P));
  const out={P};
  for(const name of locations.split(' '))out[name]=gl.getUniformLocation(P,name);
  return out
 }
 function buffer(kind,data){
  gl.bindBuffer(kind,own('Buffer'));gl.bufferData(kind,data,gl.STATIC_DRAW)
 }
 function mesh({vertices,indices}){
  const vao=own("VertexArray");gl.bindVertexArray(vao);
  buffer(gl.ARRAY_BUFFER,vertices);
  for(let j=0;j<4;j++){
   gl.enableVertexAttribArray(j);gl.vertexAttribPointer(j,j<3?3:2,gl.FLOAT,false,44,j*12)
  }
  const small=vertices.length<11*65535;
  buffer(gl.ELEMENT_ARRAY_BUFFER,small?new Uint16Array(indices):indices);
  return {vao,count:indices.length,type:small?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT}
 }
 try{
  const a=program(vertex,fragment,'texture3 clip eye moving basis tint');
  const b=program(screenVertex,screenFragment,'frame depthMap texel focus moving');
  const meshes=(modelData??=buildMeshes()).map(mesh);gl.bindVertexArray(null);
  gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_3D,own("Texture"));
  gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texImage3D(gl.TEXTURE_3D,0,gl.RGBA8,64,64,64,0,gl.RGBA,gl.UNSIGNED_BYTE,(noiseData??=volume()));
  gl.generateMipmap(gl.TEXTURE_3D);
  const fbo=own('Framebuffer');
  const maps=[own("Texture"),own("Texture")];
  let width=0,height=0;
  function resize(w,h){
   for(let j=0;j<2;j++){
    const T=gl.TEXTURE_2D;
    gl.activeTexture(gl.TEXTURE0+j);gl.bindTexture(T,maps[j]);
    gl.texParameteri(T,gl.TEXTURE_MIN_FILTER,j?gl.NEAREST:gl.LINEAR);
    gl.texParameteri(T,gl.TEXTURE_MAG_FILTER,j?gl.NEAREST:gl.LINEAR);
    gl.texParameteri(T,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(T,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texImage2D(T,0,j?gl.DEPTH_COMPONENT24:gl.RGBA8,w,h,0,j?gl.DEPTH_COMPONENT:gl.RGBA,j?gl.UNSIGNED_INT:gl.UNSIGNED_BYTE,null);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,j?gl.DEPTH_ATTACHMENT:gl.COLOR_ATTACHMENT0,T,maps[j],0)
   }
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw new Error("WebGL frame incomplete");
   width=w;height=h;
  }
  gl.useProgram(a.P);gl.uniform1i(a.texture3,2);
  gl.useProgram(b.P);gl.uniform1i(b.frame,0);gl.uniform1i(b.depthMap,1);
  gl.clearColor(.11,.025,.029,1);
  function render({view,list,close},w,h,motion){
   gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
   if(w!==width||h!==height)resize(w,h);
   gl.viewport(0,0,w,h);gl.enable(gl.DEPTH_TEST);
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.useProgram(a.P);
   gl.uniform1f(a.moving,motion);
   gl.uniform3fv(a.eye,view.eye);gl.uniformMatrix4fv(a.clip,false,view.mat);
   for(const o of list){
    const shape=meshes[o.id];gl.bindVertexArray(shape.vao);
    gl.uniformMatrix4fv(a.basis,false,o.m);gl.uniform3fv(a.tint,o.tint);
    gl.drawElements(gl.TRIANGLES,shape.count,shape.type,0)
   }
   gl.bindVertexArray(null);
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.DEPTH_TEST);
   gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
   gl.useProgram(b.P);gl.uniform1f(b.moving,motion);
   gl.uniform2f(b.texel,1/w,1/h);gl.uniform1f(b.focus,12.9-.36*close);
   gl.drawArrays(gl.TRIANGLES,0,3)
  }
  return {render,dispose}
 }catch(e){dispose();throw e}
}
export function mount(canvas){
 const gl=canvas.getContext('webgl2',{alpha:false,depth:false,stencil:false,antialias:false,preserveDrawingBuffer:false});
 if(!gl)throw new Error("Для работы объёмной модели необходим WebGL 2");
 let gpu=renderer(gl),dead=false,lost=false,playing=false,weak=false;
 let clock=0,start=performance.now(),yaw=0,pitch=0,zoom=1;
 let frame=0,timer=0,fast=false,previous=0,slow=0,budget=737280;
 const touches=new Map(),listeners=[],oldTouch=canvas.style.touchAction;
 canvas.style.touchAction="pan-y";
 let axis='';
 function listen(obj,type,fn,opts){
  obj.addEventListener(type,fn,opts);
  listeners.push(()=>obj.removeEventListener(type,fn,opts))
 }
 function request(){
  if(!dead&&!lost&&!frame)frame=requestAnimationFrame(paint)
 }
 function tick(now){
  clock=clamp(clock+max(0,now-start)/16000);
  start=now;
  if(clock>=1)playing=false
 }
 function paint(){
  frame=0;
  if(dead||lost)return;
  const now=performance.now();
  if(playing)tick(now);
  const W=canvas.clientWidth,H=canvas.clientHeight;
  if(W<1||H<1)return;
  const high=min(window.devicePixelRatio||1.0,sqrt(1830000/(W*H)),2.5,3280/max(W,H));
  const rw=Math.round(W*high),rh=Math.round(H*high);
  if(canvas.width!==rw)canvas.width=rw;if(canvas.height!==rh)canvas.height=rh;
  const moving=playing||fast;
  if(moving&&previous){
   const dt=now-previous;
   if(dt>55)slow++;else slow=max(0,slow-1);
   if(slow>=6&&budget>340000){budget=max(335000,budget*.635);slow=0}
  }
  previous=moving?now:0;
  const ratio=moving?min(high,sqrt((fast?min(412000,budget):budget)/(W*H))):high;
  const w=max(1,Math.round(W*ratio)),h=max(1,Math.round(H*ratio));
  gpu.render(compose(clock,weak,w,h,yaw,pitch,zoom),w,h,moving?1:0);
  if(playing)request()
 }
 function resetView(){yaw=0;pitch=0;zoom=1;request()}
 function orbit(dx,dy,mult){
  yaw=clamp(yaw+dx,-1.14,1.14);
  pitch=clamp(pitch+dy,-.79,.77);zoom=clamp(zoom*mult,.705,2.55);
  request()
 }
 function move(){
  fast=true;clearTimeout(timer);
  timer=setTimeout(()=>{fast=false;request()},148)
 }
 function point(e){return [e.clientX,e.clientY]}
 function span(){
  const [a,b]=touches.values();
  return max(8,Math.hypot(a[0]-b[0],a[1]-b[1]))
 }
 listen(canvas,'pointerdown',e=>{
  if(e.button!==0)return;
  if(!touches.size)axis=e.pointerType==='touch'?'pending':'free';
  touches.set(e.pointerId,point(e));
  if(touches.size>1)axis='pinch';
  if(e.pointerType!=='touch')canvas.setPointerCapture(e.pointerId)
 });
 listen(canvas,'pointermove',e=>{
  let prev=touches.get(e.pointerId);
  if(!prev||axis==='scroll')return;
  if(axis==='pending'){
   const dx=abs(e.clientX-prev[0]),dy=abs(e.clientY-prev[1]);
   if(max(dx,dy)<6)return;
   axis=dx>dy*1.15?'orbit':'scroll';
   if(axis==='scroll')return;
  }
  if(axis==='pinch'&&touches.size<2)return;
  const d=touches.size>=2?span():0;
  touches.set(e.pointerId,point(e));
  move();
  if(d)orbit(0,0,span()/d);
  else {
   const sensitivity=2.55/max(320,canvas.clientWidth);
   orbit((prev[0]-e.clientX)*sensitivity,(e.clientY-prev[1])*sensitivity,1)
  }
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture'])listen(canvas,type,e=>touches.delete(e.pointerId));
 listen(canvas,'wheel',e=>{
  if(!e.ctrlKey&&canvas.closest('[data-scroll-story]'))return;
  e.preventDefault();move();
  orbit(0,0,Math.exp(-clamp(e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?220:1),-184,184)*.0017))
 },{passive:false});
 listen(canvas,'webglcontextlost',e=>{e.preventDefault();lost=true;cancelAnimationFrame(frame);frame=0});
 listen(canvas,'webglcontextrestored',()=>{gpu=renderer(gl);lost=false;start=performance.now();request()});
 listen(document,'visibilitychange',()=>{start=performance.now();request()});
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(request):null;
 if(observer)observer.observe(canvas);else listen(window,'resize',request);
 request();
 return {
  setResistance(value){weak=!!value;request()},
  play(){if(playing||dead)return;if(clock>=1)clock=0;playing=true;start=performance.now();request()},
  pause(){if(playing)tick(performance.now());playing=false;request()},
  seek(t){if(!Number.isFinite(t))return;clock=clamp(t);start=performance.now();if(clock===1)playing=false;request()},
  reset(){clock=0;playing=false;resetView()},
  resetView,
  snapshot(){return {yaw,pitch,zoom}},
  restore(v){yaw=v.yaw;pitch=v.pitch;zoom=v.zoom;request()},
  nudge(dx=0,dy=0,mult=1){orbit(dx*.16,dy*.16,mult)},
  get time(){return clock},
  get playing(){return playing},
  destroy(){
   if(dead)return;
   dead=true;playing=false;
   observer?.disconnect();for(const remove of listeners)remove();
   canvas.style.touchAction=oldTouch;
   clearTimeout(timer);cancelAnimationFrame(frame);
   for(const id of touches.keys())if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
   touches.clear();
   if(!lost)gpu.dispose();
   gpu=null;
   // Release the backing store, keeping this HTMLCanvasElement reusable.
   canvas.width=canvas.height=1;
   releaseCache()
  }
 }
}
