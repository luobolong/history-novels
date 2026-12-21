'use strict';
// 镜头都用同一套 1600 × 800 的舞台坐标。镜头内的运动与片头尘埃各自计时。
const W=1600,H=800, tau=Math.PI*2, {sin,cos,PI}=Math;
const clamp=(x,min=0,max=1)=>Math.max(min,Math.min(max,x));
const ease=x=>clamp(x)**2*(3-2*clamp(x));
const mix=(a,b,v)=>a+(b-a)*v;
const frac=x=>x-Math.floor(x);
const rand=n=>frac(sin(n*78.233+1.34)*43758.54531);
const atlas={
  stone:['winter',0],shi:['winter',1],siege:['valley',0],fall:['valley',1],
  palm:['wish',0,521],shelter:['wish',1,521],altar:['pact',0,415],oath:['pact',1,415],
  child:['names',0,587],court:['names',1,587],street:['court',0],king:['court',1],
  market:['town',0],fire:['town',1],sword:['blade',0],edge:['blade',1],
  storm:['steppe',0],plain:['steppe',1],fight:['battle',0],ridge:['battle',1],
  grave:['home',0],wheat:['home',1]
};
const art={};
const prepared=Promise.all([...new Set(Object.values(atlas).map(p=>p[0]))].map(name=>{
  const img=art[name]=new Image();
  img.src='film/art/'+name+'.webp';
  return img.decode();
}));
const dust=Array.from({length:570},(_,j)=>[rand(j),rand(j+900),rand(j+1894),rand(j+2801)]);
function drawPanel(c,key,w,h,z=1,fx=.5,fy=.5){
  const [file,half,split]=atlas[key], image=art[file];
  if(!image.naturalWidth)return;
  const cut=split||image.height/2;
  const sw=image.width,sh=(half?image.height-cut:cut)-10;
  const factor=Math.max(w/sw,h/sh)*z,bw=w/factor,bh=h/factor;
  c.drawImage(image,(sw-bw)*fx,(half?cut:0)+5+(sh-bh)*fy,bw,bh,0,0,w,h);
}
function glow(c,x,y,r,color,strength=1,ratio=1){
  c.save();c.translate(x,y);c.scale(1,ratio);c.globalAlpha*=clamp(strength);
  const g=c.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');
  c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);c.restore();
}
function line(c,x,y,u,v,color,width){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
}
function leaf(c,x,y,r,ang,paint){
  c.save();c.translate(x,y);c.rotate(ang);c.fillStyle=paint;
  c.beginPath();c.moveTo(-r,0);c.quadraticCurveTo(0,-.6*r,r,0);
  c.quadraticCurveTo(0,.62*r,-r,0);c.fill();c.restore();
}
function mote(c,t,mode,n=140){
  const snow=mode==='snow',hot=mode==='ember',gold=mode==='gold',sand=mode==='sand';
  const speed=snow?98:hot?95:sand?43:18;
  const dx=sand?335:snow?148:hot?88:33;
  c.save();
  for(let i=0;i<n;i++){
    const [a,b,j,d]=dust[i],k=.48+j*j*1.5;
    let x=frac(a+(t*k*dx+26*sin(t*.65+8*b))/1800)*1800-100;
    let y=frac(b+((snow?1:-1)*t*k*speed+13*sin(10*a+t*k))/940)*940-70;
    let r=(.6+d*1.3)*k;
    c.globalAlpha=(.36+.27*sin(b*29+t*(2+d)))*(.56+j*.5);
    if(snow){
      line(c,x,y,x+2.9*r,y+2.1*r,'#eeffff',r*.73);
      if(j>.97)glow(c,x,y,r*3,'#effbff',.65);
    }else if(hot||gold){
      if(j>.91)glow(c,x,y,4*r,hot?'#ff7018':'#ffce67',.76);
      leaf(c,x,y,r*1.53,-.51+sin(t*1.75+a*190)*.54,hot?(d>.4?'#ffaf4d':'#ff5517'):'#ffda86');
    }else line(c,x,y,x+r*(sand?9:1),y-r,sand?'#eed599':'#fff4c6',r*.58);
  }
  c.restore();
}
function mist(c,t,h,alpha){
  c.save();c.globalCompositeOperation='screen';
  for(let i=0;i<12;i++){
    const [a,b,d]=dust[i];
    glow(c,frac(a+t*(.009+d*.02))*2500-450,h+b*155,255+d*440,'#dbdbcd',alpha*(.5+.4*sin(t*.6+i)),.07+.15*d);
  }
  c.restore();
}
function birds(c,t,x,y,n){
  c.save();
  for(let i=0;i<n;i++){
    const [a,b,d]=dust[i],p=t*(4.1+a)+i*15;
    let u=x+t*(46+10*d)-180*a,v=y+b*62-4*t+sin(p)*1.7,r=5+6*d;
    c.fillStyle='#1c2524';c.globalAlpha=.53+d*.34;
    c.beginPath();c.moveTo(u-r,v-r*sin(p));c.quadraticCurveTo(u-3,v-3,u,v);
    c.quadraticCurveTo(u+4,v-3,u+r,v-r*sin(p));c.quadraticCurveTo(u+4,v,u,v+2.6);
    c.quadraticCurveTo(u-5,v-1,u-r,v-r*sin(p));c.fill();
  }
  c.restore();
}
// 麦秆按阵风传播方向逐排弯曲。麦粒、芒和叶片共用穗轴角度。
function ear(c,x,y,k,angle,color){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(k,k);
  line(c,0,6,0,-57,color,2);
  for(let i=0;i<14;i++){
    let sign=i%2?1:-1,dy=-i*4;
    leaf(c,sign*4,dy,8,-PI/2+sign*.57,color);
    line(c,sign*7,dy-5,sign*(14-i*.35),dy-25,color,.86);
  }
  c.restore();
}
function field(c,t,height=1){
  c.save();c.translate(0,H);c.scale(1,height);
  for(let i=0;i<144;i++){
    const [a,b,d,j]=dust[i],x=1720*a-80;
    const r=.48+.9*b,h=(42+114*d)*r;
    const tilt=.58+.11*sin(t*2.3-x*.009)+.16*sin(3*t+2*j-x*.021);
    const dx=h*tilt;
    const col=i<66?'#895520':i<117?'#e8b451':'#54351d';
    c.globalAlpha=.44+.5*j;c.beginPath();c.moveTo(x,10);c.quadraticCurveTo(x+dx*.26,-h*.73,x+dx,-h);
    c.lineWidth=1.9*r;c.strokeStyle=col;c.stroke();
    leaf(c,x+dx*.14-7,-h*.42,32*r,-2.18+tilt*.4,col);
    ear(c,x+dx,-h,r,tilt+.54,col);
  }
  c.restore();
}
// 屏幕空间的丝绸边缘由相位延迟的波叠加。用于骑兵的披风和军旗。
function ribbon(c,x,y,w,h,t,color){
  function point(s,lower){
    return [x-w*s,y+lower*h*(1-.65*s)+s*(h*.42*sin(t*8-s*8)+h*.29*sin(t*4-s*11)-h*.55)];
  }
  c.fillStyle=color;c.beginPath();c.moveTo(x,y);
  for(let i=1;i<=14;i++)c.lineTo(...point(i/14,0));
  for(let i=14;i>=0;i--)c.lineTo(...point(i/14,1));
  c.fill();
}
const shapes=new Map();
function shape(c,d,color){
  if(!shapes.has(d))shapes.set(d,new Path2D(d));
  c.fillStyle=color;c.fill(shapes.get(d));
}
// 以四拍跑步为周期，肩胛、膝、腕和蹄各有独立角度。后腿蹬地后前腿才落下。
function horseLeg(c,x,y,phase,hind,color){
  const u=cos(phase),raise=.5+.5*sin(phase);
  c.save();c.translate(x,y);
  const a=hind?-.34+.58*u:.15+.79*u;
  c.rotate(a);
  shape(c,'M-13 -7Q-10 16 -5 30L4 31Q12 12 13 -6Z',color);
  c.translate(0,28);c.rotate(hind?.58+raise*.85:-.08-1.75*raise);
  shape(c,'M-5 -3L-3 25Q0 29 4 25L5 -3Z',color);
  c.translate(0,24);c.rotate(hind?-.6-.97*raise:.28-.45*raise);
  shape(c,'M-3 -3L-2 12L-7 18L4 18L4 13L3 -2Z',color);
  c.restore();
}
function rider(c,x,y,k,t,phase,color,flag,dir){
  const p=t*13.8+phase;
  c.save();c.translate(x,y);c.scale(dir*k,k);c.lineCap='round';
  c.fillStyle='#130e0c66';c.beginPath();c.ellipse(0,0,75,4,0,0,tau);c.fill();
  c.translate(0,-66+5*sin(p*2+.5));c.rotate(.062*sin(p));
  horseLeg(c,34,0,p+1.4,true,color);horseLeg(c,-36,0,p+4.8,false,color);
  ribbon(c,47,-12,-73,14,t+phase,color);
  shape(c,'M-56 -16 Q-49 -32 -20 -23 Q-5 -18 22 -25 Q53 -36 56 -4 Q57 14 35 17 Q28 13 20 12 Q-9 23 -36 16 Q-55 15 -56 -16',color);
  c.save();c.translate(-39,-12);c.rotate(.11*sin(p+.85));
  shape(c,'M12 -7 Q-13 -55 -45 -53 L-52 -64 L-52 -51 L-59 -57 L-57 -45 L-75 -16 Q-77 -6 -65 -5 L-52 -15 Q-35 -13 -37 -31 Q-28 -2 -7 19L8 14Z',color);
  ribbon(c,-31,-50,-58,11,t,color);
  line(c,-66,-12,-1,-26,'#261914',1.8);line(c,-67,-27,-57,-21,'#906338',1);
  leaf(c,-54,-37,2.2,.25,'#ffdfa4');c.restore();
  horseLeg(c,35,0,p+.26,true,color);horseLeg(c,-35,0,p+3.54,false,color);
  c.save();c.translate(0,-24+4*cos(p*2+.6));c.rotate(-.31+.06*cos(p));
  ribbon(c,2,-42,-96,27,t+phase,dir===1?'#983222':'#362120');
  shape(c,'M-14 -40 Q-15 -49 -6 -49 L9 -48 Q17 -46 16 -25 L12 -9 L22 12L-23 12L-10 -8Z M-12 -42L-20 -58Q-16 -73 -4 -72Q10 -70 10 -53L12 -43Z',color);
  line(c,-20,-57,8,-59,'#a06c39',1.5);line(c,-6,-67,-7,-76,color,4);
  ribbon(c,-6,-75,-47,6,t+phase,'#9a3420');
  line(c,1,0,-19,13,color,13);line(c,-19,13,-15,42,color,9);line(c,-16,42,-26,43,color,7);
  line(c,-7,-39,-31,-24,color,9);line(c,-31,-24,-45,-37,color,7);
  c.translate(-41,-36);c.rotate(flag?1.24:.17+.06*sin(p));
  line(c,-111,0,118,0,color,3);
  shape(c,'M-136 0L-108 -4L-112 0L-108 4Z','#292321');
  if(flag){c.rotate(-1.24);ribbon(c,-34,-102,-127,39,t+phase,dir===1?'#a33520':'#3a2622')}
  c.restore();c.restore();
}
function cavalry(c,t,dir){
  const front=dir===1;
  const speed=front?470:384;
  for(let layer=0;layer<3;layer++){
    const k=[.42,.86,1.63][layer];
    for(let i=0;i<13;i++){
      const [a,b,d]=dust[i+layer*24],dist=2150+layer*290;
      let x=frac((speed*k*t-i*dist/13+a*64)/dist)*dist-(dist-W)/2;
      if(!front)x=W-x;
      if(x<-250||x>1850)continue;
      const y=[589,675,801][layer]+45*b;
      c.save();c.globalAlpha=.7+layer*.15;
      rider(c,x,y,k*(.9+d*.19),t,a*tau,front?['#544b38','#302f28','#181e1f'][layer]:['#895136','#4b3025','#241a17'][layer],i%3===0,dir);
      c.restore();
      glow(c,x-125*k*dir,y-18,165*k,'#f1c27a',.26,.38);
    }
    mist(c,t*4,540+layer*96,.18);
  }
}
function arrows(c,t){
  c.save();
  for(let i=0;i<32;i++){
    const [a,b,d]=dust[i],p=t-.055*i;
    if(p<0||p>1.05)continue;
    const x=1800-2300*p,y=-120+670*a+790*p*p;
    c.save();c.translate(x,y);c.rotate(-Math.atan(.68*p));c.globalAlpha=.48+d*.52;
    const size=.4+b*1.6;c.scale(size,size);
    line(c,0,0,110,0,'#341b10',2);line(c,85,0,178,0,'#26161044',4);
    leaf(c,108,0,14,0,'#251810');leaf(c,0,0,8,0,'#171516');c.restore();
  }
  c.restore();
}
function lance(c,t){
  // 敌骑自右向左刺出，矛缨和流线滞后于矛锋。
  const p=(t-38.97)/.72;
  if(p<0||p>=1)return;
  c.save();
  c.translate(1760-1630*p*p,312+224*p);c.rotate(-.12+.08*sin(p*PI));c.scale(.47+p,.47+p);
  c.shadowBlur=16;c.shadowColor='#25150e';
  line(c,180,0,1730,0,'#241815',22);line(c,210,-8,1680,-8,'#a46226',3);
  ribbon(c,200,-6,-272,46,t,'#941e0d');ribbon(c,200,-5,-197,34,t+.3,'#e54516');
  shape(c,'M0 0L131 -24L184 -9H212V9H184L131 24Z','#443834');
  shape(c,'M0 0L131 -24L183 -9L113 -9Z','#f9cf87');
  shape(c,'M0 0L143 -2L131 24Z','#afa59a');
  line(c,0,0,140,-1,'#fff3c8',2);
  for(let i=0;i<5;i++)line(c,176+i*6,-11,176+i*6,11,'#6c4926',4);
  glow(c,18,0,77,'#fff2c9',sin(PI*p),.18);c.restore();
}
function ripples(c,t,x,y,w,h){
  c.save();c.globalCompositeOperation='screen';
  for(let i=0;i<190;i++){
    const [a,b,d,j]=dust[i];let u=x+a*w+sin(t*2+j*40)*8,v=y+b*h;
    c.globalAlpha=Math.max(0,sin(t*(2+j*3)+i*2))**5*(.34+d*.55);
    line(c,u,v,u+1+23*d*d,v,'#fff7c8',.9+b*2.4);
  }
  c.restore();
}

// 起点、底图、起止焦距、构图锚点、叠化时长。硬切留给撞击和鼓声。
const shots=[
 [0,'shi',1.24,1.02,.56,.33,1.4],
 [8.6,'stone',1,1.12,.66,.5,1.5],
 [16.7,'stone',1.63,1.35,.7,.33,.32],
 [24.3,'shi',1.17,1.54,.54,.23,1.4],
 [28.3,'storm',1.03,1.17,.52,.72,1.65],
 [35.2,'siege',1,1.19,.47,.5,.34],
 [39.65,'fall',1.06,1.29,.54,.34,.46],
 [45,'palm',1.02,1.18,.48,.52,1.35],
 [53.3,'shelter',1,1.09,.28,.35,1.5],
 [63.15,'shelter',1.32,1.54,.13,.22,.58],
 [71.9,'altar',1.07,1,.04,.5,1.5],
 [80.8,'altar',1.62,1.45,.84,.37,.36],
 [83.1,'oath',1.02,1.24,.47,.86,.48],
 [91.1,'altar',1.27,1.04,.06,.7,.95],
 [96.7,'child',1,1.16,.23,.35,1.35],
 [105.7,'child',1.49,1.32,.51,.19,.62],
 [111.95,'street',1,1.27,.5,.21,.55],
 [120.45,'street',1.59,1.42,.51,.21,.38],
 [125.3,'court',1.08,1,.5,.32,.88],
 [133.85,'king',1,1.23,.58,.24,1.3],
 [141.1,'palm',1.29,1.02,.47,.54,1.64],
 [151.1,'market',1.2,1,.49,.54,1.65],
 [159.2,'fire',1.03,1.28,.37,.35,1.07],
 [166.2,'sword',1.58,1.15,.21,.22,1.45],
 [171.65,'fall',1.39,1.45,.53,.41,.57],
 [173.8,'sword',1.27,1,.78,.34,1.18],
 [182.9,'edge',1.24,1.03,.79,.43,1.02],
 [187.7,'sword',1.05,1.28,.54,.69,.78],
 [191.45,'plain',1,1.1,.47,.5,.82],
 [195.2,'fight',1.02,1.37,.55,.29,.22],
 [198.65,'plain',1.16,1,.47,.5,.23],
 [200.8,'ridge',1.05,1.18,.77,.38,1.36],
 [208.6,'ridge',1.58,1.32,.71,.35,.37],
 [213.1,'wheat',1.21,1,.46,.5,1.85],
 [218.65,'grave',1.23,1,.33,.48,1.7],
 [229.4,'wheat',1,1.12,.75,.5,2.3],
 [239.8,'stone',1.14,1,.66,.5,2.7]
];
function stoneWords(c,t){
  const words=['兵至于此','愿后世不复至此'];
  c.save();c.translate(1135,142);c.transform(1,-.037,-.085,1,0,0);
  c.textAlign='center';c.textBaseline='middle';c.font='bold 58px STKaiti,KaiTi,serif';
  c.shadowBlur=4;c.shadowOffsetY=3;c.shadowColor='#000';
  for(let j=0;j<2;j++)for(let k=0;k<words[j].length;k++){
    let a=(j?20.25:17.15)+k*(j?.43:.61);
    c.globalAlpha=ease((t-a)*2.8)*.91;
    c.fillStyle='#e4d8bc';c.fillText(words[j][k],-j*124,k*62);
    const dt=t-a;
    if(dt>0&&dt<.44){
      c.save();c.translate(-j*124,k*62);c.globalAlpha=1-dt/.44;
      for(let i=0;i<15;i++){
        const [u,v]=dust[i];
        const x=dt*(u-.5)*280,y=dt*(v-.6)*290+dt*dt*462;
        line(c,x,y,x+(u-.5)*9,y+5,'#fff5d2',1.4);
      }
      c.restore();
    }
  }
  c.restore();
}
function papers(c,t){
  c.save();
  for(let i=0;i<21;i++){
    const [a,b,d,j]=dust[i],x=frac(t*(.093+.15*j)+a)*1840-140,y=frac(b+.11*t)*1000-95;
    if(x>570&&x<970&&y<435)continue;
    c.save();c.translate(x,y);c.rotate(t*(2.1-d)+30*a);c.scale(.48+j,.65*sin(t*4+8*a));
    c.globalAlpha=.79;c.fillStyle=d<.26?'#aa9673':'#fff3db';c.fillRect(-24,-15,48,30);
    line(c,-19,-10,6,-10,'#a88766',.98);c.restore();
  }
  c.restore();
}
function leaves(c,t){
  c.save();
  for(let i=0;i<21;i++){
    const [a,b,d,j]=dust[i];
    let x=frac(a+t*(.031+.036*d))*1840-120,y=frac(b+t*(.041+.031*j))*950-80+20*sin(4*t+j*5);
    c.globalAlpha=.4+j*.47;
    leaf(c,x,y,4+10*j,j*8+t*1.6,j<.38?'#963012':j<.8?'#d38220':'#ffe296');
  }
  c.restore();
}
function burn(c,t,x,y,size){
  c.save();c.globalCompositeOperation='screen';
  for(let j=0;j<13;j++){
    const [a,b,d]=dust[j];let s=frac(t*(.73+a*.58)+j*.17);
    let r=(25+57*d)*size;
    glow(c,x+((b-.5)*196+s*74)*size,y-s*120*size,r,'#ff6813',.46*sin(s*PI),1.4);
  }
  c.restore();
}
function breath(c,t,x,y){
  c.save();c.globalCompositeOperation='screen';
  for(let i=0;i<13;i++){
    const p=frac(t*.26-.009*i),[a,b]=dust[i];
    glow(c,x-p*(226+a*145),y-p*(58+b*138),13+p*128,'#e7f5fc',.12*sin(p*PI)**2,.62);
  }
  c.restore();
}
// 颂文和盟书共用焚纸的运动，火线上的缺口、灰烬有各自的速度。
function parchment(c,t,treaty){
  const p=(t-(treaty?161.3:13.4))/(treaty?4.8:3.2);
  if(p<=0||p>=1)return;
  const alpha=ease(p*6)*ease((1-p)*5);
  c.save();c.globalAlpha=alpha;
  c.fillStyle=treaty?'#210c0866':'#0d0c0b78';c.fillRect(0,0,W,H);
  c.translate(672+215*p,225+244*p*p);c.rotate(-.28+p*.53);
  const text=treaty?['白馬川盟約','兩國互還戰俘','及被掠邊民','各歸故土','永息兵戈']:['天子親征','斬將搴旗','威加瀚海','功垂千秋'];
  const edge=x=>clamp(202-530*ease((p-.16)*1.24)+34*sin(x*.032+p*12)+19*cos(x*.089)+8*sin(x*.24+t*3),-210,181);
  c.save();c.beginPath();c.moveTo(-156,-198);c.lineTo(156,-198);
  for(let x=156;x>=-156;x-=2)c.lineTo(x,edge(x));
  c.closePath();c.clip();
  const g=c.createLinearGradient(-180,0,173,0);
  g.addColorStop(0,'#a76131');g.addColorStop(.26,'#ffd08a');g.addColorStop(.78,'#e99c41');g.addColorStop(1,'#87442a');
  c.fillStyle=g;c.fillRect(-156,-198,312,380);
  c.strokeStyle='#b3572c';c.lineWidth=2;c.strokeRect(-142,-183,285,351);
  c.fillStyle='#482318';c.textAlign='center';c.font='33px STKaiti,KaiTi,serif';
  text.forEach((str,i)=>[...str].forEach((ch,j)=>c.fillText(ch,108-214*i/(text.length-1),-138+40*j)));
  for(let x=-156;x<=156;x+=3){
    const y=edge(x);
    glow(c,x,y,26,'#2d1005',.65);
    glow(c,x,y,10,'#ff7210',.99);
    glow(c,x,y,5,'#ffed86',.99);
  }
  c.restore();c.globalCompositeOperation='screen';
  for(let i=0;i<94;i++){
    const [a,b,d,j]=dust[i],s=frac(b+3*p),x=(a-.5)*308;
    const v=1-ease(s);
    if(edge(x)<-197)continue;
    const y=edge(x)-s*(57+89*j);
    glow(c,x+s*39,y,v*(12+10*d)+1,'#ff9617',v*.74,2.1);
    leaf(c,x+s*78,y-43*s,3+d*4,-1.05,'#ffac44');
  }
  c.restore();
}
function tear(c,t,start,x,y,dx,dy){
  const p=clamp((t-start)/3.3);
  if(!p||p===1)return;
  c.save();c.globalAlpha=ease(p*6)*ease((1-p)*4)*.61;
  const u=x+dx*p,v=y+dy*p*p;
  c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+dx*p*.42,y,u,v);
  c.strokeStyle='#ffe4b18c';c.lineWidth=2.4;c.stroke();
  c.fillStyle='#eed4afaa';c.beginPath();c.ellipse(u,v,3,5,0,0,tau);c.fill();
  glow(c,u+1,v-1,5,'#fff');c.restore();
}
function blink(c,t,at,x,y,width,ang,color){
  const p=clamp((t-at)/.275);
  if(!p||p===1)return;
  c.save();c.translate(x,y);c.rotate(ang);c.scale(width,width);
  const y1=ease(Math.min(p/.32,(1-p)/.55));
  const g=c.createLinearGradient(0,-.29,0,.22);g.addColorStop(0,'#47271b');g.addColorStop(1,color);
  c.fillStyle=g;c.beginPath();c.moveTo(-.5,.1);
  c.quadraticCurveTo(-.18,-.48,.52,.02);c.quadraticCurveTo(-.05,-.46+.86*y1,-.5,.1);
  c.fill();c.beginPath();c.moveTo(.52,.02);c.quadraticCurveTo(-.05,-.46+.86*y1,-.5,.1);
  c.strokeStyle='#371d12';c.lineWidth=.052;c.stroke();c.restore();
}
const vignette=document.createElement('canvas');
vignette.width=W;vignette.height=H;
{
  const c=vignette.getContext('2d'),v=c.createLinearGradient(0,0,0,H);
  v.addColorStop(0,'#0914173b');v.addColorStop(.23,'transparent');v.addColorStop(.6,'transparent');v.addColorStop(1,'#050a0dec');
  c.fillStyle=v;c.fillRect(0,0,W,H);
  const g=c.createRadialGradient(800,370,308,800,370,950);
  g.addColorStop(0,'transparent');g.addColorStop(1,'#050b10a3');c.fillStyle=g;c.fillRect(0,0,W,H);
}
function frame(c,index,t){
  const [at,key,from,to,fx,fy]=shots[index],dt=t-at;
  const p=clamp(dt/((shots[index+1]?.[0]||duration)-at)),z=mix(from,to,.4*ease(p)+.6*p);
  const action=['fight','siege','plain','storm'].includes(key);
  const jolt=action?1:0;
  c.save();
  c.translate((1-z)*W*fx+3*jolt*sin(t*35),(1-z)*H*fy+jolt*(sin(t*37)*4+sin(t*21)*3));
  c.scale(z,z);drawPanel(c,key,W,H,1,fx,fy);
  switch(key){
    case 'stone':
      if(t<239)stoneWords(c,t);
      burn(c,t,1122,535,.24);
      glow(c,1127,545,175,'#ff8633',.41+.14*sin(t*11));
      mist(c,t,410,.24);break;
    case 'shi':
      for(const a of [3.44,7.13,26.3]){
        blink(c,t,a,877,185,62,-.14,'#b87548');blink(c,t,a,782,197,25,-.14,'#d38e54');
      }
      breath(c,t,724,362);glow(c,90,162,360,'#ffd88b',.24+.12*sin(t*1.2));break;
    case 'siege':burn(c,t,421,443,1.13);burn(c,t,645,480,.67);break;
    case 'fall':
      tear(c,t,41,913,228,37,138);
      glow(c,490,103,416,'#ff9640',.16+.07*sin(t*6));break;
    case 'palm':
      glow(c,1104,194,403,'#ffb761',.32+.1*sin(t*1.6));break;
    case 'shelter':
      for(const a of [57.1,62.7,66.8,70.4])blink(c,t,a,496,184,40,.03,'#975c3e');
      glow(c,718,96,590,'#ffcd83',.15+.05*sin(t));break;
    case 'altar':
      ripples(c,t,468,398,360,313);ripples(c,t,855,623,725,145);break;
    case 'oath':
      ripples(c,t,543,300,474,178);mist(c,t,216,.07);break;
    case 'child':
      for(const a of [99.8,103.5,108.8]){
        blink(c,t,a,541,323,38,-.53,'#b57752');blink(c,t,a,599,295,26,-.42,'#b57752');
      }
      tear(c,t,106.5,782,230,9,86);break;
    case 'king':tear(c,t,136.4,926,237,-25,101);break;
    case 'sword':tear(c,t,168.2,523,211,-5,80);break;
    case 'court':
      glow(c,198,175,476,'#ffe2a2',.1+.04*sin(t));break;
    case 'market':ripples(c,t,640,462,297,293);birds(c,t-151,840,157,5);break;
    case 'fire':
      burn(c,t,320,405,1.68);burn(c,t,800,353,1.4);burn(c,t,1067,345,1);
      ripples(c,t,611,492,357,235);break;
    case 'edge':{
      const x=350+clamp((t-184)/2.22)*950;
      c.save();c.globalCompositeOperation='screen';const a=ease(t-184)*ease(187.5-t);
      glow(c,x,568-(x-350)*.368,240,'#ffeab8',a,.15);
      glow(c,x,568-(x-350)*.368,86,'#ffeb94',a,1.6);c.restore();break;}
    case 'ridge':birds(c,t-201,386,203,7);mist(c,t,333,.13);break;
    case 'wheat':ripples(c,t,1171,402,239,62);birds(c,t-213,286,160,7);break;
  }
  c.restore();
  if(key==='stone'&&t<17)parchment(c,t,false);
  if(key==='fire')parchment(c,t,true);
  if(['storm','plain'].includes(key))cavalry(c,key==='storm'?dt:t-191,key==='storm'?1:-1);
  if(key==='siege'){arrows(c,t-35.8);lance(c,t)}
  if(key==='fight')arrows(c,t-196.15);
  if(key==='street'){papers(c,t);mote(c,t,'snow',164)}
  if(key==='wheat')field(c,t,1);
  if(key==='grave'||key==='market')leaves(c,t);
  if(key==='palm'&&t<54){
    for(let i=0;i<6;i++){
      const s=(t-48.9-.42*i)*.42;
      if(s>0&&s<1){
        c.save();c.globalAlpha=sin(s*PI);ear(c,556+645*s+110*rand(i),471-279*s+511*s*s,.92+.42*rand(i+17),s*5+i*1.2,'#efbc5f');c.restore();
      }
    }
  }
  if(key==='stone'||key==='shi')mote(c,t,'snow',key==='stone'?480:227);
  else if(key==='siege'||key==='fall'||key==='fire'||key==='fight')mote(c,t,'ember',key==='fall'?88:242);
  else if(action)mote(c,t,'sand',250);
  else if(['king','shelter','court','street'].includes(key))mote(c,t,'dust',100);
  else mote(c,t,'gold',104);
  c.drawImage(vignette,0,0);
}
const buffer=document.createElement('canvas');
buffer.width=W;buffer.height=H;
const other=buffer.getContext('2d',{alpha:false});
const stage=document.getElementById('stage'),cin=stage.getContext('2d',{alpha:false});
const places=[
 [0,'乾衡十九年 · 冬','燕然山'],[30,'承熙十七年 · 秋','黄沙谷'],[55,'同年 · 九月','靖宁伤兵营'],
 [72,'承熙十八年 · 秋','白马川'],[112,'同年 · 冬','长安'],[126,'承熙十九年 · 春','宣政殿'],
 [152,'订盟十八年后','白马镇'],[166,'正元十二年','定襄'],[195,'正元十三年','青冢原'],
 [202,'大捷之后','阴山'],[213.5,'正元十四年 · 秋','丰州'],[220,'故地重游','黄沙谷']
];
function display(t){
  const i=shots.findLastIndex(a=>a[0]<=t);
  if(i<0)return;
  const [at,,,,,,fade]=shots[i],opacity=ease((t-at)/fade);
  const c=cin;
  c.fillStyle='#060b0e';c.fillRect(0,0,W,H);
  if(opacity<1){
    if(i>0)frame(c,i-1,t);
    frame(other,i,t);c.globalAlpha=opacity;c.drawImage(buffer,0,0);c.globalAlpha=1;
  }else frame(c,i,t);
  const place=places.findLast(a=>a[0]<=t),dt=t-place[0];
  if(dt<4.8){
    c.save();c.globalAlpha=ease(dt-.15)*ease(4.76-dt);
    c.translate(103-20*(1-ease(dt)),150);
    glow(c,38,4,306,'#061010',.64,.54);
    line(c,0,-42,0,48,'#efbe73',3);
    c.fillStyle='#ffe4ad';c.shadowColor='#061313';c.shadowBlur=7;c.font='24px STZhongsong,SimSun,serif';
    c.fillText(place[1],22,-21);c.fillStyle='#fff5dd';c.font='48px STKaiti,KaiTi,serif';c.fillText(place[2],20,37);
    c.restore();
  }
  if(t>141&&t<151.4){
    c.save();c.globalAlpha=ease(t-141)*ease(151.4-t);
    const g=c.createLinearGradient(0,0,1100,0);g.addColorStop(0,'#110e0beb');g.addColorStop(1,'transparent');
    c.fillStyle=g;c.fillRect(0,0,W,H);c.translate(143,280-2*(t-141));
    c.font='78px STKaiti,KaiTi,serif';c.fillStyle='#ffe2aa';c.fillText('林 禾 生',0,0);
    line(c,4,43,346,43,'#e5bc74',1);
    c.font='31px STZhongsong,SimSun,serif';c.fillStyle='#f5ead1';
    ['京兆府泾阳县清河里人','年二十四，未娶。','遗物　残缺木牌一面，干麦穗一撮。'].forEach((v,j)=>{
      c.save();c.globalAlpha*=ease((t-[142.4,145.2,147.6][j])*1.1);c.fillText(v,0,110+j*62);c.restore();
    });c.restore();
  }
  if(t>239){
    c.save();c.globalAlpha=ease((t-239)/3);c.fillStyle='#061116af';c.fillRect(0,0,W,H);
    c.textAlign='center';c.font='48px STKaiti,KaiTi,serif';c.fillStyle='#ffe6ad';
    c.fillText('史书写战争，一日可有十页；',W/2,298);
    c.fillText('写太平，十年往往只有数行。',W/2,387);
    c.font='26px STZhongsong,SimSun,serif';c.fillStyle='#f1e5cb';c.fillText('——《白马之盟》尾声',W/2,492);
    c.globalAlpha*=ease((t-244)/1.4);c.fillStyle='#f0cc85';c.fillText('终',W/2,633);c.restore();
  }
  for(const flash of [39.6,91,116.9,159.5,195.2,200.7]){
    const d=t-flash;
    if(d>=0&&d<.37){c.fillStyle='rgba(255,224,161,'+(.44*(1-d/.37)**3)+')';c.fillRect(0,0,W,H)}
  }
  c.fillStyle='rgba(3,7,9,'+ease((t-249)/2.8)+')';c.fillRect(0,0,W,H);
}
