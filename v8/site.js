/* shared helpers */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const still=matchMedia('(prefers-reduced-motion:reduce)').matches,fine=matchMedia('(hover:hover) and (pointer:fine)').matches;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>1-Math.pow(1-t,3);

/* Sound: small synthesised notes. Browsers only allow sound after the first click or key press. */
const Sound={ac:null,on:true,out:null,
  wake(){
    if(!this.ac){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;this.ac=new A();this.out=this.ac.createGain();this.out.gain.value=.5;this.out.connect(this.ac.destination)}
    if(this.ac.state==='suspended')this.ac.resume();
  },
  ready(){return this.on&&this.ac&&this.ac.state==='running'},
  tone(f,{type='sine',a=.004,d=.18,g=.08,to=f,at=0}={}){
    if(!this.ready())return;
    const t=this.ac.currentTime+at,o=this.ac.createOscillator(),v=this.ac.createGain();
    o.type=type;o.frequency.setValueAtTime(f,t);if(to!==f)o.frequency.exponentialRampToValueAtTime(to,t+d);
    v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(g,t+a);v.gain.exponentialRampToValueAtTime(.0001,t+a+d);
    o.connect(v).connect(this.out);o.start(t);o.stop(t+a+d+.02);
  },
  noise({d=.03,g=.05,f=3000,q=1.2,at=0}={}){
    if(!this.ready())return;
    const c=this.ac,t=c.currentTime+at,n=Math.floor(c.sampleRate*d),b=c.createBuffer(1,n,c.sampleRate),x=b.getChannelData(0);
    for(let i=0;i<n;i++)x[i]=(Math.random()*2-1)*Math.pow(1-i/n,3);
    const s=c.createBufferSource(),k=c.createBiquadFilter(),v=c.createGain();
    s.buffer=b;k.type='bandpass';k.frequency.value=f;k.Q.value=q;v.gain.value=g;s.connect(k).connect(v).connect(this.out);s.start(t);
  }};
for(const e of['pointerdown','keydown'])addEventListener(e,()=>Sound.wake(),{passive:true});
function soundButton(btn){
  try{Sound.on=localStorage.getItem('fp-sound')!=='off'}catch{}
  const show=()=>{btn.setAttribute('aria-pressed',Sound.on);btn.setAttribute('aria-label',Sound.on?'Turn sound off':'Turn sound on')};
  show();
  btn.addEventListener('click',()=>{Sound.on=!Sound.on;try{localStorage.setItem('fp-sound',Sound.on?'on':'off')}catch{}show();if(Sound.on)setTimeout(()=>Note.click(),60)});
}
function hoverSounds(){
  $$('[data-note]').forEach(e=>{
    e.addEventListener('pointerenter',v=>{if(v.pointerType==='mouse')Note.hover(+e.dataset.note||0)});
    e.addEventListener('click',()=>Note.click());
  });
}
/* reveal on scroll */
function reveal(){
  const o=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');o.unobserve(e.target)}}),{rootMargin:'0px 0px -12% 0px',threshold:.08});
  $$('.rv').forEach(e=>o.observe(e));
}
/* copy the email, since mail links do not open for everyone */
function copyEmail(btn,mail){
  const was=btn.textContent;
  btn.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(mail);btn.textContent='Copied'}catch{btn.textContent='Press and hold to copy'}setTimeout(()=>{btn.textContent=was},1800)});
}
/* phone menu */
function menu(btn,nav){
  const set=v=>{btn.setAttribute('aria-expanded',v);btn.textContent=v?'Close':'Menu';document.documentElement.classList.toggle('menu',v)};
  btn.addEventListener('click',()=>set(btn.getAttribute('aria-expanded')!=='true'));
  $$('a',nav).forEach(a=>a.addEventListener('click',()=>set(false)));
  addEventListener('keydown',e=>{if(e.key==='Escape')set(false)});
}
{
const root=document.documentElement,MAIL='hello@firstprinciple.digital';
/* sounds: small switches for the menu, a string for the line */
const pitch=[1,1.12,1.26,1.41,1.58,1.78,2];
const pluck=(f,g=.07)=>{Sound.tone(f,{type:'triangle',g,d:1.1});Sound.tone(f*2,{g:g*.4,d:.5});Sound.tone(f*3,{g:g*.18,d:.25})};
window.Note={hover:i=>{const p=pitch[i%7];Sound.noise({f:2600*p,q:2.2,d:.016,g:.3});Sound.tone(210*p,{type:'triangle',g:.045,d:.035,to:120*p})},click:()=>{Sound.noise({f:1500,q:1.4,d:.03,g:.5});Sound.tone(150,{type:'triangle',g:.12,d:.07,to:80});Sound.noise({f:3400,q:2,d:.014,g:.3,at:.07})}};
soundButton($('#sound'));hoverSounds();reveal();menu($('#burger'),$('#nav'));copyEmail($('#copy'),MAIL);copyEmail($('#copy2'),MAIL);
const looks=[];$('#theme').addEventListener('click',()=>{const l=root.classList.toggle('light');try{localStorage.setItem('fp-look',l?'light':'dark')}catch{}looks.forEach(f=>f())});
const css=n=>getComputedStyle(root).getPropertyValue(n).trim(),rgb=n=>{const h=css(n).replace('#','');return[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255)};
const star=(x,y,r)=>`M${x} ${y-r}A${r} ${r} 0 0 0 ${x+r} ${y}A${r} ${r} 0 0 0 ${x} ${y+r}A${r} ${r} 0 0 0 ${x-r} ${y}A${r} ${r} 0 0 0 ${x} ${y-r}Z`;
const EO='cubic-bezier(.16,1,.3,1)',EIO='cubic-bezier(.7,0,.2,1)';

/* pages: each has its own address after the # */
const views=$$('.view');
let now='home',routeWire=()=>{},onView=[],openTab=()=>{},clicked=false,key=location.hash;const pos={};
history.scrollRestoration='manual';addEventListener('scroll',()=>{if(key===location.hash)pos[key]=scrollY},{passive:true});
function show(first){const h=decodeURIComponent(location.hash.slice(1))||'home',el=document.getElementById(h);let v=el&&el.closest('.view');if(!v)v=$('#home');const name=v.dataset.view,sw=name!==now,back=!first&&!clicked,part=name.split('-')[0]==='case'?'cases':name;clicked=false;
  const paint=()=>{views.forEach(x=>x.classList.toggle('on',x===v));now=name;document.title=v.dataset.title;$$('#nav a').forEach(a=>a.dataset.nav===part?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));const tab=h==='subscription'||h==='one-off';if(tab)openTab(h);onView.forEach(f=>f(name));routeWire();key=location.hash;
    if(back&&pos[key]!=null)scrollTo(0,pos[key]);else if(el&&el!==v&&!tab)el.scrollIntoView();else if(sw||!first)scrollTo(0,0)};
  if(sw&&!first&&!still&&document.startViewTransition)document.startViewTransition(paint);else paint();
  if(!first&&sw)$('#main').focus({preventScroll:true})}
addEventListener('hashchange',()=>show());
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a)return;clicked=a.getAttribute('href')!==location.hash;const n=a.dataset.need;if(n)$$('#b-need,#c-need').forEach(s=>s.value=n);
  if(a.getAttribute('href')===(location.hash||'#home')){e.preventDefault();clicked=false;const t=document.getElementById(a.getAttribute('href').slice(1));t.classList.contains('view')?scrollTo({top:0,behavior:still?'auto':'smooth'}):t.scrollIntoView({behavior:still?'auto':'smooth'})}});

/* the opening: stars, drawing guides, three tiles, one star, the name, then the logo takes its place */
const introHTML=$('#intro').outerHTML;let started=0;
function playIntro(){let el=$('#intro');if(!el){document.body.insertAdjacentHTML('afterbegin',introHTML);el=$('#intro');root.classList.add('loading')}
  const cv=$('canvas',el),sv=$('svg',el),mk=$('.mk',el),bg=$('.bgd',el),W=innerWidth,H=innerHeight,dpr=Math.min(devicePixelRatio||1,2);let over=false;const an=[];
  const A=(e,k,o)=>{const a=e.animate(k,{fill:'both',easing:EO,...o});an.push(a);return a};
  const r=sv.getBoundingClientRect(),u=r.width/1042,big=(W<760?2.5:1.75),cx=521,mx=67;
  const move=`translate(${cx-mx}px,0px) scale(${big})`;mk.style.transformOrigin='67px -50px';
  /* stars that fall into the tiles */
  cv.width=W*dpr;cv.height=H*dpr;const c=cv.getContext('2d');c.scale(dpr,dpr);const col=css('--ink'),blue=css('--blue'),ox=r.left+r.width/2,oy=r.top+r.height*(69/150),s=134*u*big;
  const inTile=()=>{for(;;){const x=Math.random()-.5,y=Math.random()-.5;if(x>.02&&y>.02)continue;return[ox+x*s,oy+y*s]}};
  const P=[...Array(W<760?150:320)].map((_,i)=>{const[tx,ty]=inTile();return{x:Math.random()*W,y:Math.random()*H,tx,ty,z:.5+Math.random()*1.5,d:Math.random(),b:i%9===0}});
  const t0=performance.now();
  (function f(n){if(over)return;const t=n-t0;c.clearRect(0,0,W,H);for(const p of P){const a=clamp((t-p.d*420)/420),q=clamp((t-620-p.d*420)/680),k=q*q*q*(q*(q*6-15)+10),sw=Math.sin(k*Math.PI)*90*(p.d-.5),x=mix(p.x,p.tx,k)+sw,y=mix(p.y,p.ty,k)-sw,o=a*(1-clamp((t-1420-p.d*160)/260))*(.35+.65*Math.max(k,.5+.5*Math.sin(t*.005+p.d*40)));if(o<=0)continue;c.globalAlpha=o;c.fillStyle=p.b?blue:col;const z=p.z*(1+k*.5);c.fillRect(x-z/2,y-z/2,z,z)}if(t<2100)requestAnimationFrame(f);else c.clearRect(0,0,W,H)})(t0);
  A(mk,[{transform:move},{transform:move}],{duration:1});
  $$('.gd',el).forEach((g,i)=>{A(g,[{strokeDashoffset:1},{strokeDashoffset:0}],{duration:900,delay:260+i*45,easing:EIO});A(g,[{opacity:.55},{opacity:0}],{duration:420,delay:1850+i*12,easing:'linear'})});
  $$('.t',el).forEach((t,i)=>A(t,[{opacity:0,transform:['translate(-26px,-26px)','translate(26px,-26px)','translate(-26px,26px)'][i]},{opacity:1,transform:'none'}],{duration:620,delay:1240+i*90}));
  A($('.lk-s',el),[{opacity:0,transform:'scale(.05) rotate(-180deg)'},{opacity:1,transform:'scale(1.18) rotate(0)',offset:.6},{opacity:1,transform:'none'}],{duration:760,delay:1560,easing:'cubic-bezier(.3,0,.2,1)'});
  $$('.ray',el).forEach((q,i)=>A(q,[{opacity:0,transform:i?'scaleY(.05)':'scaleX(.05)'},{opacity:.95,transform:'none',offset:.42},{opacity:0,transform:i?'scaleY(1.5) scaleX(.3)':'scaleX(1.5) scaleY(.3)'}],{duration:820,delay:1800+i*40}));
  A(mk,[{transform:move},{transform:'none'}],{duration:820,delay:2250,easing:EIO});
  $$('.w path',el).forEach((l,i,all)=>{const d=l.classList.contains('dot');A(l,d?[{opacity:0,transform:'translateY(-46px)'},{opacity:1,transform:'none'}]:[{opacity:0,transform:'translate(-34px,0)'},{opacity:1,transform:'none'}],{duration:d?620:700,delay:d?3010+(i-all.length+3)*80:2430+i*30})});
  const T=setTimeout(finish,3720);
  function finish(){if(over)return;over=true;clearTimeout(T);an.forEach(a=>{try{a.finish()}catch{}});$$('.gd,.ray',el).forEach(g=>g.remove());
    const q=$('.logo svg').getBoundingClientRect(),R=sv.getBoundingClientRect();
    root.classList.remove('loading');started=performance.now();onStart.forEach(f=>f());
    bg.animate([{opacity:1},{opacity:0}],{duration:620,easing:'ease-out',fill:'both'});cv.remove();
    $('.logo').style.opacity=0;
    sv.animate([{transform:'none'},{transform:`translate(${q.left+q.width/2-R.left-R.width/2}px,${q.top+q.height/2-R.top-R.height/2}px) scale(${q.width/R.width})`}],{duration:860,easing:'cubic-bezier(.75,0,.12,1)',fill:'both'}).finished.then(()=>{$('.logo').style.opacity='';el.remove()});el.style.pointerEvents='none'}
  el.addEventListener('click',finish);addEventListener('keydown',finish,{once:true});addEventListener('wheel',finish,{once:true,passive:true})}
const onStart=[];

/* the idea: a tangle comes apart, only what is true is left, and it becomes a product */
{const box=$('#hero'),cv=$('#idea'),crisp=$('#crisp'),sb=$('#stagebox'),tl=$$('#tl button'),small=innerWidth<760;
 const PICS=[['ss-dash',0],['vc-map',0],['notch-hero',0]],AR=1.6,GX=small?112:176,GY=Math.round(GX/AR),N=GX*GY;
 const gl=cv.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:true});
 const place=()=>{const b=box.getBoundingClientRect(),s=sb.getBoundingClientRect();const w=Math.min(s.width,s.height*AR),h=w/AR;return{W:b.width,H:b.height,x:s.left-b.left+s.width/2,y:s.top-b.top+s.height/2,w,h,S:Math.min(s.width,s.height)*.5}};
 let g=place(),pic=0;const lay=()=>{g=place();Object.assign(crisp.style,{left:g.x-g.w/2+'px',top:g.y-g.h/2+'px',width:g.w+'px',height:g.h+'px'})};lay();
 const mark=i=>tl.forEach((b,j)=>{b.setAttribute('aria-pressed',i===j);if(j<i)b.style.setProperty('--p',1);if(j>i)b.style.setProperty('--p',0)});
 if(still||!gl){crisp.classList.add('on');mark(3);tl[3].style.setProperty('--p',1);new ResizeObserver(lay).observe(box);tl.forEach(b=>b.disabled=true)}
 else{
 const VS=`precision highp float;attribute vec3 a0,a1,a2,aC;attribute vec2 a3;attribute float aR;uniform vec4 uT;uniform vec2 uR,uM,uP,uB;uniform vec3 uO,uI,uL;uniform float uN,uD,uF,uA;varying vec4 vC;varying float vQ;
 float e(float t,float r){float x=clamp(t*1.7-r*.7,0.,1.);return x*x*x*(x*(x*6.-15.)+10.);}
 vec3 rot(vec3 p,float a,float b){float c=cos(a),s=sin(a);p.xz=mat2(c,-s,s,c)*p.xz;c=cos(b);s=sin(b);p.yz=mat2(c,-s,s,c)*p.yz;return p;}
 void main(){float e1=e(uT.x,aR),e2=e(uT.y,fract(aR*7.3)),e3=e(uT.z,a3.x*.6+(1.-a3.y)*.25+aR*.15),e4=e(uT.w,aR);
 float w=uN*.5+aR*6.28;vec3 q=a0+.035*vec3(sin(w+a0.y*4.),cos(w*.8+a0.x*4.),sin(w*.7));
 q=rot(q,uN*.16+uB.x*.5,.42+uB.y*.35);vec3 f=q*1.1+a1*(1.0+.7*aR)+.05*vec3(sin(w),cos(w*1.1),0.);
 vec3 p=mix(q,f,e1);float k=1./(1.55-p.z*.42);vec2 A=p.xy*k*1.16*uO.z;
 vec2 M=(a2.xy+.0028*vec2(sin(w*1.3),cos(w)))*uO.z*.80;vec2 G=(a3-.5)*uP;
 vec2 x=mix(mix(mix(A,M,e2),G,e3),A,e4);
 vec2 c=uO.xy+x;vec2 d=c-uM;float l=length(d);float push=exp(-l*l/5200.)*(1.-e3*.55*(1.-e4));c+=normalize(d+.001)*push*34.;
 float hid=step(1.5,a2.z);float al=mix(.38+.6*smoothstep(-.9,1.,p.z),.8,e1);al*=mix(1.,1.-hid,max(e1*.72,e2));al=mix(al,1.,e2*(1.-hid));al=mix(al,1.,e3);al=mix(al,.30+.62*smoothstep(-.9,1.,p.z),e4);
 vec3 st=mix(uI,uL,step(.5,a2.z)*(1.-hid)+hid*step(.86,aR));vec3 co=mix(st,aC,e3*(1.-e4));
 float cell=uP.x/${GX.toFixed(1)};float sz=mix(1.5+1.25*k*aR,uO.z*.80*${small?'.0265':'.0212'},e2*(1.-hid));sz=mix(sz,cell*1.12,e3*(1.-e4));
 vQ=e3*(1.-e4);vC=vec4(co,al*uF);gl_PointSize=max(1.,sz*uD);gl_Position=vec4(c.x/uR.x*2.-1.,1.-c.y/uR.y*2.,0.,1.);}`;
 const FS=`precision mediump float;varying vec4 vC;varying float vQ;void main(){vec2 p=gl_PointCoord-.5;float r=smoothstep(.5,.34,length(p));float a=mix(r,1.,vQ)*vC.a;gl_FragColor=vec4(vC.rgb*a,a);}`;
 const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(o));return o};
 const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);gl.useProgram(pr);
 const a0=new Float32Array(N*3),a1=new Float32Array(N*3),a2=new Float32Array(N*3),a3=new Float32Array(N*2),aR=new Float32Array(N),aC=new Float32Array(N*3);
 const R=(()=>{let s=7;return()=>(s=(s*16807)%2147483647)/2147483647})(),gs=()=>(R()+R()+R()-1.5)/1.5;
 for(let i=0;i<N;i++){const u=R()*Math.PI*2,j=3*i; /* a long knotted line */
  const fa=u*11+1.3*Math.sin(u*3),fb=1.25*Math.sin(u*7+.8*Math.cos(u*2)),rr=.92+.1*Math.sin(u*5+1),cb2=Math.cos(fb),kx=rr*Math.cos(fa)*cb2*1.04,ky=rr*Math.sin(fb+.35*Math.sin(u*4)),kz=rr*Math.sin(fa)*cb2,th=R()<.88?.013:.13;
  a0[j]=kx+gs()*th;a0[j+1]=ky+gs()*th;a0[j+2]=kz+gs()*th;const q=R()*6.283,z=R()*2-1,m=Math.sqrt(1-z*z);a1[j]=m*Math.cos(q)*1.25;a1[j+1]=m*Math.sin(q)*.8;a1[j+2]=z;
  a3[2*i]=((i%GX)+.5)/GX;a3[2*i+1]=(Math.floor(i/GX)+.5)/GY;aR[i]=R();a2[j]=a0[j]*.9;a2[j+1]=a0[j+1]*.9;a2[j+2]=2}
 {const pts=[],st=small?.036:.029,gap=.034,r=.8,sr=.763;for(let x=-1+st/2;x<1;x+=st)for(let y=-1+st/2;y<1;y+=st){const X=Math.abs(x),Y=Math.abs(y);
   const inS=(X-sr)**2+(Y-sr)**2>sr*sr&&X<sr&&Y<sr;let inT=X>gap&&Y>gap&&!(x>0&&y>0);if(inT){const cx=1-.966+.0+r-.8+.834,dx=X-.834,dy=Y-.834;void cx;if(X<.834&&Y<.834&&dx*dx+dy*dy>r*r)inT=false}
   if(inS)pts.push([x,y,1]);else if(inT)pts.push([x,y,0])}
  const id=[...Array(N).keys()];for(let i=N-1;i>0;i--){const k=Math.floor(R()*(i+1));[id[i],id[k]]=[id[k],id[i]]}pts.slice(0,N).forEach((p,n)=>a2.set(p,id[n]*3))}
 const buf=(n,d,s)=>{const b=gl.createBuffer(),l=gl.getAttribLocation(pr,n);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,gl.FLOAT,false,0,0);return b};
 buf('a0',a0,3);buf('a1',a1,3);buf('a2',a2,3);buf('a3',a3,2);buf('aR',aR,1);const cb=buf('aC',aC,3),U={};for(const n of['uT','uR','uM','uP','uB','uO','uI','uL','uN','uD','uF'])U[n]=gl.getUniformLocation(pr,n);
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 const cols=[],imgs=PICS.map(([n],i)=>{const m=new Image();m.src=`img/${n}.webp`;m.decode().then(()=>{const c=document.createElement('canvas');c.width=GX;c.height=GY;const x=c.getContext('2d',{willReadFrequently:true}),h=m.width/AR;x.imageSmoothingQuality='high';x.drawImage(m,0,0,m.width,Math.min(h,m.height),0,0,GX,GY);const d=x.getImageData(0,0,GX,GY).data,o=new Float32Array(N*3);for(let k=0;k<N;k++)for(let j=0;j<3;j++)o[3*k+j]=d[4*k+j]/255;cols[i]=o;if(i===pic)setPic(pic)}).catch(()=>{});return m});
 function setPic(i){pic=i;if(cols[i]){gl.bindBuffer(gl.ARRAY_BUFFER,cb);gl.bufferData(gl.ARRAY_BUFFER,cols[i],gl.STATIC_DRAW)}crisp.src=imgs[i].src}
 /* seconds: hold, come apart, hold, gather, hold, build, hold, untie */
 const K=[2.5,1.5,.25,1.8,1.7,2.0,4.4,1.7],E=K.reduce((a,k)=>(a.push(a[a.length-1]+k),a),[0]),END=E[8],SG=[0,E[1],E[3],E[5]];
 let clk=0,last=0,on=true,raf=0,ink,blu,M=[-999,-999],B=[0,0],Bt=[0,0],D=1;const look=()=>{ink=rgb('--ink');blu=rgb('--blue')};look();looks.push(look);
 const size=()=>{lay();D=Math.min(devicePixelRatio||1,2);cv.width=Math.round(g.W*D);cv.height=Math.round(g.H*D);gl.viewport(0,0,cv.width,cv.height)};new ResizeObserver(size).observe(box);size();
 const ph=(a,b)=>clamp((clk-a)/(b-a));let stg=-1;
 function draw(t){raf=0;const dt=Math.min(.05,(t-last)/1000);last=t;if(started)clk+=dt;if(clk>=END){clk-=END;setPic((pic+1)%PICS.length)}
  const T=[ph(E[1],E[2]),ph(E[3],E[4]),ph(E[5],E[6]),ph(E[7],E[8])];let s=0;SG.forEach((x,i)=>{if(clk>=x)s=i});if(clk>E[7]+.7)s=0;
  if(s!==stg){stg=s;mark(s)}const z=s<3?SG[s+1]:E[7]+.7;tl[s].style.setProperty('--p',s===0&&clk>E[7]?0:clamp((clk-SG[s])/(z-SG[s])).toFixed(3));
  crisp.classList.toggle('on',clk>E[6]-.12&&clk<E[7]-.35);
  B[0]+=(Bt[0]-B[0])*.05;B[1]+=(Bt[1]-B[1])*.05;const f=started?clamp((t-started)/900):0;
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform4f(U.uT,...T);gl.uniform2f(U.uR,g.W,g.H);gl.uniform2f(U.uM,...M);gl.uniform2f(U.uP,g.w,g.h);gl.uniform2f(U.uB,...B);gl.uniform3f(U.uO,g.x,g.y,g.S);gl.uniform3f(U.uI,...ink);gl.uniform3f(U.uL,...blu);gl.uniform1f(U.uN,t/1000%1000);gl.uniform1f(U.uD,D);gl.uniform1f(U.uF,f);gl.drawArrays(gl.POINTS,0,N);
  if(on)raf=requestAnimationFrame(draw)}
 const go=()=>{if(!raf){last=performance.now();raf=requestAnimationFrame(draw)}};
 new IntersectionObserver(([e])=>{on=e.isIntersecting;if(on)go()}).observe(box);
 box.addEventListener('pointermove',e=>{const r=box.getBoundingClientRect();M=[e.clientX-r.left,e.clientY-r.top];Bt=[(M[0]/r.width-.5)*2,(M[1]/r.height-.5)*2]});box.addEventListener('pointerleave',()=>{M=[-999,-999];Bt=[0,0]});
 tl.forEach((b,i)=>b.addEventListener('click',()=>{clk=[E[8]-.01,E[1],E[3],E[5]][i];if(i===0){clk=0}pluck([196,246.9,293.7,392][i],.05)}));
 window.__hero={set:v=>{clk=v},E,get c(){return clk}}}}

/* the line you can pluck */
function lineToy(box){box.innerHTML='<svg role="img" aria-label="A tangled line straightens, passes three stars and becomes a finished screen"></svg>';const svg=$('svg',box);let W=0,geo=null,on=false,raf=0,pm=null,t0=0;const NS='http://www.w3.org/2000/svg',mk=(c,t='path')=>{const e=document.createElementNS(NS,t);e.setAttribute('class',c);svg.append(e);return e};
 const tang=mk('t'),line=mk('l'),card=mk('bg'),cardL=mk('l'),ui=mk('p'),uib=mk('b'),stars=[mk('s'),mk('s'),mk('s')],seg=[0,1,2,3].map(()=>({y:0,v:0}));
 function size(){const r=box.getBoundingClientRect();W=r.width;const H=r.height;if(!W)return;const s=W<760,y=H*.5,R=Math.min(H*.34,W*.13),x0=R*1.35+W*.03,cw=Math.min(W*.27,H*.95),ch=Math.min(H*.7,cw*(s?1.3:.8)),cx=W-cw-W*.05,a=x0+R*1.25,X=[1,2,3].map(i=>a+(cx-a)*i/4);geo={y,R,x0,X,a,b:cx,s};
  const t=y-ch/2,l=cx,r2=cx+cw,bt=y+ch/2,q=s?16:26,p=cw*.09,rr=`M${l} ${y}V${t}H${r2}V${bt-q}Q${r2} ${bt} ${r2-q} ${bt}H${l}V${y}`;card.setAttribute('d',rr+'Z');cardL.setAttribute('d',rr);
  const wv=[];for(let i=0;i<=40;i++){const u=i/40;wv.push(`${(l+p+u*(cw-2*p)).toFixed(1)} ${(t+ch*.52-ch*.17*(u*u*.9+.1*Math.sin(u*11))).toFixed(1)}`)}
  ui.setAttribute('d',`M${l+p+ch*.12} ${t+p+ch*.03}H${l+cw*.52}M${l+p+ch*.12} ${t+p+ch*.085}H${l+cw*.42}M${wv.join('L')}M${l+p} ${t+ch*.6}H${r2-p}M${l+p} ${t+ch*.68}H${l+cw*.72}`);uib.setAttribute('d',star(l+p+ch*.035,t+p+ch*.055,ch*.045)+`M${l+p} ${bt-p-ch*.12}H${l+cw*.5}V${bt-p}H${l+p}Z`)}
 function draw(n){raf=0;const g=geo;if(!g)return;const t=n/1000,o=still?1:ease(clamp((n-t0)/2200)),m=g.s?260:420,p=[];
  for(let i=0;i<=m;i++){const u=i/m,a=u*Math.PI*2*(g.s?9:13),q=1-Math.pow(u,10),rx=g.R*(1.15*Math.sin(a+Math.sin(u*7+t*.1)*1.6)*(.55+.45*Math.sin(u*19+t*.13))),ry=g.R*(Math.cos(a*.83+u*5)*(.6+.4*Math.cos(u*23-t*.11)));p.push(`${mix(g.x0+rx,g.a,1-q).toFixed(1)} ${mix(g.y+ry,g.y,1-q).toFixed(1)}`)}
  tang.setAttribute('d','M'+p.slice(0,Math.max(2,Math.ceil(p.length*clamp(o*1.7)))).join('L'));
  const xs=[g.a,...g.X,g.b],end=mix(g.a,g.b,clamp(o*2.2-.9)+(o>=1?1:0)>1?1:clamp(o*2.2-.9));let d=`M${g.a} ${g.y}`;
  for(let i=0;i<4;i++){const s=seg[i];s.v+=-s.y*.16;s.v*=.955;s.y+=s.v;if(end<=xs[i])break;const x2=Math.min(end,xs[i+1]);d+=`Q${(xs[i]+x2)/2} ${g.y+s.y*2} ${x2} ${g.y}`}line.setAttribute('d',d);
  stars.forEach((e,i)=>{const h=end>=g.X[i]?1:0,z=e._z=(e._z||0)+(h-(e._z||0))*(still?1:.12);e.setAttribute('d',star(g.X[i],g.y,(g.s?11:17)*z*(1+.07*Math.sin(t*1.6+i*2.1))+.01))});
  const c=still?1:clamp(o*3-2);for(const e of[card,cardL,ui,uib])e.style.opacity=c;if(on&&!still)raf=requestAnimationFrame(draw)}
 const kick=()=>{if(!raf)raf=requestAnimationFrame(draw)};new ResizeObserver(()=>{size();kick()}).observe(box);
 new IntersectionObserver(([e])=>{if(e.isIntersecting&&!t0)t0=performance.now();on=e.isIntersecting;if(on)kick()},{threshold:.25}).observe(box);
 const f=[196,246.9,293.7,392],at=x=>{const xs=[geo.a,...geo.X,geo.b];return xs.findIndex((v,j)=>x>=v&&x<xs[j+1])};
 box.addEventListener('pointermove',e=>{if(still||!geo)return;const r=box.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top-geo.y;if(pm!==null&&(pm<0)!==(y<0)){const i=at(x);if(i>=0){seg[i].v+=clamp((y-pm)*.5,-14,14)||4;pluck(f[i],.06)}}pm=y});
 box.addEventListener('pointerleave',()=>pm=null);box.addEventListener('pointerdown',e=>{if(!geo||e.pointerType==='mouse')return;const i=at(e.clientX-box.getBoundingClientRect().left);if(i>=0){seg[i].v=11;setTimeout(()=>pluck(f[i]),60)}})}
$$('[data-string]').forEach(lineToy);

/* one line runs down the page, along the grid, and lights a star at each section */
{const fr=$('#frame'),w=$('#wire'),p=$('path',w),g=$('g',w),secs=$$('[data-dot]');let tab=[],len=0,dots=[],cur=0,tgt=0,raf=0;
 routeWire=()=>{if(now!=='home'){w.style.display='none';return}w.style.display='';const b=fr.getBoundingClientRect(),R=b.width,r=16,hb=$('#hero').getBoundingClientRect();let d=`M0 ${hb.bottom-b.top}V${hb.bottom-b.top+1}`,cx=0;dots=[];
  secs.forEach((s,i)=>{const y=s.getBoundingClientRect().top-b.top,to=cx>0?0:R,dir=to>cx?1:-1;d+=`V${y-r}Q${cx} ${y} ${cx+dir*r} ${y}H${to-dir*r}Q${to} ${y} ${to} ${y+r}`;const f=+s.dataset.dot;dots.push([f*R,y,dir]);cx=to});
  d+=`V${$('.foot').getBoundingClientRect().top-b.top}`;p.setAttribute('d',d);len=p.getTotalLength();g.innerHTML=dots.map(([x,y])=>`<path d="${star(x,y,innerWidth<760?12:17)}"/>`).join('');
  tab=[];for(let i=0;i<=600;i++){const q=p.getPointAtLength(len*i/600);tab.push([q.x,q.y])}p.style.strokeDasharray=len;up()};
 function up(){if(now!=='home')return;const y=-fr.getBoundingClientRect().top+innerHeight*.66;let i=0;while(i<tab.length&&tab[i][1]<=y)i++;tgt=still?1:Math.min(1,i/Math.max(1,tab.length-1));if(!started&&!still)tgt=0;if(!raf)raf=requestAnimationFrame(tick)}
 function tick(){raf=0;if(!tab.length)return;cur+=(tgt-cur)*(still?1:.11);if(Math.abs(tgt-cur)<.0004)cur=tgt;p.style.strokeDashoffset=len*(1-cur);const q=tab[Math.round(cur*(tab.length-1))]||[0,0];
  $$('path',g).forEach((e,i)=>{const[x,y,dir]=dots[i],lit=cur>.005&&(q[1]>y+2||(Math.abs(q[1]-y)<3&&(q[0]-x)*dir>=0));if(lit&&!e.classList.contains('lit')&&Math.abs(tgt-cur)<.25)pluck([293.7,392,440,587.3,659.3,784][i%6],.03);e.classList.toggle('lit',lit)});if(cur!==tgt)raf=requestAnimationFrame(tick)}
 let q=0;new ResizeObserver(()=>{clearTimeout(q);q=setTimeout(()=>routeWire(),60)}).observe(fr);addEventListener('scroll',up,{passive:true});onStart.push(()=>setTimeout(up,600))}

/* three agencies, one tangle: it pulls straight as you scroll */
{const box=$('#knot'),NS='http://www.w3.org/2000/svg',names=['You','Brand','Design','Code','Launch'];box.innerHTML='<svg role="img" aria-label="A line tangled between you, brand, design, code and launch pulls straight into one line"><path class="kl"/></svg>';const svg=$('svg',box),ln=$('path',svg);
 const kn=names.map(n=>{const g=document.createElementNS(NS,'g'),a=document.createElementNS(NS,'path'),t=document.createElementNS(NS,'text');t.textContent=n;t.setAttribute('text-anchor','middle');g.append(a,t);svg.append(g);return{g,a}});
 let W=0,H=0,P=[],A=[],B=[],p=still?1:0,on=false,raf=0;const far=[[0,.5],[.27,.14],[.5,.8],[.75,.2],[1,.62]],way=[0,1,2,0,3,1,2,3,0,1,3,2,0,3,1,2,1,3,2,4];
 const size=()=>{const r=box.getBoundingClientRect();if(!r.width)return;W=r.width;H=r.height;const s=W<700,m=s?40:W*.085,x=f=>m+f*(W-2*m),y=f=>H*.08+f*H*.74;A=far.map(([a,b])=>[x(a),y(b)]);B=far.map((_,i)=>[x(i/4),H*.44]);kn.forEach(k=>k.a.setAttribute('d',star(0,0,s?10:15)));$$('text',svg).forEach(t=>t.setAttribute('y',s?30:42));
  const w=way.map((i,k)=>{const a=k*2.4;return[A[i][0]+(k&&k<19?Math.cos(a)*W*.03:0),A[i][1]+(k&&k<19?Math.sin(a)*H*.12:0)]});P=[];const g=i=>w[clamp(i,0,w.length-1)];
  for(let i=0;i<w.length-1;i++)for(let j=0;j<18;j++){const t=j/18,[a,b,c,d]=[g(i-1),g(i),g(i+1),g(i+2)],f=k=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t*t*t);P.push([f(0),f(1)])}P.push(w[w.length-1])};
 const draw=n=>{raf=0;if(!P.length)return;const r=box.getBoundingClientRect(),to=still?1:clamp((innerHeight*.56-r.top-r.height/2)/(innerHeight*.3));p+=(to-p)*(still?1:.09);if(Math.abs(to-p)<.0006)p=to;const e=p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2,t=n*.0007,N=P.length-1;
  ln.setAttribute('d','M'+P.map(([x,y],i)=>{const w=(1-e)*5;return mix(x+Math.sin(t+i*.09)*w,i/N*W,e).toFixed(1)+' '+mix(y+Math.cos(t*1.2+i*.07)*w,H*.44,e).toFixed(1)}).join('L'));
  kn.forEach((k,i)=>k.g.setAttribute('transform',`translate(${mix(A[i][0],B[i][0],e).toFixed(1)} ${mix(A[i][1],B[i][1],e).toFixed(1)})`));const d=p>.72;if(d!==box.classList.contains('one')){box.classList.toggle('one',d);$('#w2').classList.toggle('lit',d);if(d&&!still)[293.7,392,493.9].forEach((f,i)=>setTimeout(()=>pluck(f,.03),i*90))}
  if(on&&!still)raf=requestAnimationFrame(draw)};
 const kick=()=>{if(!raf)raf=requestAnimationFrame(draw)};new ResizeObserver(()=>{size();kick()}).observe(box);new IntersectionObserver(([e])=>{on=e.isIntersecting;if(on)kick()},{rootMargin:'80px'}).observe(box)}

/* services open one after another as you scroll. On small screens they are all open. */
{const w=$('#svs'),st=$('.stick',w),it=$$('.sv',w),mq=matchMedia('(min-width:900px) and (min-height:600px)');let cur=0;
 const set=i=>{if(i!==cur&&mq.matches&&started)Note.hover(i);cur=i;it.forEach((x,j)=>{x.classList.toggle('on',j===i);const b=$('button',x);b.setAttribute('aria-expanded',!mq.matches||j===i);b.tabIndex=mq.matches?0:-1})};
 const m=()=>{const r=w.getBoundingClientRect();return{top:r.top-66,len:r.height-st.offsetHeight}};
 const up=()=>{if(!mq.matches||now!=='home')return;const{top,len}=m(),q=clamp(-top/len)*5,i=Math.min(4,Math.floor(q));if(i!==cur)set(i);it.forEach((x,j)=>x.style.setProperty('--p',j<i?1:j>i?0:clamp(q-i).toFixed(3)))};
 const mode=()=>{root.classList.toggle('pin',mq.matches);set(0);up();routeWire()};mq.addEventListener('change',mode);mode();addEventListener('scroll',up,{passive:true});
 it.forEach((x,i)=>$('button',x).addEventListener('click',()=>{if(!mq.matches)return;const{top,len}=m();scrollTo({top:scrollY+top+(i+.5)/5*len,behavior:still?'auto':'smooth'})}))}

/* tabs: arrow keys move between them */
document.addEventListener('keydown',e=>{const t=e.target.closest&&e.target.closest('[role=tab]');if(!t||!/^Arrow/.test(e.key))return;const l=$$('[role=tab]',t.closest('[role=tablist]')),n=l[(l.indexOf(t)+(/Right|Down/.test(e.key)?1:-1)+l.length)%l.length];e.preventDefault();n.focus();n.click()});
{const tb=[$('#t-one'),$('#t-sub')],pn=tb.map(t=>document.getElementById(t.getAttribute('aria-controls')));openTab=(id,mv)=>{tb.forEach((t,i)=>{const on=pn[i].id===id;t.setAttribute('aria-selected',on);pn[i].hidden=!on;if(on&&mv&&!still)pn[i].animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:420,easing:EO})})};tb.forEach((t,i)=>t.addEventListener('click',()=>openTab(pn[i].id,1)));openTab('one-off')}

/* lists that open */
$$('[data-acc]').forEach(a=>{const it=$$('.ac',a);it.forEach((x,i)=>$('button',x).addEventListener('click',()=>{const op=!x.classList.contains('open');it.forEach(y=>{const v=y===x&&op;y.classList.toggle('open',v);$('button',y).setAttribute('aria-expanded',v)});setTimeout(()=>routeWire(),480)}))});

/* quotes: one client at a time */
{const q=$$('.qi'),t=$$('.qt button');t.forEach((b,i)=>b.addEventListener('click',()=>{q.forEach((x,j)=>x.classList.toggle('on',j===i));t.forEach((x,j)=>x.setAttribute('aria-selected',j===i))}))}

/* single projects */
{const b=$$('[data-one]'),d=$('#dt');const set=i=>{const o=ONE[i];b.forEach((x,j)=>x.setAttribute('aria-selected',j===i));$('h3',d).textContent=o.n;$('p',d).textContent=o.d;$('ul',d).replaceChildren(...o.l.map(t=>{const l=document.createElement('li');l.textContent=t;return l}));$('.btns .mute',d).textContent=`Usually ${o.t}. Quoted after the call.`;if(!still)d.animate([{opacity:.2,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:320,easing:EO})};b.forEach((x,i)=>x.addEventListener('click',()=>{set(i);if(innerWidth<760)d.scrollIntoView({behavior:still?'auto':'smooth',block:'start'})}))}

/* forms: nothing is sent from the page, the visitor sends the email */
function check(form){let bad=null;$$('[required]',form).forEach(f=>{const v=f.value.trim(),ok=f.type==='email'?/^\S+@\S+\.\S+$/.test(v):v!=='';let e=f.parentNode.querySelector('.err');if(ok){f.removeAttribute('aria-invalid');e&&e.remove()}else{if(!e){e=document.createElement('p');e.className='err';e.id=f.id+'-e';f.after(e);f.setAttribute('aria-describedby',e.id)}e.textContent=f.type==='email'?'Enter an email like name@company.com':f.tagName==='TEXTAREA'?'One line is enough':'Add your name so we know who to reply to';f.setAttribute('aria-invalid','true');bad=bad||f}});bad&&bad.focus();return!bad}
$$('form').forEach(f=>f.addEventListener('input',e=>{if(e.target.getAttribute('aria-invalid'))check2(e.target)}));function check2(t){const ok=t.type==='email'?/^\S+@\S+\.\S+$/.test(t.value.trim()):t.value.trim()!=='';if(ok){t.removeAttribute('aria-invalid');t.parentNode.querySelector('.err')?.remove()}}
function ready(box,subject,body){box.hidden=false;box.innerHTML='<pre></pre><div class="btns"><a class="btn">Open my email app</a><button class="btn o" type="button">Copy the message</button></div><p class="hint"></p>';$('pre',box).textContent=body;$('a',box).href=`mailto:${MAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;$('.hint',box).textContent=`If your email app does not open, copy the message and send it to ${MAIL}`;copyEmail($('button',box),body)}
$('#cform').addEventListener('submit',e=>{e.preventDefault();const f=e.target;if(!check(f))return;const v=n=>f.elements[n].value.trim();ready($('.done',f),'A new project',`Hello,\n\n${v('msg')}\n\nWhat I need: ${v('need')}\n\n${v('name')}\n${v('email')}`);$('.done a',f).click()});

/* booking */
{const days=$('#days'),slots=$('#slots'),mon=$('#mon'),today=new Date();today.setHours(0,0,0,0);let m=new Date(today.getFullYear(),today.getMonth(),1),day=null,time=null;const last=new Date(today.getFullYear(),today.getMonth()+3,1);
 const open=d=>d>today&&d.getDay()%6!==0&&!(d.getMonth()===0&&d.getDate()===1)&&!(d.getMonth()===11&&d.getDate()===25);const left=d=>{for(let i=1;i<=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();i++){const x=new Date(d.getFullYear(),d.getMonth(),i);if(open(x))return true}return false};if(new Date(m.getFullYear(),m.getMonth()+1,0)-today<864e5*8||!left(m))m=new Date(m.getFullYear(),m.getMonth()+1,1);const first=new Date(m);
 const F=(d,o)=>new Intl.DateTimeFormat('en-GB',o).format(d);let tz='';try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone.split('/').pop().replace(/_/g,' ')}catch{}$('#tz').textContent=tz?`Times are shown in ${tz} time.`:'Times are shown in your own time.';
 const stp=n=>{$$('[data-stp]').forEach(s=>s.classList.toggle('on',+s.dataset.stp===n));const h=$(`[data-stp="${n}"] h2`);if(n>1)h.focus({preventScroll:true});if(now==='book')scrollTo({top:n>1&&innerWidth<760?$('.steps').offsetTop-66:0,behavior:still?'auto':'smooth'})};
 function cal(){mon.textContent=F(m,{month:'long',year:'numeric'});$('#mprev').disabled=m<=first;$('#mnext').disabled=m>=last;const n=new Date(m.getFullYear(),m.getMonth()+1,0).getDate(),off=(m.getDay()+6)%7,o=[];for(let i=0;i<off;i++)o.push(document.createElement('i'));
  for(let i=1;i<=n;i++){const d=new Date(m.getFullYear(),m.getMonth(),i),ok=open(d),e=document.createElement(ok?'button':'span');e.textContent=i;if(ok){e.type='button';e.setAttribute('aria-label',F(d,{weekday:'long',day:'numeric',month:'long'}));e.setAttribute('aria-pressed',day&&+day===+d);e.addEventListener('click',()=>{day=d;Note.click();$$('button',days).forEach(b=>b.setAttribute('aria-pressed',b===e));times();if(innerWidth<1080)slots.scrollIntoView({behavior:still?'auto':'smooth',block:'nearest'})})}o.push(e)}
  while(o.length%7)o.push(document.createElement('i'));days.replaceChildren(...o)}
 function times(){const h=document.createElement('h3');h.textContent=F(day,{weekday:'long',day:'numeric',month:'long'});slots.replaceChildren(h,...['10:00','11:00','12:30','14:00','15:00','16:30','18:00'].map((t,i)=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.addEventListener('click',()=>{time=t;Note.click();$('#when').textContent=`${F(day,{weekday:'long',day:'numeric',month:'long'})} at ${t}`;stp(2)});if(!still)b.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:380,delay:i*32,easing:EO,fill:'backwards'});return b}))}
 cal();$('#mprev').addEventListener('click',()=>{m=new Date(m.getFullYear(),m.getMonth()-1,1);cal()});$('#mnext').addEventListener('click',()=>{m=new Date(m.getFullYear(),m.getMonth()+1,1);cal()});$('#back').addEventListener('click',()=>stp(1));
 $('#bform').addEventListener('submit',e=>{e.preventDefault();const f=e.target;if(!check(f))return;const v=n=>f.elements[n].value.trim(),l=[['Name',v('name')],['Email',v('email')],['Company',v('company')],['Phone',v('phone')],['Stage',v('stage')],['Needs',v('need')]].filter(x=>x[1]).map(x=>x.join(': ')).join('\n');
  ready($('#bdone'),'Intro call request',`Hello,\n\nI would like a 30 minute intro call on ${$('#when').textContent}${tz?` (${tz} time)`:''}.\n\n${l}${v('msg')?`\n\n${v('msg')}`:''}`);stp(3)});
 onView.push(n=>{if(n==='book'&&$('[data-stp="3"]').classList.contains('on'))stp(1)})}

/* playground: tiles and stars */
{const t=$('#tiles'),R=[0,1,2,3];const pat=(x,y)=>{const a=x%2,b=y%2;return a?(b?2:1):(b?3:0)};
 t.innerHTML=[...Array(48)].map((_,i)=>{const x=i%8,y=i>>3;let q=pat(x,y);return`<button type="button" aria-label="Turn tile ${i+1}" style="--q:${q}" class="${(i*7)%11===3?'bl':''}"></button>`}).join('');void R;
 $$('button',t).forEach((b,i)=>{let q=+b.style.getPropertyValue('--q');const go=()=>{b.style.setProperty('--q',++q);pluck([196,220,246.9,293.7,329.6,392,440,493.9][i%8]*(1+(i>>3)%2),.045)};b.addEventListener('click',go);b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&!still)go()})});
 const c=$('#sky'),x=c.getContext('2d');let W=0,H=0,S=[],raf=0,on=false,P=null,D=1;const size=()=>{const r=c.getBoundingClientRect();if(!r.width)return;D=Math.min(devicePixelRatio||1,2);W=r.width;H=r.height;c.width=W*D;c.height=H*D;if(!S.length)S=[...Array(Math.round(W*H/5200))].map(()=>({x:Math.random(),y:Math.random(),a:Math.random()*6.3,s:.5+Math.random()*1.6}))};
 const draw=t=>{raf=0;x.setTransform(D,0,0,D,0,0);x.clearRect(0,0,W,H);const ink=css('--ink'),bl=css('--blue'),k=S.map(s=>[s.x*W+Math.sin(t*.0003+s.a)*9,s.y*H+Math.cos(t*.00026+s.a)*9,s]);
  if(P){const n=k.map(p=>[Math.hypot(p[0]-P[0],p[1]-P[1]),p]).filter(p=>p[0]<170).sort((a,b)=>a[0]-b[0]).slice(0,11).map(p=>p[1]);x.strokeStyle=bl;for(let i=0;i<n.length;i++)for(let j=i+1;j<n.length;j++){const d=Math.hypot(n[i][0]-n[j][0],n[i][1]-n[j][1]);if(d<110){x.globalAlpha=1-d/110;x.beginPath();x.moveTo(n[i][0],n[i][1]);x.lineTo(n[j][0],n[j][1]);x.stroke()}}}
  k.forEach(([a,b,s])=>{const near=P?clamp(1-Math.hypot(a-P[0],b-P[1])/170):0,z=s.s*(1+near*1.6)+(s.big?4:0);x.globalAlpha=.4+.6*Math.max(near,.5+.5*Math.sin(t*.002+s.a*3));x.fillStyle=near>.05||s.big?bl:ink;x.fill(new Path2D(star(a,b,z*1.9)))});x.globalAlpha=1;if(on&&!still)raf=requestAnimationFrame(draw)};
 new ResizeObserver(()=>{size();if(!raf)raf=requestAnimationFrame(draw)}).observe(c);new IntersectionObserver(([e])=>{on=e.isIntersecting;if(on&&!raf)raf=requestAnimationFrame(draw)}).observe(c);
 const at=e=>{const r=c.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};c.addEventListener('pointermove',e=>{P=at(e);if(still&&!raf)raf=requestAnimationFrame(draw)});c.addEventListener('pointerleave',()=>P=null);c.addEventListener('pointerdown',e=>{const p=at(e);S.push({x:p[0]/W,y:p[1]/H,a:Math.random()*6,s:1.6,big:1});P=p;pluck(260+Math.random()*420,.05)});
 $('#replay').addEventListener('click',()=>{location.hash='home';scrollTo(0,0);setTimeout(()=>{started=0;if(!still)playIntro()},60)})}

/* footer: the three dots of the logo get loose, and you put them back */
{const y=$('#yard'),wd=$('.wd',y),dots=$$('.dt',y),say=$('#ysay'),ag=$('#yagain'),O=[0,1,-1],PN=[392,493.9,587.3];let raf=0,see=false,t0=0,state='rest',left=0,last=0,drag=null;let best=0;try{best=+localStorage.getItem('fp-dots')||0}catch{}
 const slot=i=>{const b=y.getBoundingClientRect(),r=dots[i].getBoundingClientRect();return{x:r.left-b.left+r.width/2,y:r.top-b.top+r.height/2,w:r.width}};
 const T=dots.map((d,i)=>{const b=document.createElement('button'),q=d.getBBox();b.type='button';b.className='tile';b.hidden=true;b.setAttribute('aria-label',`Loose dot ${i+1} of 3. Press Enter to put it back.`);b.innerHTML=`<svg viewBox="${q.x} ${q.y} ${q.width} ${q.height}" aria-hidden="true"><path d="${d.getAttribute('d')}"/></svg>`;y.append(b);return{b,i,x:0,y:0,vx:0,vy:0,a:0,va:0,s:1,m:'home',j:i,w:i*2.1}});
 const put=t=>{t.b.style.transform=`translate(${t.x-t.z/2}px,${t.y-t.z/2}px) rotate(${t.a}deg) scale(${t.s})`};
 const kick=()=>{if(!raf&&see&&!still){last=performance.now();raf=requestAnimationFrame(tick)}};
 const lim=t=>{const b=y.getBoundingClientRect(),r=wd.getBoundingClientRect(),h=$('.say2',y).getBoundingClientRect();return{l:t.z/2+4,r:b.width-t.z/2-4,t:h.bottom-b.top+t.z/2,b:Math.max(h.bottom-b.top+t.z/2+10,slot(1).y-slot(1).w*.5-t.z*.8)}};
 const free=j=>dots[j].classList.contains('gone')&&!T.some(t=>t.m==='snap'&&t.j===j);
 const near=t=>{let k=-1,d=1e9;dots.forEach((_,j)=>{if(!free(j))return;const s=slot(j),e=Math.hypot(s.x-t.x,s.y-t.y);if(e<Math.max(48,s.w*1.35)&&e<d){d=e;k=j}});return k};
 const mark=k=>dots.forEach((d,j)=>d.classList.toggle('near',j===k));
 function loosen(){state='loose';left=3;t0=0;ag.hidden=true;say.textContent='Three dots got loose. Put them back on the i’s.';T.forEach((t,i)=>{const go=()=>{const s=slot(i),W=y.clientWidth;t.z=Math.max(s.w*1.2,42);t.b.style.width=t.b.style.height=t.z+'px';t.x=s.x;t.y=s.y;t.s=s.w/t.z;t.a=0;t.m='free';t.vx=[-110,60,150][i]*Math.min(1,W/900);t.vy=-260-40*i;t.va=[-40,55,30][i];t.b.hidden=false;dots[i].classList.add('gone');if(still){const l=lim(t);t.x=W*[.2,.5,.8][i];t.y=(l.t+l.b)/2;t.s=1}put(t);pluck([293.7,246.9,196][i],.05);kick()};still?go():setTimeout(go,i*170)})}
 function snap(t,j){t.m='snap';t.j=j;t.ta=t.a+((((O[j]-O[t.i])*90-t.a)%360+540)%360-180);mark(-1);if(still)done(t);else kick()}
 function done(t){t.m='home';t.b.hidden=true;dots[t.j].classList.remove('gone');pluck(PN[3-left],.07);left--;if(!left)win()}
 function win(){state='won';const sec=Math.max(.1,(performance.now()-t0)/1000),n=sec.toFixed(1),was=best;if(!best||sec<best){best=+n;try{localStorage.setItem('fp-dots',n)}catch{}}
  say.textContent=`All back in ${n} seconds${was?(sec<was?', your best yet':`. Your best is ${best}`):''}. You notice small things. So do we.`;ag.hidden=false;
  [392,493.9,587.3,784].forEach((f,i)=>setTimeout(()=>pluck(f,.05),180+i*110));if(!still)$$('path',wd).forEach((l,i)=>l.animate([{transform:'none',fill:css('--ink')},{transform:'translateY(-9px)',fill:css('--blue'),offset:.4},{transform:'none',fill:css('--ink')}],{duration:760,delay:140+i*42,easing:'ease-in-out'}))}
 function tick(n){raf=0;const dt=Math.min(.033,(n-last)/1000);last=n;let live=false;
  for(const t of T){if(t.m==='home')continue;live=true;if(t.m==='free'){const l=lim(t);t.s+=(1-t.s)*.07;t.w+=dt*.7;t.vx+=Math.cos(t.w*1.3+t.i)*16*dt;t.vy+=Math.sin(t.w+t.i*2)*16*dt;const v=Math.hypot(t.vx,t.vy);if(v>26){const k=Math.pow(.32,dt);t.vx*=k;t.vy*=k}t.va*=Math.pow(.7,dt);t.va+=Math.sign(t.va||1)*4*dt;
     if(t.y>l.b)t.vy-=(260+(t.y-l.b)*4)*dt;t.x+=t.vx*dt;t.y+=t.vy*dt;t.a+=t.va*dt;if(t.x<l.l){t.x=l.l;t.vx=Math.abs(t.vx)*.75}if(t.x>l.r){t.x=l.r;t.vx=-Math.abs(t.vx)*.75}if(t.y<l.t){t.y=l.t;t.vy=Math.abs(t.vy)*.7}}
   else if(t.m==='snap'){const s=slot(t.j),k=1-Math.pow(.000004,dt);t.x+=(s.x-t.x)*k;t.y+=(s.y-t.y)*k;t.a+=(t.ta-t.a)*k;t.s+=(s.w/t.z-t.s)*k;if(Math.hypot(s.x-t.x,s.y-t.y)<.6&&Math.abs(t.ta-t.a)<1.5){done(t);continue}}
   put(t)}if(live&&see)raf=requestAnimationFrame(tick)}
 T.forEach(t=>{const b=t.b;
  b.addEventListener('pointerdown',e=>{if(t.m!=='free'||drag)return;e.preventDefault();b.setPointerCapture(e.pointerId);if(!t0)t0=performance.now();const r=y.getBoundingClientRect();drag={t,dx:t.x-(e.clientX-r.left),dy:t.y-(e.clientY-r.top),n:performance.now()};t.m='drag';t.s=1;t.vx=t.vy=0;b.classList.add('held');Note.hover(t.i)});
  b.addEventListener('pointermove',e=>{if(!drag||drag.t!==t)return;const r=y.getBoundingClientRect(),n=performance.now(),d=Math.max(4,n-drag.n)/1000,x=e.clientX-r.left+drag.dx,Y=e.clientY-r.top+drag.dy;t.vx=mix(t.vx,(x-t.x)/d,.4);t.vy=mix(t.vy,(Y-t.y)/d,.4);t.x=x;t.y=Y;drag.n=n;const k=near(t);if(k>=0)t.a+=((((O[k]-O[t.i])*90-t.a)%360+540)%360-180)*.25;mark(k);put(t)});
  const up=()=>{if(!drag||drag.t!==t)return;drag=null;b.classList.remove('held');const k=near(t);if(k>=0)snap(t,k);else{t.m='free';mark(-1);const v=Math.hypot(t.vx,t.vy),c=v>700?700/v:1;t.vx*=c;t.vy*=c;if(still){const l=lim(t);t.y=Math.min(t.y,l.b);put(t)}kick()}};b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);
  b.addEventListener('click',e=>{if(e.detail!==0||t.m!=='free')return;if(!t0)t0=performance.now();const j=[t.i,0,1,2].find(free);snap(t,j);const nx=T.find(x=>x!==t&&x.m==='free');setTimeout(()=>(nx?nx.b:ag).focus(),nx?30:900)})});
 ag.addEventListener('click',loosen);
 new IntersectionObserver(([e])=>{see=e.intersectionRatio>.05;if(see)kick();if(e.intersectionRatio>.7&&state==='rest'){state='soon';setTimeout(loosen,still?0:900)}},{threshold:[0,.06,.72]}).observe(y)}

/* keep what was typed if the page refreshes itself */
{const fs=$$('input,select,textarea'),hot=window.claude&&window.claude.hot;const put=d=>{if(d&&d.fields)fs.forEach(f=>{if(d.fields[f.id])f.value=d.fields[f.id]})};
 if(hot){try{hot.snapshot&&hot.snapshot(()=>({fields:Object.fromEntries(fs.map(f=>[f.id,f.value]))}));hot.ready?hot.ready(put):put(hot.data)}catch{}}}

show(true);
if(still||!/^(#home)?$/.test(location.hash)){root.classList.remove('loading');$('#intro').remove();started=still?1:performance.now();onStart.forEach(f=>f())}
else if(document.fonts&&document.fonts.load){let ok=false;const s=()=>{if(!ok){ok=true;playIntro()}};Promise.all([document.fonts.load('500 40px "First Principle Display"'),document.fonts.load('400 17px Ronzino')]).then(s,s);setTimeout(s,900)}else playIntro();
}
