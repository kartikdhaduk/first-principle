/* each showreel: where its first run starts, the frame shown when motion is off, and what is on screen (start, name, work, page, end) */
const REELS={"1":{"from":4.3,"rest":6.9,"cues":[[4.4,"SentiSum","Product design","sentisum"],[7.4,"1body","Brand identity","onebody"],[9.35,"Viseclub","Product design","viseclub"],[11.7,"Katalist","Website","katalist"],[14,"Priya","Website","priya"],[15.95,"Notch","Website","notch"],[18.25,"TrialMatrix","Website","trialmatrix"],[20.35,"Truts","Product and website","truts"],[21.6,"Visito","Website","visito"],[22.75,"Mary Johnson Makes","Online shop","mjm",24.05]]},"2":{"from":0,"rest":6.6,"cues":[[0,"SentiSum","Product design","sentisum"],[1.25,"1body","Brand identity","onebody"],[2.85,"Viseclub","Product design","viseclub"],[4.45,"Katalist","Website","katalist"],[6.05,"Priya","Website","priya"],[7.65,"Notch","Website","notch"],[9.25,"TrialMatrix","Website","trialmatrix"],[10.85,"Truts","Product and website","truts"],[12.45,"Mary Johnson Makes","Online shop","mjm"],[14.05,"Visito","Website","visito"],[15.65,"EHI","Website","ehi"],[17.25,"Proficiency Builders","Website","prof"],[18.85,"SentiSum","Product design","sentisum"]]},"3":{"from":1.2,"rest":6,"cues":[[1.35,"SentiSum","Product design","sentisum"],[2.65,"1body","Brand identity","onebody"],[3.95,"Viseclub","Product design","viseclub"],[5.25,"Katalist","Website","katalist"],[6.55,"Priya","Website","priya"],[7.85,"Notch","Website","notch"],[9.15,"TrialMatrix","Website","trialmatrix"],[10.45,"Truts","Product and website","truts"],[11.75,"Visito","Website","visito"],[13.05,"Mary Johnson Makes","Online shop","mjm",14.2]]},"4":{"from":0,"rest":4.75,"cues":[[0,"Our work","",""],[3,"Our work","",""],[6.5,"Our work","",""],[8.5,"Our work","",""],[11.5,"Our work","",""],[14,"Our work","",""],[16,"Our work","",""],[18,"Our work","",""],[21.5,"Our work","",""],[24,"Our work","",""]]}};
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
const css=n=>getComputedStyle(root).getPropertyValue(n).trim(),EO='cubic-bezier(.16,1,.3,1)',EIO='cubic-bezier(.7,0,.2,1)';
const smooth=t=>t*t*(3-2*t);
reveal();menu($('#burger'),$('#nav'));copyEmail($('#copy'),MAIL);copyEmail($('#copy2'),MAIL);

/* pages: each has its own address after the #. Going back returns you to where you were. */
const views=$$('.view'),onView=[],spots=new Map();let now='home',at=location.hash,clicked=false,lastY=0;
addEventListener('scroll',()=>{lastY=scrollY},{passive:true});
if('scrollRestoration'in history)history.scrollRestoration='manual';
function show(first){const h=decodeURIComponent(location.hash.slice(1))||'home',el=document.getElementById(h);let v=el&&el.closest('.view');if(!v)v=$('#home');
  const name=v.dataset.view,sw=name!==now,back=!clicked&&!first;clicked=false;
  const paint=()=>{views.forEach(x=>x.classList.toggle('on',x===v));now=name;document.title=v.dataset.title;$$('#nav a').forEach(a=>a.dataset.nav===name?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));onView.forEach(f=>f(name));
    if(back&&spots.has(location.hash))scrollTo(0,spots.get(location.hash));else if(el&&el!==v&&v.contains(el))el.scrollIntoView();else if(sw||!first)scrollTo(0,0)};
  if(sw&&!first&&!still&&document.startViewTransition)document.startViewTransition(paint);else paint();
  at=location.hash;if(!first&&sw)$('#main').focus({preventScroll:true})}
addEventListener('hashchange',()=>{if(!clicked)spots.set(at,lastY);show()});
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a||a.classList.contains('skip'))return;const h=a.getAttribute('href');if(a.dataset.need)$('#b-need').value=a.dataset.need;
  if(h===(location.hash||'#home')){e.preventDefault();const t=document.getElementById(h.slice(1));t.classList.contains('view')?scrollTo({top:0,behavior:still?'auto':'smooth'}):t.scrollIntoView({behavior:still?'auto':'smooth'})}
  else{spots.set(location.hash,scrollY);clicked=true}});
$('.skip').addEventListener('click',e=>{e.preventDefault();$('#main').focus()});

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
  $$('.w-l path',el).forEach((l,i,all)=>{const d=l.classList.contains('dot');A(l,d?[{opacity:0,transform:'translateY(-46px)'},{opacity:1,transform:'none'}]:[{opacity:0,transform:'translate(-34px,0)'},{opacity:1,transform:'none'}],{duration:d?620:700,delay:d?3010+(i-all.length+3)*80:2430+i*30})});
  const T=setTimeout(finish,3720);
  function finish(){if(over)return;over=true;clearTimeout(T);an.forEach(a=>{try{a.finish()}catch{}});$$('.gd,.ray',el).forEach(g=>g.remove());
    const q=$('.logo svg').getBoundingClientRect(),R=sv.getBoundingClientRect();
    root.classList.remove('loading');started=performance.now();onStart.forEach(f=>f());
    bg.animate([{opacity:1},{opacity:0}],{duration:620,easing:'ease-out',fill:'both'});cv.remove();
    $('.logo').style.opacity=0;
    sv.animate([{transform:'none'},{transform:`translate(${q.left+q.width/2-R.left-R.width/2}px,${q.top+q.height/2-R.top-R.height/2}px) scale(${q.width/R.width})`}],{duration:860,easing:'cubic-bezier(.75,0,.12,1)',fill:'both'}).finished.then(()=>{$('.logo').style.opacity='';el.remove()});el.style.pointerEvents='none'}
  el.addEventListener('click',finish);addEventListener('keydown',finish,{once:true});addEventListener('wheel',finish,{once:true,passive:true})}
const onStart=[];



/* first screen: the showreel. The label says which project is on screen and opens it; the star turns with each one. */
{const v=$('#vid'),lab=$('#now'),btn=$('#pause'),star=$('.reel>.star'),words=$$('#st span'),narrow=matchMedia('(max-width:820px)');
 const pick=new URLSearchParams(location.search).get('reel'),R=REELS[pick]?pick:'1',{cues,from,rest}=REELS[R];
 let cur=-2,turn=0,hold=still,seen=true,ticking=false;
 const src=()=>`reel/r${R}${narrow.matches?'-tall':''}`;
 if(still){v.autoplay=false;v.pause()}
 const load=()=>{const t=v.currentTime;v.poster=src()+'.webp';v.src=src()+'.mp4';if(t)v.currentTime=t;play()};
 const play=()=>{if(hold||!seen||now!=='home'||root.classList.contains('loading'))v.pause();else v.play().catch(e=>{if(e.name==='NotAllowedError'){hold=true;label()}})};
 const label=()=>{btn.textContent=hold?'Play':'Pause';btn.setAttribute('aria-label',hold?'Play the showreel':'Pause the showreel')};label();
 const cue=()=>{const t=v.currentTime;let i=-1;cues.forEach((c,j)=>{if(t>=c[0]&&t<(c[4]||1e9))i=j});if(i===cur)return;const first=cur===-2,was=cues[cur];cur=i;if(!first)star.style.setProperty('--turn',++turn);
   if(was&&cues[i]&&was[1]===cues[i][1])return;lab.classList.add('sw');setTimeout(()=>{if(cur!==i)return;const c=cues[i]||[0,'Our work','',''];$('b',lab).textContent=c[1];$('span',lab).textContent=c[2];lab.href=c[3]?'#case-'+c[3]:'#work';lab.classList.remove('sw')},160)};
 if(v.requestVideoFrameCallback){const f=()=>{cue();v.requestVideoFrameCallback(f)};v.requestVideoFrameCallback(f)}else v.addEventListener('timeupdate',cue);
 btn.addEventListener('click',()=>{hold=!hold;label();play()});
 new IntersectionObserver(e=>{seen=e[0].isIntersecting;play()},{threshold:.08}).observe(v);
 onView.push(play);narrow.addEventListener('change',load);R==='1'?play():load();
 /* the intro has just drawn the logo, so the first run of the reel begins with the work */
 onStart.push(()=>{v.currentTime=still?rest:from;play()});
 const paint=()=>{ticking=false;if(now!=='home'||still)return;const vh=innerHeight,r=$('#st p').getBoundingClientRect(),k=clamp((vh*.86-r.top)/(r.height+vh*.28))*words.length;words.forEach((w,i)=>w.classList.toggle('on',i<k))};
 const ask=()=>{if(!ticking){ticking=true;requestAnimationFrame(paint)}};
 if(still)words.forEach(w=>w.classList.add('on'));addEventListener('scroll',ask,{passive:true});addEventListener('resize',ask);onView.push(ask);ask()}

/* pricing rows that open */
$$('.pan').forEach(a=>{const it=$$('.pr',a);it.forEach(x=>$('.nm',x).addEventListener('click',()=>{const op=!x.classList.contains('open');it.forEach(y=>{const v=y===x&&op;y.classList.toggle('open',v);$('.nm',y).setAttribute('aria-expanded',v)})}))});

/* the floor: tiles turn as you pass. Press one and the turn spreads, with a note for each ring. */
{const f=$('#fl'),t=$$('i',f),q=t.map(e=>+e.style.getPropertyValue('--q'));let last=-1;
 const go=(i,c)=>{q[i]++;t[i].style.setProperty('--q',q[i]);t[i].classList.add(c);setTimeout(()=>t[i].classList.remove('on','on2'),260)};
 const cols=()=>getComputedStyle(f).gridTemplateColumns.split(' ').length;
 f.addEventListener('pointermove',e=>{const i=t.indexOf(document.elementFromPoint(e.clientX,e.clientY));if(i<0||i===last)return;last=i;go(i,'on')});f.addEventListener('pointerleave',()=>{last=-1});
 f.addEventListener('pointerup',e=>{const i=t.indexOf(document.elementFromPoint(e.clientX,e.clientY));if(i<0)return;const n=cols(),x=i%n,y=i/n|0,rings=new Set();
   t.forEach((_,j)=>{const d=Math.round(Math.hypot(j%n-x,(j/n|0)-y));if(d>5)return;if(!rings.has(d)){rings.add(d);Sound.tone([262,330,392,494,587,784][d],{type:'triangle',g:.05,d:.7,at:d*.07})}still?go(j,'on'):setTimeout(()=>go(j,d%2?'on2':'on'),d*70)})})}

/* forms: nothing is sent from the page, the visitor sends the email */
function check(form){let bad=null;$$('[required]',form).forEach(f=>{const v=f.value.trim(),ok=f.type==='email'?/^\S+@\S+\.\S+$/.test(v):v!=='';let e=f.parentNode.querySelector('.err');if(ok){f.removeAttribute('aria-invalid');e&&e.remove()}else{if(!e){e=document.createElement('p');e.className='err';e.id=f.id+'-e';f.after(e);f.setAttribute('aria-describedby',e.id)}e.textContent=f.type==='email'?'Enter an email like name@company.com':f.tagName==='TEXTAREA'?'One line is enough':'Add your name so we know who to reply to';f.setAttribute('aria-invalid','true');bad=bad||f}});bad&&bad.focus();return!bad}
$$('form').forEach(f=>f.addEventListener('input',e=>{if(e.target.getAttribute('aria-invalid'))check2(e.target)}));function check2(t){const ok=t.type==='email'?/^\S+@\S+\.\S+$/.test(t.value.trim()):t.value.trim()!=='';if(ok){t.removeAttribute('aria-invalid');t.parentNode.querySelector('.err')?.remove()}}
function ready(box,subject,body){box.hidden=false;box.innerHTML='<pre></pre><div class="btns"><a class="btn">Open my email app</a><button class="btn q" type="button">Copy the message</button></div><p class="hint"></p>';$('pre',box).textContent=body;$('a',box).href=`mailto:${MAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;$('.hint',box).textContent=`If your email app does not open, copy the message and send it to ${MAIL}`;copyEmail($('button',box),body)}


/* booking */
{const days=$('#days'),slots=$('#slots'),mon=$('#mon'),today=new Date();today.setHours(0,0,0,0);let m=new Date(today.getFullYear(),today.getMonth(),1),day=null,time=null;const last=new Date(today.getFullYear(),today.getMonth()+3,1);
 const open=d=>d>today&&d.getDay()%6!==0&&!(d.getMonth()===0&&d.getDate()===1)&&!(d.getMonth()===11&&d.getDate()===25);const left=d=>{for(let i=1;i<=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();i++){const x=new Date(d.getFullYear(),d.getMonth(),i);if(open(x))return true}return false};if(new Date(m.getFullYear(),m.getMonth()+1,0)-today<864e5*8||!left(m))m=new Date(m.getFullYear(),m.getMonth()+1,1);const first=new Date(m);
 const F=(d,o)=>new Intl.DateTimeFormat('en-GB',o).format(d);let tz='';try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone.split('/').pop().replace(/_/g,' ')}catch{}$('#tz').textContent=tz?`Times are shown in ${tz} time.`:'Times are shown in your own time.';
 const stp=n=>{$$('[data-stp]').forEach(s=>s.classList.toggle('on',+s.dataset.stp===n));const h=$(`[data-stp="${n}"] h2`);if(n>1)h.focus({preventScroll:true});if(now==='book')scrollTo({top:n>1&&innerWidth<760?$('.steps').offsetTop-66:0,behavior:still?'auto':'smooth'})};
 function cal(){mon.textContent=F(m,{month:'long',year:'numeric'});$('#mprev').disabled=m<=first;$('#mnext').disabled=m>=last;const n=new Date(m.getFullYear(),m.getMonth()+1,0).getDate(),off=(m.getDay()+6)%7,o=[];for(let i=0;i<off;i++)o.push(document.createElement('i'));
  for(let i=1;i<=n;i++){const d=new Date(m.getFullYear(),m.getMonth(),i),ok=open(d),e=document.createElement(ok?'button':'span');e.textContent=i;if(ok){e.type='button';e.setAttribute('aria-label',F(d,{weekday:'long',day:'numeric',month:'long'}));e.setAttribute('aria-pressed',day&&+day===+d);e.addEventListener('click',()=>{day=d;$$('button',days).forEach(b=>b.setAttribute('aria-pressed',b===e));times();if(innerWidth<1080)slots.scrollIntoView({behavior:still?'auto':'smooth',block:'nearest'})})}o.push(e)}
  while(o.length%7)o.push(document.createElement('i'));days.replaceChildren(...o)}
 function times(){const h=document.createElement('h3');h.textContent=F(day,{weekday:'long',day:'numeric',month:'long'});slots.replaceChildren(h,...['10:00','11:00','12:30','14:00','15:00','16:30','18:00'].map((t,i)=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.addEventListener('click',()=>{time=t;$('#when').textContent=`${F(day,{weekday:'long',day:'numeric',month:'long'})} at ${t}`;stp(2)});if(!still)b.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:380,delay:i*32,easing:EO,fill:'backwards'});return b}))}
 cal();$('#mprev').addEventListener('click',()=>{m=new Date(m.getFullYear(),m.getMonth()-1,1);cal()});$('#mnext').addEventListener('click',()=>{m=new Date(m.getFullYear(),m.getMonth()+1,1);cal()});$('#back').addEventListener('click',()=>stp(1));
 $('#bform').addEventListener('submit',e=>{e.preventDefault();const f=e.target;if(!check(f))return;const v=n=>f.elements[n].value.trim(),l=[['Name',v('name')],['Email',v('email')],['Company',v('company')],['Phone',v('phone')],['Stage',v('stage')],['Needs',v('need')]].filter(x=>x[1]).map(x=>x.join(': ')).join('\n');
  ready($('#bdone'),'Intro call request',`Hello,\n\nI would like a 30 minute intro call on ${$('#when').textContent}${tz?` (${tz} time)`:''}.\n\n${l}${v('msg')?`\n\n${v('msg')}`:''}`);stp(3)});
 onView.push(n=>{if(n==='book'&&$('[data-stp="3"]').classList.contains('on'))stp(1)})}



/* keep what was typed if the page refreshes itself */
{const fs=$$('input,select,textarea'),hot=window.claude&&window.claude.hot;const put=d=>{if(d&&d.fields)fs.forEach(f=>{if(d.fields[f.id])f.value=d.fields[f.id]})};
 if(hot){try{hot.snapshot&&hot.snapshot(()=>({fields:Object.fromEntries(fs.map(f=>[f.id,f.value]))}));hot.ready?hot.ready(put):put(hot.data)}catch{}}}



$('#replay').addEventListener('click',()=>{if(now!=='home'){clicked=true;location.hash='home'}scrollTo(0,0);if(!still)setTimeout(playIntro,now==='home'?0:500)});
show(true);
const skip=()=>{root.classList.remove('loading');$('#intro')?.remove();started=1;onStart.forEach(f=>f())};
if(still||!['','#home'].includes(location.hash))skip();
else if(document.fonts&&document.fonts.load){let ok=false;const s=()=>{if(!ok){ok=true;playIntro()}};document.fonts.load('500 40px "First Principle Display"').then(s,s);setTimeout(s,900)}else playIntro();
}
