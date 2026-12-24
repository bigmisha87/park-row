const root=document.documentElement,$=(s,e=document)=>e.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)];
const calm=matchMedia('(prefers-reduced-motion:reduce)'),clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const current=(list,i,name)=>list.forEach((el,k)=>k===i?el.setAttribute('aria-current',name):el.removeAttribute('aria-current'));

// A one-line remark at the bottom of the screen
const toast=$('.toast');let toastT=0;
const say=t=>{toast.textContent=t;toast.classList.add('is-on');clearTimeout(toastT);toastT=setTimeout(()=>toast.classList.remove('is-on'),3200)};
// Numbers that run to their value
const run=(el,to,from=0,ms=to>100?2200:1600)=>{
  if(calm.matches){el.textContent=to;return}
  const id=el._run=(el._run||0)+1,t0=performance.now();
  const step=now=>{if(el._run!==id)return;const t=clamp((now-t0)/ms,0,1);el.textContent=Math.round(from+(to-from)*(1-Math.pow(1-t,3)));if(t<1)requestAnimationFrame(step)};
  step(t0);requestAnimationFrame(step);
};
const once=(els,fn,o)=>{const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){io.unobserve(e.target);fn(e.target)}}),o);els.forEach(e=>io.observe(e))};
once($$('.figures [data-count],.far [data-count]'),el=>run(el,+el.textContent,+(el.dataset.from||0)),{rootMargin:'0px 0px -8% 0px'});

// Lights switch: dark is the default, the choice is remembered
const sw=$('.lights'),lab=$('span',sw);
const show=()=>{const t=root.dataset.theme==='light'?'לכבות אור':'להדליק אור';lab.textContent=t;sw.setAttribute('aria-label',t)};
show();
sw.addEventListener('click',()=>{
  const on=root.dataset.theme!=='light';
  if(on)root.dataset.theme='light';else delete root.dataset.theme;
  try{localStorage.setItem('parkrow-theme',on?'light':'dark')}catch(e){}
  show();
  say(on?'הדלקנו. עכשיו כל השכנים רואים אתכם.':'כיבינו. ככה העיר נראית טוב יותר.');
});

// Side menu
const menu=$('.menu');
$('.menu-open').addEventListener('click',()=>menu.showModal());
menu.addEventListener('click',e=>{if(e.target===menu||e.target.closest('a,.menu-close'))menu.close()});

// Flats
const tabs=$$('[role=tab]'),flats=$$('.flat');
const pick=i=>{tabs.forEach((t,k)=>{t.setAttribute('aria-selected',k===i);t.tabIndex=k===i?0:-1});flats.forEach((f,k)=>f.classList.toggle('is-on',k===i))};
pick(0);
// Each plan arrives as a drawing, then the wipe opens and the flat lights up
const unveil=async flat=>{
  $$('[data-count]',flat).forEach(n=>{n.dataset.to??=n.textContent;run(n,+n.dataset.to)});
  const plan=$('.plan:not(.torch)',flat);if(!plan)return;
  const inp=$('input',plan),set=v=>{inp.value=v;plan.style.setProperty('--cut',v+'%')};
  if(calm.matches){set(50);return}
  const id=plan._go=(plan._go||0)+1;set(100);
  await Promise.all($$('img',plan).map(i=>{i.loading='eager';return i.decode().catch(()=>{})}));
  const t0=performance.now()+500;
  const step=now=>{if(plan._go!==id)return;const t=clamp((now-t0)/1700,0,1),e=t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;set(100-62*e);if(t<1)requestAnimationFrame(step)};
  requestAnimationFrame(step);
};
$$('.plan input').forEach(inp=>{inp.dir='ltr';const plan=inp.closest('.plan');inp.addEventListener('input',()=>{plan._go=(plan._go||0)+1;plan.style.setProperty('--cut',inp.value+'%')})});
let homesSeen=false;
once([$('.homes .tabs')],()=>{homesSeen=true;unveil(flats.find(f=>f.classList.contains('is-on')))},{rootMargin:'0px 0px -35% 0px'});
// The torch follows the finger or the mouse; left alone it follows the wet footprints
{
  const t=$('.torch'),marks=$$('.marks span',t),way=[[64,22],[65,36],[70,47],[82,52],[89,54],[74,56],[58,55],[52,58],[60,40]];
  let seen=false,busy=0,at=[64,22],on=false;
  const put=([x,y])=>{at=[x,y];t.style.setProperty('--lx',x+'%');t.style.setProperty('--ly',y+'%');marks.forEach(m=>m.classList.toggle('is-on',Math.hypot(parseFloat(m.dataset.x)-x,(parseFloat(m.style.top)-y)*.67)<15))};
  marks.forEach(m=>{m.dataset.x=parseFloat(m.style.left);m.style.left=`clamp(80px,${m.dataset.x}%,100% - 80px)`});
  put(at);
  const move=e=>{const b=t.getBoundingClientRect();busy=performance.now();put([(e.clientX-b.left)/b.width*100,(e.clientY-b.top)/b.height*100])};
  t.addEventListener('pointermove',move);t.addEventListener('pointerdown',move);
  const wander=now=>{if(!seen){on=false;return}if(now-busy>2200){const s=now/1500%way.length,i=Math.floor(s),f=s-i,a=way[i],b=way[(i+1)%way.length],g=[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];put([at[0]+(g[0]-at[0])*.06,at[1]+(g[1]-at[1])*.06])}requestAnimationFrame(wander)};
  if(calm.matches)put([64,52]);else new IntersectionObserver(es=>{seen=es[0].isIntersecting;if(seen&&!on){on=true;requestAnimationFrame(wander)}}).observe(t);
}
// The map: choosing a place walks there from the tower
{
  const city=$('.city'),world=$('.world'),num=$('.far-num'),name=$('.far-name'),line=$('.far-line'),pins=$$('.pin-mark'),list=$$('.near button'),routes=$$('.route');
  const go=(k,quiet)=>{
    const pinEl=pins.find(b=>b.dataset.place===k),px=parseFloat(pinEl.style.left),py=parseFloat(pinEl.style.top),was=+num.textContent;
    pins.forEach(b=>b.classList.toggle('is-on',b===pinEl));
    list.forEach(b=>b.setAttribute('aria-pressed',b.dataset.place===k));
    routes.forEach(r=>r.classList.toggle('is-on',r.dataset.place===k));
    world.style.setProperty('--mid',(px+39)/200);
    if(quiet)return;
    world.style.setProperty('--ox',px+'%');world.style.setProperty('--oy',py+'%');world.style.setProperty('--zoom',1.1);
    run(num,+pinEl.dataset.min,was,700);name.textContent=({wayne:'למגדל וויין',opera:'לאופרה',station:'לרכבת העילית',bridge:'לגשר הישן'})[k];line.textContent=pinEl.dataset.line;
  };
  [...pins,...list].forEach(b=>b.addEventListener('click',()=>go(b.dataset.place)));
  once([city],()=>go('wayne',true),{rootMargin:'0px 0px -40% 0px'});
  if(calm.matches)$('svg',world).pauseAnimations();
}
// Forms. This is a concept site: nothing is sent or kept
const wrong={
  name:v=>v?'':'בלי שם נצטרך לרשום "הדייר המסתורי". התפקיד תפוס.',
  phone:v=>{const d=v.replace(/[\s().-]/g,'').replace(/^\+?972/,'0');return !v?'משה צריך מספר. אות בשמיים זה לא מספר.':/^0\d{8,9}$/.test(d)?'':'המספר לא שלם. מתחילים ב־0, תשע או עשר ספרות.'},
  email:v=>!v?'בלי כתובת לא נדע לאן לכתוב.':/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)?'':'משהו חסר בכתובת. בדקו את ה־@ ואת מה שאחריו.'
};
$$('.ask').forEach(form=>{
  const check=i=>{const m=wrong[i.name](i.value.trim());$('#'+i.id+'-e').textContent=m;i.setAttribute('aria-invalid',!!m);return !m};
  const inputs=$$('input[required]',form);
  inputs.forEach(i=>i.addEventListener('input',()=>{if(i.getAttribute('aria-invalid')==='true')check(i)}));
  form.addEventListener('submit',e=>{
    e.preventDefault();
    const bad=inputs.filter(i=>!check(i));if(bad.length){bad[0].focus();return}
    const d=new FormData(form),h=document.createElement('h3'),a=document.createElement('p'),b=document.createElement('p');
    h.tabIndex=-1;b.className='note';
    if(form.id==='ask-moshe'){h.textContent=`${d.get('name').trim()}, רשמתי.`;a.textContent=`משה יתקשר ${d.get('when')}. אם הטלפון מצלצל ואף אחד לא מדבר, זה הבניין. תנתקו.`}
    else{h.textContent=`${d.get('name').trim()}, האור דולק.`;a.textContent=d.get('flat').includes('נמכרה')?'רשמנו אתכם לקומה העליונה. אתם מספר שתיים בתור. מספר אחת לא מתכוון לעזוב.':'נעדכן כשמתפנה חלון. בינתיים, אל תחכו ערים.'}
    b.textContent='ועכשיו ברצינות: זה פרויקט קונספט. שום פרט לא נשלח ולא נשמר, ואף אחד לא באמת יתקשר.';
    form.classList.add('sent');form.replaceChildren(h,a,b);h.focus({preventScroll:true});
  });
});
$$('[data-flat]').forEach(a=>a.addEventListener('click',()=>{const s=$('#b-flat');if(s)s.selectedIndex=+a.dataset.flat}));
// The tab keeps talking when you leave it
const title0=document.title;
document.addEventListener('visibilitychange',()=>{document.title=document.hidden?'השארנו לכם אור':title0});

tabs.forEach((t,i)=>{
  t.addEventListener('click',()=>{pick(i);if(homesSeen)unveil(flats[i])});
  t.addEventListener('keydown',e=>{const d={ArrowLeft:1,ArrowRight:-1}[e.key];if(d){const n=(i+d+tabs.length)%tabs.length;pick(n);unveil(flats[n]);tabs[n].focus()}});
});

// A gentle scroll of our own; any touch of the wheel, finger or keyboard takes over at once
let ride=0;
const stopRide=()=>{cancelAnimationFrame(ride);ride=0};
function goTo(y,ms=900){
  stopRide();
  if(calm.matches){scrollTo(0,y);return}
  const from=scrollY,t0=performance.now();
  const step=now=>{const t=clamp((now-t0)/ms,0,1),e=t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;scrollTo(0,from+(y-from)*e);ride=t<1?requestAnimationFrame(step):0};
  ride=requestAnimationFrame(step);
}

// 1. The opening. Position p runs from 0 to 7: whole numbers are scenes, between them the next picture fades in over the last
// With the class "film" the opening plays a film instead; visitors who asked for less motion keep the pictures
if(calm.matches)$('.cine').classList.remove('film');
const film=$('.cine.film .reel');
if(film)$$('.cine [data-still]').forEach(e=>e.remove());         // the film passes the entrance without stopping
const cine=$('.cine'),scenes=$$('.scene'),pics=scenes.map(s=>$('img',s)),rail=$$('.rail button'),cue=$('.cue'),bar=$('.bar'),last=scenes.length-1;
const cineSpan=()=>cine.offsetHeight-innerHeight;
const loadNum=$('.load-num'),loadState=$('.load-state'),loadBar=$('.load-bar');
const states=['מדליקים פנסים','מסתכלים לצדדים','מנגבים רגליים','אומרים ערב טוב לשוער','מחזירים ספר באיחור','בודקים את המים','מחפשים את המפתח','צ׳ק־אין הושלם. לילה טוב.'];
if(film)states.splice(2,1);
let p=0,shown=-1;
function drawCine(){
  const on=Math.round(p);
  scenes.forEach((s,i)=>{
    const near=i>=p-1&&i<=p+1;
    s.classList.toggle('is-near',near);
    if(!near)return;
    const a=clamp((p-i+.78)/.56,0,1);                       // arrives during the middle of the move, so every stop is a clean picture
    s.style.opacity=i?a*a*(3-2*a):1;
    pics[i].style.transform=calm.matches?'':`scale(${(1.06+(p-i)*.06).toFixed(4)})`; // a slow push forward through each place
  });
  if(on!==shown){shown=on;scenes.forEach((s,i)=>{s.classList.toggle('is-on',i===on);s.toggleAttribute('inert',i!==on)});current(rail,on,'step');rail.forEach((b,i)=>b.classList.toggle('done',i<on));loadState.textContent=states[on]}
  loadNum.textContent=String(Math.round(p/last*100)).padStart(2,'0');loadBar.style.setProperty('--load',(p/last).toFixed(4));
  cue.classList.toggle('gone',p>.15);
}
// The film's stops: [caption on, caption off, the camera is still from, to]
const STOPS=[[0,2.6,0,.8],[3.7,6.3,4.4,5.7],[10.1,12.5,10.7,12],[13.9,16.3,14.5,15.8],[17.9,20.3,18.5,19.8],[23.3,25.6,23.8,25.1],[28.3,29.6,28.9,30]];
// The frame each stop rests on, and the clip that goes on moving there
const RESTS=[['tower',0],['street',134],['lobby',287],['library',378],['pool',474],['home',601],['roof',717]].map(([name,n])=>({name,at:(n+.5)/24}));
// Where the eye should be, second by second (0 left, 1 right). An upright screen shows only part of the width, so it follows Moshe, also while he walks
const EYE=[[0,.5],[3,.5],[3.5,.43],[4,.35],[5.8,.355],[6.6,.5],[8.5,.5],[9,.4],[9.5,.38],[10,.25],[10.5,.29],[11,.315],[11.5,.33],[12.2,.335],[12.6,.36],[13,.5],[13.5,.42],[14,.375],[16.1,.373],[16.5,.4],[17,.445],[17.5,.45],[18,.365],[20.4,.367],[21,.52],[22.4,.5],[23,.44],[23.5,.52],[25,.535],[26,.565],[26.6,.5],[27.5,.6],[28,.6],[28.5,.52],[30,.52]];
let filmP=0,tip=0,filmStep=()=>false;
if(film){
  const hold=$('.hold'),LEN=30,upright=matchMedia('(max-width:760px),(max-width:1100px) and (orientation:portrait)'),phone=()=>upright.matches; // the screens where the stylesheet shows the lines at the bottom
  // How much scrolling each part of the film takes: a stop gets more room than its seconds, so there is time to read
  const marks=[[0,0]];STOPS.forEach((s,i)=>{const from=marks.at(-1);if(s[2]>from[1])marks.push([from[0]+(s[2]-from[1])*21,s[2]]);marks.push([marks.at(-1)[0]+46,s[3]])});
  const all=marks.at(-1)[0],line=(v,a,b)=>{let k=1;while(k<marks.length-1&&v>marks[k][a])k++;const m=marks[k-1],n=marks[k];return m[b]+(n[b]-m[b])*clamp((v-m[a])/(n[a]-m[a]),0,1)};
  const timeAt=y=>line(clamp(y/cineSpan(),0,1)*all,0,1),yAt=t=>line(t,1,0)/all*cineSpan();
  let t=0,on=-2,at=-1,auto=false,put=0;
  // Left alone, the film is never a still picture: it runs on to the next stop, the page along with it, and there its clip goes round until someone scrolls
  let resting=-1,restY=0,upTo=0,sleep=0,yWas=-1,quiet=false,finger=false;
  const clips=navigator.connection?.saveData?[]:RESTS.map(r=>{
    const v=document.createElement('video');v.className='rest';v.muted=v.loop=v.playsInline=true;v.preload='none';v.tabIndex=-1;v.setAttribute('aria-hidden','true');
    v.addEventListener('playing',()=>{if(clips[resting]===v){v.classList.add('on');restFrom=restFrom||performance.now()-rounds[resting]*(v.duration||5)*1000;wake()}else v.pause()});
    film.after(v);return v;
  });
  const fetchClip=i=>{const v=clips[i];if(v&&!v.src){v.preload='auto';v.src=`video/stops/${RESTS[i].name}${innerWidth<=760?'-small':''}.mp4`}};
  // On a phone the tour goes on by itself: one round of the stop's clip, then on to the next stop. The counter and the lines count that round too, so they move whenever the picture does
  const ROUND=2.5,rounds=RESTS.map(()=>0);
  let restFrom=0,shownAt=0;
  const touring=()=>phone()&&!quiet&&resting>=0&&resting<RESTS.length-1;
  const length=t=>(t+ROUND*RESTS.reduce((n,r,i)=>n+(t<r.at-.3?0:Math.max(rounds[i],clamp((t-r.at)/.3,0,1))),0))/(LEN+ROUND*RESTS.length);
  const opens=STOPS.map((s,i)=>i?(s[0]+ROUND*i)/(LEN+ROUND*RESTS.length):0).concat(1);
  const count=()=>{
    if(!phone()){tip=filmP/last;return t/LEN}
    RESTS.forEach((r,i)=>{if(Math.abs(t-r.at)>.35)rounds[i]=0});
    const goal=t>LEN-.12&&rounds.at(-1)>.99?1:length(t);
    shownAt+=(goal-shownAt)*.14;if(Math.abs(goal-shownAt)<.0006)shownAt=goal;
    const k=Math.min(rail.length-1,opens.findLastIndex(o=>shownAt>=o)),f=(shownAt-opens[k])/(opens[k+1]-opens[k]);
    rail.forEach((b,i)=>b.style.setProperty('--f',i<k?1:i>k?0:f.toFixed(4)));tip=(k+f)/rail.length;
    counting=shownAt!==goal;return shownAt;
  };
  let counting=false;
  const settle=i=>{resting=i;restY=scrollY;restFrom=0;fetchClip(i);label();wake()};
  const leave=()=>{const v=clips[resting];resting=-1;label();if(v){v.classList.remove('on');setTimeout(()=>{if(clips[resting]!==v)v.pause()},250)}};
  const drowse=()=>{
    sleep=0;
    if(auto||ride||finger||quiet||menu.open||resting>=0||document.hidden||scrollY>cineSpan()+4)return;
    const near=RESTS.findIndex(r=>Math.abs(r.at-t)<.35);
    if(near>=0){settle(near);return}
    if(film.readyState<2)return;
    upTo=RESTS.findIndex(r=>r.at>t);
    if(upTo>0)roll();
  };
  const draw=()=>{
    filmP=t/LEN*last;
    const cap=STOPS.findIndex(s=>t>=s[0]&&t<(s[1]<29?s[1]:99)),here=STOPS.findLastIndex(s=>t>=s[0]);
    if(cap!==on){on=cap;scenes.forEach((s,i)=>{s.classList.toggle('is-on',i===on);s.toggleAttribute('inert',i!==on)})}
    if(here!==at){at=here;current(rail,at,'step');rail.forEach((b,i)=>b.classList.toggle('done',i<at));loadState.textContent=states[at];if(clips.length&&film.readyState>1){fetchClip(at);fetchClip(at+1)}}
    const done=count();loadNum.textContent=String(Math.round(done*100)).padStart(2,'0');loadBar.style.setProperty('--load',(t/LEN).toFixed(4));
    cue.classList.toggle('gone',t>1);
    const w=film.offsetWidth/film.offsetHeight/(16/9);                        // on an upright screen the picture is cropped, so it follows the subject
    if(w<1){const k=EYE.findLastIndex(a=>t>=a[0]),a=EYE[k],b=EYE[k+1]||a,u=b===a?0:clamp((t-a[0])/(b[0]-a[0]),0,1),c=a[1]+(b[1]-a[1])*u*u*(3-2*u);const f=clamp((c-w/2)/(1-w),0,1);cine.style.setProperty('--fx',(f*100).toFixed(2)+'%');cine.style.setProperty('--fn',f.toFixed(4))}
  };
  const label=()=>{const go=auto||touring();if(hold.classList.contains('is-on')===go)return;hold.classList.toggle('is-on',go);$('span',hold).textContent=go?'עצירה':'ניגון אוטומטי'};
  const stop=()=>{if(!auto)return;auto=false;upTo=0;film.pause();label();wake()};
  const roll=()=>{film.currentTime=t;put=yAt(t);scrollTo(0,put);auto=true;label();film.play().then(wake).catch(e=>{if(e.name!=='AbortError')quiet=true;stop()})};
  const play=()=>{
    stopRide();if(t>LEN-.2||scrollY>cineSpan()+4){t=0;scrollTo(0,0)}
    leave();quiet=false;upTo=phone()?Math.max(0,RESTS.findIndex(r=>r.at>t+.05)):0;scrollTo(0,yAt(t));roll();
  };
  // Called on every frame of the page's loop. Playing: the film leads and the page follows. Otherwise the page leads
  filmStep=(y,k)=>{
    if(Math.abs(y-yWas)>1){yWas=y;clearTimeout(sleep);sleep=0}
    if(resting>=0&&Math.abs(y-restY)>2)leave();
    if(auto){
      if(Math.abs(y-put)>30){stop();return true}                  // the scrollbar was dragged
      t=film.currentTime;put=yAt(t);scrollTo(0,put);draw();
      if(upTo&&t>=RESTS[upTo].at-.03){const i=upTo;stop();settle(i)}
      else if(film.ended)stop();
      return true;
    }
    const goal=resting>=0?RESTS[resting].at:timeAt(y);t+=(goal-t)*k;if(Math.abs(goal-t)<.004)t=goal;
    if(y<cine.offsetHeight||k===1)draw();else counting=false;
    if(film.readyState&&!film.seeking&&Math.abs(film.currentTime-t)>.015)film.currentTime=Math.min(t,LEN-.03);
    const busy=t!==goal||film.seeking;
    if(!busy&&resting>=0){const v=clips[resting];if(v&&v.src&&v.paused&&v.readyState>2){v.currentTime=0;v.play().catch(()=>{})}else if(v&&v.readyState<3)v.addEventListener('canplay',wake,{once:true})}
    if(!busy&&resting<0&&!sleep&&clips.length)sleep=setTimeout(drowse,450);
    if(!busy&&phone()&&resting>=0&&restFrom){
      const i=resting,v=clips[i];rounds[i]=Math.max(rounds[i],clamp((performance.now()-restFrom)/1000/(v.duration||5),0,1));
      if(rounds[i]<1)return true;
      if(touring()&&!finger&&!ride&&!menu.open&&performance.now()-restFrom>v.duration*1000){leave();upTo=i+1;roll();return true}
      if(touring())return true;
    }
    return busy||counting;
  };
  hold.addEventListener('click',()=>{if(auto||touring()){quiet=true;stop();leave();wake()}else play()});
  addEventListener('scroll',()=>{if(!auto&&Math.abs(scrollY-yWas)>2)quiet=false},{passive:true});
  addEventListener('touchstart',()=>{finger=true},{passive:true});
  ['touchend','touchcancel'].forEach(n=>addEventListener(n,()=>{finger=false;wake()},{passive:true}));
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)wake()});
  ['wheel','touchstart'].forEach(n=>addEventListener(n,e=>{if(!e.target.closest?.('.hold'))stop()},{passive:true}));
  addEventListener('keydown',e=>{if(/^(Arrow|Page|Home|End)/.test(e.key))stop()});
  film.addEventListener('seeked',()=>wake());film.addEventListener('loadeddata',()=>wake());
  addEventListener('touchstart',()=>film.play().then(()=>{if(!auto)film.pause()}).catch(()=>{}),{once:true,passive:true}); // iPhones show a moved frame only after the film has once been started
  rail.forEach((b,i)=>b.addEventListener('click',()=>{stop();goTo(yAt(STOPS[i][2]+.12),Math.min(2600,900+300*Math.abs(i-at)))}));
}
else rail.forEach((b,i)=>b.addEventListener('click',()=>goTo(i/last*cineSpan(),Math.min(2200,700+250*Math.abs(i-p)))));

// 6. The night. The page scrolls down, the pictures move sideways
const night=$('.night'),pin=$('.pin'),track=$('.track'),win=$('.window'),cards=[...track.children],hours=$$('.hours button'),strip=$('.hours');
let dist=0,x=0,hour=-1,moves=false;
function measure(){
  night.style.height='';
  moves=!calm.matches&&innerHeight>=600;                     // very low screens keep an ordinary sideways strip
  night.classList.toggle('moves',moves);
  if(!moves)track.style.transform='';
  dist=Math.max(0,track.offsetWidth-innerWidth);
  if(moves)night.style.height=innerHeight+dist+'px';
}
const stopOf=i=>Math.min(dist,cards[0].getBoundingClientRect().right-cards[i].getBoundingClientRect().right);
function markHour(i){
  if(i===hour)return;hour=i;current(hours,i,'true');night.style.backgroundColor=cards[i].dataset.sky;
  const h=hours[i].getBoundingClientRect(),s=strip.getBoundingClientRect();
  if(h.right>s.right)strip.scrollLeft+=h.right-s.right;else if(h.left<s.left)strip.scrollLeft-=s.left-h.left;
}
const hourAt=f=>Math.round(f*(cards.length-1));
hours.forEach((h,i)=>h.addEventListener('click',()=>{
  const f=i/(cards.length-1);
  if(moves)goTo(night.offsetTop+f*dist,1000);else win.scrollTo({left:-f*dist,behavior:calm.matches?'auto':'smooth'});
}));
win.addEventListener('scroll',()=>{if(!moves&&dist)markHour(hourAt(Math.abs(win.scrollLeft)/dist))},{passive:true});

// The bat. During the opening it carries the loading bar; after it, it flies down the page margins and leaves a dotted line
const bat=$('.bat'),trail=$('.trail'),trailPath=$('path',trail),posts=$$('.moshe,.intro,.open,.night,.seventh,.city,.design,.homes,.people,.crown');
let knots=[],batY=0,batM=0,batX=0,batV=0,restT=0,docH=0;
const smooth=t=>t*t*(3-2*t);
function lineX(y){                                             // where the line is at any height of the page
  const W=root.clientWidth,edge=parseFloat(getComputedStyle(posts[1]).paddingLeft),m=Math.max(13,edge*.46),h=Math.min(170,innerHeight*.2);
  let s=0;for(const k of knots)s=k.side>0?s+(1-s)*smooth(clamp((y-k.y+h)/(2*h),0,1)):s*(1-smooth(clamp((y-k.y+h)/(2*h),0,1)));
  return m+(W-2*m)*s+Math.sin(y/120)*Math.min(11,m*.28);
}
function lay(){
  docH=document.body.offsetHeight;
  knots=posts.map((s,i)=>({y:s.getBoundingClientRect().top+scrollY,side:i%2?-1:1}));
  trail.style.height=docH+'px';
  const n0=night.offsetTop,n1=n0+night.offsetHeight;let d='',pen='M';
  for(let y=cine.offsetHeight;y<docH-40;y+=20){if(moves&&y>n0&&y<n1){pen='M';continue}d+=pen+lineX(y).toFixed(1)+' '+y;pen='L'}
  trailPath.setAttribute('d',d);
}
function flyBat(y,k){
  const W=root.clientWidth,w=bat.offsetWidth,phone=W<=760,goal=Math.min(y+innerHeight*.56,docH-60),over=y<cine.offsetHeight-innerHeight*.45;
  batY+=(goal-batY)*(first||calm.matches?1:.11);if(Math.abs(goal-batY)<.5)batY=goal;
  batM+=((over?0:1)-batM)*(first||calm.matches?1:.09);if(Math.abs((over?0:1)-batM)<.004)batM=over?0:1;
  const a=phone&&film?tip:p/last,from=phone?W-24:W-Math.max(300,W*.24),cx=from+(24-from)*a+(phone?0:24*(1-a)),cy=innerHeight-(phone?40:34)-(film&&!phone?84*Math.exp(-(((cx-W/2)/130)**2)):0)-Math.abs(Math.sin(p*Math.PI))*(phone?10:46);
  const nx=cx+(lineX(batY)-cx)*batM,ny=cy+(batY-y-cy)*batM;
  const vx=first?0:nx-batX;batV+=(vx-batV)*.2;batX=nx;
  bat.style.transform=`translate3d(${(nx-w/2).toFixed(1)}px,${(ny-w*.34).toFixed(1)}px,0) rotate(${clamp(batV*2.4,-32,32).toFixed(1)}deg)`;
  trail.style.clipPath=`inset(0 0 ${Math.max(0,docH-batY).toFixed(0)}px 0)`;
  const still=batY===goal&&batM===(over?0:1)&&Math.abs(batV)<.1;
  if(!still){bat.classList.remove('rest');clearTimeout(restT);restT=setTimeout(()=>bat.classList.add('rest'),900)} // stops, turns over and hangs
  return still;
}

// One loop for everything that follows the scroll. It glides towards the scroll position and rests when it arrives
const band=$('.band'),bandRow=$('.band div');
let running=false,first=true;
function frame(){
  const y=scrollY,k=first||calm.matches?1:.16;
  const filmBusy=film&&filmStep(y,k),pTo=film?filmP:clamp(y/cineSpan(),0,1)*last,xTo=moves?clamp(y-night.offsetTop,0,dist):0;
  p+=(pTo-p)*k;x+=(xTo-x)*k;
  if(Math.abs(pTo-p)<.002)p=pTo;if(Math.abs(xTo-x)<.3)x=xTo;
  if(!film&&(y<cine.offsetHeight||first))drawCine();
  if(moves){track.style.transform=`translate3d(${x.toFixed(1)}px,0,0)`;markHour(hourAt(dist?x/dist:0))}
  const b=band.getBoundingClientRect();
  if(!calm.matches&&b.top<innerHeight&&b.bottom>0)bandRow.style.transform=`translate3d(${((innerHeight-b.top)*.5).toFixed(1)}px,0,0)`;
  bar.classList.toggle('over',y<cine.offsetHeight-72);
  const still=flyBat(y);
  first=false;
  if(p!==pTo||x!==xTo||!still||filmBusy)requestAnimationFrame(frame);else running=false;
}
const wake=()=>{if(!running){running=true;requestAnimationFrame(frame)}};
addEventListener('scroll',wake,{passive:true});
let wide=innerWidth,tall=innerHeight;
addEventListener('resize',()=>{if(innerWidth===wide&&Math.abs(innerHeight-tall)<120)return;wide=innerWidth;tall=innerHeight;measure();lay();first=true;wake()}); // a phone's address bar sliding away is not a resize
measure();markHour(0);lay();wake();
new ResizeObserver(()=>{if(document.body.offsetHeight!==docH){lay();wake()}}).observe($('main')||document.body); // pictures and tabs change the page's height
document.fonts.ready.then(()=>{measure();wake()});

// Every picture on the page comes alive while it is on screen; less motion or data saving keeps the stills
if(!calm.matches&&!navigator.connection?.saveData){
  const alive=new IntersectionObserver(es=>es.forEach(({target:v,isIntersecting:on})=>{
    if(!on){v.pause();return}
    if(!v.src)v.src=v.dataset.src;
    v.play().catch(()=>{});
  }),{rootMargin:'20% 15%'});
  $$('.loop').forEach(v=>{v.muted=true;v.addEventListener('playing',()=>v.classList.add('on'),{once:true});alive.observe(v)});
}

// Inside the opening one small push carries on to the next scene by itself, so the page never rests between two pictures
if(!calm.matches&&!film){
  let dir=0,idle=0,finger=false,ty=0;
  const settle=()=>{
    const s=cineSpan(),q=scrollY/s*last;
    if(finger||ride||!dir||q<=.02||q>=last-.02)return;
    const n=dir>0?Math.ceil(q-.04):Math.floor(q+.04);
    if(Math.abs(n-q)>.02)goTo(n/last*s,350+650*Math.abs(n-q));
  };
  const later=ms=>{clearTimeout(idle);idle=setTimeout(settle,ms)};
  addEventListener('wheel',e=>{if(!e.deltaY)return;stopRide();dir=Math.sign(e.deltaY);later(130)},{passive:true});
  addEventListener('touchstart',e=>{stopRide();finger=true;ty=e.touches[0].clientY},{passive:true});
  addEventListener('touchmove',e=>{const y=e.touches[0].clientY;if(Math.abs(y-ty)>4){dir=y<ty?1:-1;ty=y}},{passive:true});
  addEventListener('touchend',()=>{finger=false;later(160)},{passive:true});
  addEventListener('touchcancel',()=>{finger=false;later(160)},{passive:true});
  addEventListener('keydown',e=>{const d={ArrowDown:1,PageDown:1,' ':e.shiftKey?-1:1,ArrowUp:-1,PageUp:-1}[e.key];if(d&&!e.target.closest('button,a,dialog,input,select')){stopRide();dir=d;later(260)}});
  addEventListener('scroll',()=>{if(!ride&&dir)later(150)},{passive:true});
}
