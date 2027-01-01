// Draws the pictures behind the card: card.py runs this in a browser without a window.
const W=976,H=596;
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const hex=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)),mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),css=(c,a=1)=>`rgba(${c.map(v=>Math.round(v)).join()},${a})`;
// hour: sky from top to horizon (4), far land, near land
const K=[[0,'#070B1F','#0D1534','#16224A','#24335F','#121B3A','#080D20'],[4.6,'#0B1130','#1A2250','#343871','#5B4F88','#1D2248','#0C1128'],
[5.5,'#1F2A62','#4A4A90','#A0689A','#F09A86','#3A3563','#17193A'],[6.4,'#3F6BB5','#86A0D2','#F2BFA6','#FFD9A0','#5F6A97','#262F57'],
[8.5,'#2F78CF','#5B9FE4','#97C8F2','#D3E9F5','#6C93BD','#2C4C78'],[12,'#1E69CB','#4391E6','#7FBDF5','#BFE3FA','#5B8DBE','#254B7B'],
[15.3,'#2D6FC4','#5C9ADD','#A3C6E6','#EAD9B8','#6685AD','#2B4570'],[16.8,'#3A5FA8','#8B88B8','#EBAE86','#FFCF86','#6A6188','#2B2D55'],
[17.7,'#2B2F73','#7C4A8E','#E8685F','#FFAE58','#4E3462','#1D1838'],[18.5,'#141A4A','#3A2F72','#7E4A86','#C96F7C','#2B2350','#120F2A'],
[19.6,'#0A1030','#151E48','#26305F','#40426F','#171D3F','#0A0E24'],[24,'#070B1F','#0D1534','#16224A','#24335F','#121B3A','#080D20']];
function pal(t){let i=0;while(K[i+1][0]<t)i++;const a=K[i],b=K[i+1],k=(t-a[0])/(b[0]-a[0]);return[1,2,3,4,5,6].map(j=>mix(hex(a[j]),hex(b[j]),k))}
const day=t=>Math.max(0,Math.min(1,Math.min((t-5.2)/1.8,(18.7-t)/1.8)));
function sky(t,w){let p=pal(t),d=day(t);const f=(col,k,dark,land=col)=>p=p.map((c,i)=>mix(c,mix(hex(dark),hex(i<4?col:land),d),k));
 if(w=='cloud')f('#8FA3BC',.34,'#1A2138');if(w=='rain')f('#5E6C7C',.84,'#12171F','#36424F');if(w=='storm')f('#404A5A',.9,'#0D1017','#1F2733');if(w=='over')f('#8493A3',.8,'#191E27','#4A5969');if(w=='fog')f('#939DA6',.78,'#333A44','#6D7985');return p}
function puff(x,cx,cy,s,c,a,r){for(let i=0;i<26;i++){const px=cx+(r()-.5)*s*2.4,py=cy+(r()-.35)*s*.5*(1-Math.abs(px-cx)/s/1.6),q=s*(.22+r()*.34);const g=x.createRadialGradient(px,py,0,px,py,q);g.addColorStop(0,css(c,a));g.addColorStop(1,css(c,0));x.fillStyle=g;x.fillRect(px-q,py-q,q*2,q*2)}}
// Ho Chi Minh City over the river. Heights are to scale, .512 px a metre; the towers stand between the hour columns.
function saigon(x,yb,p,far,night){const L=mix(p[4],p[5],.45),lit=mix(p[4],p[3],.42),dk=mix(p[4],p[5],.72);
 const bl=(seed,wd,c,li,top)=>{const q=rng(seed);for(let bx=-10;bx<W;){const bw=wd*(.55+q()*.9),[mn,mx]=top(bx),bh=mn+q()*(mx-mn);x.fillStyle=css(c);x.fillRect(bx,yb-bh,bw,bh);const f=q();if(f<.22)x.fillRect(bx+bw/2-1,yb-bh-11,2,11);else if(f<.45)x.fillRect(bx+bw*.25,yb-bh-5,bw*.5,5);
  if(li)for(let yy=yb-bh+6;yy<yb-6;yy+=8)for(let xx=bx+4;xx<bx+bw-5;xx+=7)if(q()<.36*night){x.fillStyle=q()<.75?`rgba(255,214,140,${.62*night})`:`rgba(170,205,255,${.5*night})`;x.fillRect(xx,yy,3,3.6)}bx+=bw+(q()<.16?9:1)}};
 bl(5,30,far,false,X=>X<285?[34,86]:[20,46]);
 const glass=(x0,x1)=>{const g=x.createLinearGradient(x0,0,x1,0);g.addColorStop(0,css(lit));g.addColorStop(.45,css(L));g.addColorStop(1,css(dk));return g};
 // Landmark 81: a bundle of square tubes, each ending at its own height
 const cx=636,T=[[-32,7,92],[25,7,112],[-25,9,136],[16,9,158],[-16,10,180],[6,10,196],[-6,12,214]];
 for(const [o,w,h] of T){x.fillStyle=glass(cx+o,cx+o+w);x.fillRect(cx+o,yb-h,w,h)}
 x.fillStyle=css(L);x.beginPath();x.moveTo(cx-5,yb-214);x.lineTo(cx-1.6,yb-223);x.lineTo(cx-1,yb-238);x.lineTo(cx+1,yb-238);x.lineTo(cx+1.6,yb-223);x.lineTo(cx+5,yb-214);x.fill();
 if(night>0){x.save();const q=rng(81);for(const [o,w,h] of T){for(let yy=yb-h+5;yy<yb-5;yy+=6)for(let xx=cx+o+1.6;xx<cx+o+w-2;xx+=3.6)if(q()<.55){x.fillStyle=`rgba(255,224,160,${(.35+q()*.45)*night})`;x.fillRect(xx,yy,2,3)}
   x.shadowColor='#FFE2A0';x.shadowBlur=7;x.fillStyle=`rgba(255,240,205,${.85*night})`;x.fillRect(cx+o+.5,yb-h,w-1,1.8);x.shadowBlur=0}
  x.shadowColor='#FFE9BC';x.shadowBlur=14;x.fillStyle=`rgba(255,244,214,${.95*night})`;x.fillRect(cx-1,yb-237,2,22);x.restore()}
 // Bitexco: a lotus bud with the helipad on its side
 const b=482,path=()=>{x.beginPath();x.moveTo(b-20,yb);x.bezierCurveTo(b-26,yb-48,b-21,yb-98,b+3,yb-134);x.bezierCurveTo(b+15,yb-118,b+27,yb-62,b+20,yb);x.closePath()};
 path();x.fillStyle=glass(b-24,b+24);x.fill();x.save();path();x.clip();
 x.fillStyle=css(dk,.55);x.beginPath();x.moveTo(b+3,yb-134);x.bezierCurveTo(b-4,yb-92,b+2,yb-40,b+4,yb);x.lineTo(b+30,yb);x.lineTo(b+30,yb-134);x.fill();
 if(night>0){for(let yy=yb-128;yy<yb-3;yy+=5){const up=(yb-yy)/134;x.fillStyle=css(mix([120,190,255],[190,240,255],up),(.2+.5*up*up)*night);x.fillRect(b-30,yy,60,1.7)}}
 x.restore();x.fillStyle=css(dk);x.beginPath();x.moveTo(b+12,yb-90);x.lineTo(b+20,yb-90);x.lineTo(b+33,yb-96);x.lineTo(b+12,yb-96);x.fill();x.fillStyle=css(lit);x.beginPath();x.ellipse(b+24,yb-97,14,2.6,0,0,7);x.fill();
 if(night>0){x.save();x.shadowColor='#8FD8FF';x.shadowBlur=9;x.strokeStyle=`rgba(190,236,255,${.9*night})`;x.lineWidth=1.6;x.beginPath();x.ellipse(b+24,yb-97,14,2.6,0,0,7);x.stroke();x.beginPath();x.moveTo(b-12,yb-106);x.quadraticCurveTo(b-6,yb-121,b+3,yb-134);x.quadraticCurveTo(b+9,yb-126,b+13,yb-112);x.stroke();x.restore()}
 // IFC One Saigon by Khanh Hoi bridge: a round tower in scales of glass that light up as the flag; by day it is paler
 const o=445,R=19,wall=()=>{x.beginPath();x.moveTo(o-R,yb);x.lineTo(o-R,yb-95);x.quadraticCurveTo(o,yb-105,o+R,yb-95);x.lineTo(o+R,yb);x.closePath()},on=.62+.38*night;
 x.save();if(night>0){x.shadowColor=`rgba(255,50,40,${.8*night})`;x.shadowBlur=12}wall();x.fillStyle=css(mix(L,[226,30,32],on));x.fill();x.restore();
 x.save();wall();x.clip();x.fillStyle=css(mix(L,[255,222,40],.6+.4*on));x.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5,r=i%2?6:15.5;x.lineTo(o+Math.sin(a)*r,yb-57-Math.cos(a)*r)}x.fill();
 x.strokeStyle=css(dk,.3);x.lineWidth=.7;for(let i=-140;i<40;i+=5){x.beginPath();x.moveTo(o-R+i,yb);x.lineTo(o-R+i+60,yb-110);x.moveTo(o+R-i,yb);x.lineTo(o+R-i-60,yb-110);x.stroke()}
 const g=x.createLinearGradient(o-R,0,o+R,0);[[0,.42],[.3,0],[.65,.06],[1,.5]].forEach(([s,a])=>g.addColorStop(s,css(dk,a)));x.fillStyle=g;x.fillRect(o-R,yb-110,2*R,110);x.fillStyle=css(dk);x.fillRect(o-R,yb-14,2*R,14);x.restore();
 // Vietcombank Tower: two slabs with curved tops
 const v=808;x.fillStyle=glass(v-18,v+2);x.beginPath();x.moveTo(v-17,yb);x.lineTo(v-17,yb-88);x.quadraticCurveTo(v-4,yb-92,v+1,yb-106);x.lineTo(v+1,yb);x.fill();x.fillStyle=css(dk);x.beginPath();x.moveTo(v+2,yb);x.lineTo(v+2,yb-96);x.quadraticCurveTo(v+13,yb-90,v+17,yb-74);x.lineTo(v+17,yb);x.fill();
 if(night>0){const q=rng(3);for(let yy=yb-84;yy<yb-6;yy+=6)for(let xx=v-14;xx<v+14;xx+=5)if(q()<.42){x.fillStyle=`rgba(200,235,205,${.55*night})`;x.fillRect(xx,yy,2.6,3)}}
 bl(17,40,L,true,X=>X<270?[16,44]:[10,27]);
 // Ba Son bridge: one leaning pylon and its fan of cables
 x.lineCap='round';const px=t=>[296+28*t*t,yb-4-104*t];x.lineWidth=.9;
 for(let i=0;i<13;i++){const[a,c]=px(.42+i*.045);x.strokeStyle=css(mix(lit,[150,215,255],.7*night),.75);x.beginPath();x.moveTo(a,c);x.lineTo(268-i*19,yb-7);x.stroke();if(i>6){x.beginPath();x.moveTo(a,c);x.lineTo(332+(i-6)*4,yb-6);x.stroke()}}
 x.fillStyle=css(mix(lit,[235,244,255],.35*(1-night)+.5*night));x.beginPath();x.moveTo(290,yb);x.quadraticCurveTo(300,yb-62,325,yb-110);x.quadraticCurveTo(308,yb-58,303,yb);x.fill();
 x.fillStyle=css(dk);x.fillRect(0,yb-8,372,4);for(let i=12;i<372;i+=44)x.fillRect(i,yb-6,4,7);if(night>0){x.fillStyle=`rgba(150,215,255,${.75*night})`;x.fillRect(0,yb-9,372,1.5)}}

function layer(draw){const c=document.createElement('canvas');c.width=W;c.height=H;draw(c.getContext('2d'));return c}
const HZ=300;
/** The sky with its clouds. Sun, moon, rain and lightning move, so the card places those itself. */
function drawSky(x,t,w){const p=sky(t,w),d=day(t),r=rng(7);let g=x.createLinearGradient(0,0,0,HZ);[0,.38,.74,1].forEach((s,i)=>g.addColorStop(s,css(p[i])));x.fillStyle=g;x.fillRect(0,0,W,H);
 if(d<.35&&(w=='clear'||w=='cloud'))for(let i=0;i<(w=='clear'?170:60);i++){x.fillStyle=`rgba(255,255,255,${(.25+r()*.7)*(1-d/.35)})`;const s=r()<.08?1.9:.6+r()*.7;x.beginPath();x.arc(r()*W,Math.pow(r(),1.3)*HZ*.9,s,0,7);x.fill()}
 // clouds take the light of the hour from the horizon
 const q=rng(19),n={clear:2,cloud:7,over:13,rain:11,storm:13,fog:3}[w];for(let i=0;i<n;i++){const s=70+q()*90;let c=mix(p[3],[255,255,255],.5*d);if(w=='over')c=mix(p[2],[205,212,222],.12+.3*d);if(w=='rain')c=mix(p[1],[175,190,208],.22+.25*d);if(w=='storm')c=mix(p[0],[120,120,160],.14+.2*d);puff(x,(i+.2+q()*.7)*W/n,(w=='clear'?120:46)+q()*(w=='clear'?90:100),s,c,w=='clear'?.1:.15,q)}
 if(w=='fog')haze(x,p,d)}
function haze(x,p,d){for(let i=0;i<7;i++){const y=150+i*46,g=x.createLinearGradient(0,y-46,0,y+46),c=mix(p[3],[255,255,255],.25*d);g.addColorStop(0,css(c,0));g.addColorStop(.5,css(c,.34));g.addColorStop(1,css(c,0));x.fillStyle=g;x.fillRect(0,y-46,W,92)}}
/** City and river; clear above the roofs. */
function drawCity(x,t,w){const p=sky(t,w),d=day(t),night=1-d,yb=302,r=rng(7),sk=layer(k=>saigon(k,yb,p,mix(p[4],p[3],.35),night));
 x.drawImage(sk,0,0);let g=x.createLinearGradient(0,yb,0,H);g.addColorStop(0,css(mix(p[3],p[5],.35)));g.addColorStop(.35,css(mix(p[2],p[5],.5)));g.addColorStop(1,css(mix(p[0],p[5],.55)));x.fillStyle=g;x.fillRect(0,yb,W,H-yb);
 x.save();x.beginPath();x.rect(0,yb,W,H);x.clip();x.globalAlpha=.3;x.filter='blur(2.5px)';x.translate(0,yb);x.scale(1,-.8);x.drawImage(sk,0,-yb);x.restore();
 const lamp=(lx,c,l,al,wd)=>{g=x.createLinearGradient(0,yb,0,yb+l);g.addColorStop(0,css(c,al*night));g.addColorStop(1,css(c,0));x.fillStyle=g;x.fillRect(lx,yb+2,wd,l)};
 for(let i=0;i<40;i++)lamp(r()*W,r()<.7?[255,205,125]:[150,195,255],50+r()*120,.3,3+r()*3);
 for(let i=-3;i<4;i++){lamp(636+i*9,[255,226,170],210-Math.abs(i)*26,.36,5);if(i>-3&&i<3){lamp(482+i*9,[120,200,255],140-Math.abs(i)*20,.4,5);lamp(442+i*8,[255,60,50],130-Math.abs(i)*20,.42,5)}}
 for(let i=0;i<60;i++){x.fillStyle=`rgba(255,255,255,${.03+.05*d})`;x.fillRect(r()*W,yb+6+r()*280,20+r()*70,1.4)}
 quay(x,p,night,w);if(w=='fog'){x.globalCompositeOperation='source-atop';haze(x,p,d)}}
/** The near bank, where life.js lets people walk. */
function quay(x,p,night,w){const wet=w=='rain'||w=='storm',stone=mix(mix(w=='clear'||w=='cloud'?[206,160,122]:[142,150,158],p[4],.3),[17,20,42],.66*night),dark=mix(stone,[0,0,0],.32),q=rng(44);
 let g=x.createLinearGradient(0,534,0,582);g.addColorStop(0,css(mix(stone,p[3],.16)));g.addColorStop(1,css(stone));x.fillStyle=g;x.fillRect(0,534,W,48);x.fillStyle=css(dark);x.fillRect(0,530,W,5);
 x.strokeStyle=css(dark,.45);x.lineWidth=1;for(let i=-6;i<34;i++){x.beginPath();x.moveTo(i*32+10,536);x.lineTo(i*32-8,580);x.stroke()}x.beginPath();x.moveTo(0,556);x.lineTo(W,556);x.stroke();
 x.fillStyle=css(mix(stone,[255,255,255],.22*(1-night)+.06));x.fillRect(0,580,W,2.5);x.fillStyle=css(mix(dark,[20,22,34],.5));x.fillRect(0,582.5,W,H);
 x.fillStyle=css(mix(dark,[0,0,0],.1));for(let i=4;i<W;i+=22)x.fillRect(i,519,2.4,13);x.fillRect(0,518,W,2.2);x.fillRect(0,524.5,W,1.3);
 for(const lx of[150,372,560,884]){x.fillStyle=css(mix(dark,[0,0,0],.25));x.fillRect(lx-1.4,520,2.8,50);x.fillRect(lx-4,567,8,4);x.fillStyle=css(mix(mix(dark,[255,255,255],.5),[255,226,160],night));x.beginPath();x.arc(lx,517,4.6,0,7);x.fill();
  if(night>.15){g=x.createRadialGradient(lx,519,0,lx,519,46);g.addColorStop(0,css([255,214,140],.42*night));g.addColorStop(1,css([255,214,140],0));x.fillStyle=g;x.fillRect(lx-46,473,92,92);x.save();x.translate(lx,574);x.scale(1,.16);g=x.createRadialGradient(0,0,0,0,0,95);g.addColorStop(0,css([255,214,140],.42*night));g.addColorStop(1,css([255,214,140],0));x.fillStyle=g;x.fillRect(-95,-95,190,190);x.restore()}}
 if(wet)for(let i=0;i<26;i++){const px=q()*W,py=545+q()*46,l=24+q()*60;x.fillStyle=css(mix(p[2],[255,226,170],.4*night),.2);x.beginPath();x.ellipse(px,py,l/2,1.8+q()*2,0,0,7);x.fill()}}
function sprite(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));return c}
const glow=(c,a,b)=>sprite(300,300,x=>{const g=x.createRadialGradient(150,150,0,150,150,150);g.addColorStop(0,css(hex(c),a));g.addColorStop(.3,css(hex(c),b));g.addColorStop(1,css(hex(c),0));x.fillStyle=g;x.fillRect(0,0,300,300)});
/** Stronger colours: the paler a pixel, the more it gains, so that the flag and the sunset do not glare.
 *  Under a grey sky everything stays a cold grey. */
function vivid(c,w){const x=c.getContext('2d'),m=x.getImageData(0,0,W,H),d=m.data,gain={clear:1.25,cloud:1}[w];if(!gain)return c;
 for(let i=0;i<d.length;i+=4){const r=d[i],g=d[i+1],b=d[i+2],top=Math.max(r,g,b);if(!top)continue;const f=1+gain*Math.min(r,g,b)/top,l=.3*r+.59*g+.11*b;d[i]=l+(r-l)*f;d[i+1]=l+(g-l)*f;d[i+2]=l+(b-l)*f}
 x.putImageData(m,0,0);return c}
function water(c){const d=c.getContext('2d').getImageData(330,310,600,180).data,s=[0,0,0];for(let i=0;i<d.length;i+=4)for(let k=0;k<3;k++)s[k]+=d[i+k]*4/d.length;
 const m=(s[0]+s[1]+s[2])/3;return mix(s.map(v=>Math.max(0,Math.min(255,m+(v-m)*1.5))),[255,255,255],.45).map(Math.round)}
const river=[],out=[],save=(name,c)=>out.push(name+' '+c.toDataURL('image/webp',.86).split(',')[1]);
// TIMES and KINDS come from card.py, which picks the picture by the same lists
KINDS.forEach((w,k)=>TIMES.forEach((t,i)=>{save(`sky_${k}_${i}`,vivid(layer(x=>drawSky(x,t,w)),w));const c=vivid(layer(x=>drawCity(x,t,w)),w);river.push(water(c));save(`city_${k}_${i}`,c)}));
save('sun_low',glow('#FFB45E',.75,.28));save('sun_high',glow('#FFF3CF',.75,.28));
save('sun',sprite(84,84,x=>{x.fillStyle='#FFE0A8';x.beginPath();x.arc(42,42,41,0,7);x.fill()}));
save('moon',sprite(300,300,x=>{const m=sprite(300,300,y=>{y.fillStyle='#F2F5FF';y.beginPath();y.arc(150,150,34,0,7);y.fill();y.globalCompositeOperation='destination-out';y.beginPath();y.arc(166,138,30,0,7);y.fill()});x.drawImage(glow('#DDE6FF',.38,.12),0,0);x.drawImage(m,0,0)}));
save('glint',sprite(160,290,x=>{const r=rng(5);for(let i=0;i<34;i++){const w=(10+i*2.1)*(.5+r());x.fillStyle=`rgba(255,240,210,${.36-i*.009})`;x.fillRect(80-w/2+(r()-.5)*14,4+i*8,w,2.4)}}));
save('bolt',sprite(300,220,x=>{const g=x.createRadialGradient(150,70,0,150,70,150);g.addColorStop(0,'rgba(190,200,255,.5)');g.addColorStop(1,'rgba(190,200,255,0)');x.fillStyle=g;x.fillRect(0,0,300,220);x.shadowColor='#BFD0FF';x.shadowBlur=20;x.strokeStyle='#F1F4FF';x.lineWidth=3.2;x.beginPath();x.moveTo(102,0);[[116,14],[107,24],[128,38],[122,47],[150,65]].forEach(a=>x.lineTo(...a));x.stroke()}));
// a pair of white earbuds with a stem, the left one lower, for the battery of headphones
save('buds',sprite(120,120,x=>{x.translate(60,60);x.scale(.132,.132);x.translate(-560,-455);
 const shade=(x0,y0,x1,y1,...stops)=>{const g=x.createLinearGradient(x0,y0,x1,y1);stops.forEach(([at,c])=>g.addColorStop(at,c));return g};
 for(const left of[1,0]){x.save();if(left){x.translate(1120,100);x.scale(-1,1)}
  const body=new Path2D('M600 300C600 200 665 145 760 145C830 145 872 190 902 235L846 400C800 386 760 372 724 362C706 376 700 400 700 430L700 610A50 50 0 0 1 600 610Z'),tip=new Path2D('M902 236Q908 218 926 226L982 268Q996 280 990 300L954 398Q948 414 930 414L858 414Q838 412 845 396Z');
  x.shadowColor='rgba(8,12,44,.65)';x.shadowBlur=9;x.fillStyle='#E9EAEF';x.fill(body);x.fill(tip);x.shadowBlur=0;
  x.fillStyle=shade(690,145,790,400,[0,'#FFFFFF'],[.45,'#F0F0F4'],[1,'#B4B5C0']);x.fill(body);
  x.save();x.clip(body);x.fillStyle=shade(600,0,700,0,[0,'#D4D5DD'],[.3,'#FFFFFF'],[.62,'#ECECF1'],[1,'#BFC0CA']);x.globalAlpha=.85;x.fillRect(600,330,100,340);x.restore();
  x.fillStyle=shade(900,230,930,414,[0,'#FBFCFD'],[1,'#BCC0C8']);x.fill(tip);x.strokeStyle='rgba(70,74,90,.6)';x.lineWidth=9;x.beginPath();x.moveTo(902,240);x.lineTo(847,400);x.stroke();x.restore()}}));
// the light of the river behind the events, for their glass: red, green and blue of each picture
out.push('river '+btoa(String.fromCharCode(...river.flat())));
document.body.textContent=out.join('\n');
