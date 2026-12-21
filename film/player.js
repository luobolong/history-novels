'use strict';
const el=id=>document.getElementById(id);
const main=el('cinema'),score=el('score'),voice=el('narration'),tracks=[score,voice];
const menu=el('menu'),rail=el('rail'),seek=el('seek');
const fmt=t=>[Math.floor(t/60),Math.floor(t)%60].map(n=>String(n).padStart(2,'0')).join(':');
const chapterAt=t=>Math.max(0,chapters.findLastIndex(x=>x[0]<=t));
const air=el('air').getContext('2d');
const ambient=el('ambient').getContext('2d');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let ready=false,playing=false,muted=false,narrate=true,cc=true,fromMovie=false;
let active=-1,hideTimer,noticeTimer,lastTick=-1,lastSync=0,completed=false;
function icon(id,name,label){
  const b=el(id);
  b.querySelector('use').setAttribute('href','#'+name);
  b.title=label;b.setAttribute('aria-label',label);
}
function notice(text){
  clearTimeout(noticeTimer);
  const box=el('note');box.textContent=text;box.style.display='block';
  noticeTimer=setTimeout(()=>box.style.display='',2600);
}
function reveal(){
  clearTimeout(hideTimer);main.classList.remove('quiet');
  if(playing)hideTimer=setTimeout(()=>{if(playing)main.classList.add('quiet')},2600);
}
function paintPoster(ms){
  const ratio=innerWidth/Math.max(1,innerHeight);
  if(air.canvas.width!==W||air.canvas.height!==Math.round(W/ratio)){
    air.canvas.width=W;air.canvas.height=Math.round(W/ratio);
  }
  air.clearRect(0,0,W,air.canvas.height);
  air.save();air.scale(1,air.canvas.height/H);
  if(ratio<1)air.scale(1,.58);
  mote(air,reduced.matches?4:ms/1000,'gold',125);
  air.restore();
}
function setSound(){
  score.muted=muted;voice.muted=muted||!narrate;
  icon('sound',muted?'mute':'loud',muted?'开启声音':'静音');
  el('voice').setAttribute('aria-pressed',narrate);
  el('voice').title=narrate?'关闭旁白':'开启旁白';
}
function setPosition(t){
  t=clamp(t,0,duration);
  for(const track of tracks)track.currentTime=t;
  lastSync=performance.now();render(t);
}
function render(t){
  const i=chapterAt(t);
  if(i!==active){
    active=i;el('toc').querySelector('span').textContent=chapters[i][2];
    el('actLabel').querySelector('span').textContent='第'+chapters[i][1]+'幕 · '+chapters[i][2];
    el('skip').disabled=i===chapters.length-1;
    el('skip').style.opacity=el('skip').disabled ? .35 : 1;
  }
  el('now').textContent=fmt(t);
  seek.value=t;seek.setAttribute('aria-valuetext',fmt(t)+' / '+fmt(duration));
  rail.style.setProperty('--pct',100*t/duration+'%');
  const j=lines.findLastIndex(l=>l[0]<=t+.08);
  let str='';
  if(j>=0&&cc){
    const [a,text]=lines[j],end=Math.min((lines[j+1]?.[0]||240)-.16,a+Math.max(2.25,speechSeconds[j]+.15));
    if(t<=end)str=text;
  }
  if(el('caption').textContent!==str)el('caption').textContent=str;
  if(ready){
    display(t);
    if(innerWidth<=innerHeight)ambient.drawImage(stage,0,0,64,32);
  }
}
function animate(ms){
  requestAnimationFrame(animate);
  if(ms-lastTick<1000/40||document.hidden)return;
  lastTick=ms;
  if(main.classList.contains('cover')){
    paintPoster(ms);
    return;
  }
  if(!playing)return;
  const t=score.currentTime;
  if(t>=duration-.025){finish();return}
  if(ms-lastSync>600&&!score.seeking&&!voice.seeking){
    lastSync=ms;
    if(Math.abs(t-voice.currentTime)>.11)voice.currentTime=t;
  }
  render(t);
}
function pause(){
  playing=false;tracks.forEach(audio=>audio.pause());
  main.classList.add('stopped');icon('toggle','play','播放');reveal();
}
function resume(){
  if(playing)return;
  main.classList.remove('cover','stopped');
  playing=true;completed=false;setSound();icon('toggle','pause','暂停');
  if(score.ended||score.currentTime>=duration-.05)setPosition(0);
  const ps=score.play(),pv=voice.play();
  ps.catch(e=>{
    if(e.name!=='AbortError'&&playing){pause();notice('播放未启动，请点击播放按钮重试')}
  });
  pv.catch(e=>{if(e.name!=='AbortError'&&playing&&narrate)notice('当前设备无法播放独立旁白，请开启字幕')});
  reveal();
  if(!ready)notice('正在载入画面…');
  render(score.currentTime);
}
function startAt(t){
  if(menu.open)menu.close();
  setPosition(t);resume();
}
function back(done=false){
  pause();main.classList.add('cover');main.classList.remove('stopped');
  completed=done;
  const progress=score.currentTime>.2&&!done;
  icon('start',done?'replay':'play',done?'重新观影':progress?'继续观影':'开始观影');
  el('start').querySelector('span').textContent=el('start').title;
  el('note').style.display='';paintPoster(performance.now());
}
function finish(){if(!main.classList.contains('cover'))back(true)}
function playPause(){if(playing)pause();else resume()}
function openScenes(){
  fromMovie=playing;
  if(playing)pause();
  const current=main.classList.contains('cover')?-1:chapterAt(score.currentTime);
  [...el('scenes').children].forEach((b,i)=>b.classList.toggle('current',i===current));
  menu.showModal();
}
function closeScenes(){
  menu.close();if(fromMovie)resume();
}
function fullscreen(){
  if(document.fullscreenElement)document.exitFullscreen();
  else if(document.documentElement.requestFullscreen){
    document.documentElement.requestFullscreen().catch(()=>notice('浏览器未允许全屏，可横屏观看'));
  }else if(document.documentElement.webkitRequestFullscreen)document.documentElement.webkitRequestFullscreen();
  else notice('请旋转设备，横屏观看');
}
function thumb(){
  [...el('scenes').children].forEach((b,i)=>{
    const k=b.querySelector('canvas');
    drawPanel(k.getContext('2d'),chapters[i][4],k.width,k.height,1,i===2?.18:.5);
  });
}
chapters.forEach(([at,n,title],i)=>{
  const b=document.createElement('button');
  b.innerHTML='<canvas width="372" height="240" aria-hidden="true"></canvas><span>'+title+'<small>第'+n+'幕　'+fmt(at)+'</small></span>';
  b.onclick=()=>startAt(at);
  el('scenes').append(b);
  if(i){const tick=document.createElement('b');tick.style.left=100*at/duration+'%';el('ticks').append(tick)}
});
prepared.then(()=>{
  ready=true;thumb();
  if(!main.classList.contains('cover')){el('note').style.display='';render(score.currentTime)}
}).catch(()=>notice('未能载入画面，请检查本地素材文件'));
el('start').onclick=()=>startAt(completed?0:score.currentTime);
el('home').onclick=()=>back();
el('chapters').onclick=el('toc').onclick=openScenes;
el('closeMenu').onclick=closeScenes;
menu.oncancel=e=>{e.preventDefault();closeScenes()};
menu.onclick=e=>{
  if(e.target!==menu)return;
  const r=menu.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeScenes();
};
el('toggle').onclick=el('paused').onclick=playPause;
el('screen').onclick=()=>{
  if(matchMedia('(pointer:coarse)').matches&&main.classList.contains('quiet'))reveal();
  else playPause();
};
el('skip').onclick=()=>{if(active+1<chapters.length)setPosition(chapters[active+1][0]);reveal()};
el('sound').onclick=()=>{muted=!muted;setSound();reveal()};
el('voice').onclick=()=>{narrate=!narrate;if(narrate)muted=false;setSound();reveal()};
el('cc').onclick=()=>{
  cc=!cc;el('cc').setAttribute('aria-pressed',cc);el('cc').title=cc?'关闭字幕':'开启字幕';
  render(score.currentTime);reveal();
};
el('fullscreen').onclick=fullscreen;
document.onfullscreenchange=()=>{const on=document.fullscreenElement;icon('fullscreen',on?'shrink':'expand',on?'退出全屏':'全屏')};
score.onended=finish;
score.onwaiting=()=>{if(playing)voice.pause()};
score.onplaying=()=>{
  if(!playing)return;
  if(Math.abs(voice.currentTime-score.currentTime)>.08)voice.currentTime=score.currentTime;
  if(voice.paused)voice.play().catch(()=>{});
};
seek.oninput=()=>{setPosition(+seek.value);reveal()};
seek.onchange=()=>{if(+seek.value>=duration)finish()};
rail.onpointermove=e=>{
  const {left,width}=rail.getBoundingClientRect(),f=clamp((e.clientX-left)/width),t=f*duration;
  const hint=el('hint');
  hint.textContent=chapters[chapterAt(t)][2]+' · '+fmt(t);
  hint.style.left=clamp(f*width,70,width-70)+'px';hint.style.display='block';
};
rail.onpointerleave=rail.onpointerup=()=>el('hint').style.display='';
main.onpointermove=e=>{if(e.pointerType!=='touch'&&!menu.open&&playing)reveal()};
main.onfocusin=()=>{if(playing)reveal()};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)pause()});
document.addEventListener('keydown',e=>{
  if(menu.open||e.ctrlKey||e.altKey||e.metaKey)return;
  const k=e.key.toLowerCase(),cover=main.classList.contains('cover');
  if(k==='f')fullscreen();
  else if(k==='m')el('sound').click();
  else if(k===' '){
    if(e.repeat)return;
    if(cover)el('start').click();else playPause();
  }else if(cover)return;
  else if(k==='escape')back();
  else if(k==='arrowleft'||k==='arrowright'){
    setPosition(score.currentTime+(k==='arrowleft'?-5:5));reveal();
  }else if(k==='c')el('cc').click();
  else if(k==='tab'){reveal();return}
  else return;
  e.preventDefault();
});
setSound();
requestAnimationFrame(animate);
