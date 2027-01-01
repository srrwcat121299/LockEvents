"""Shows the card on the computer: python rear/preview.py writes rear/out/preview.html, a page to swipe and touch with the
mouse. It runs the layout of card.py and life.js themselves, with a small stand-in for Xiaomi's MAML; the events are made up,
Xiaomi's drifting clouds are missing and its weather icon stands still.

    preview.html?hour=7.5&kind=3&day=2     kind as in KINDS of card.py, day 1 is Sunday
    python rear/preview.py check           turns the wheel, opens the strip and draws each hour of each kind of day
"""
import base64, json, re, subprocess, sys, zipfile
import card

EVENTS = [["T5", "31", "#16A765", "Đêm giao thừa", "còn 3 ngày"], ["T6", "1", "#16A765", "Tết Dương lịch", "còn 4 ngày"],
          ["T2", "4", "#FF8800", "Họp nhóm", "09:00"], ["T4", "6", "#3E8BFF", "Khám răng", "16:30"],
          ["T7", "9", "#E0355A", "Sinh nhật mẹ", "còn 12 ngày"], ["CN", "10", "#FF8800", "Đá banh với đội cũ ở Phú Nhuận", "17:30"],
          ["T3", "12", "#3E8BFF", "Đăng kiểm xe", "08:00"], ["T6", "15", "#C58BFF", "Cưới bạn Hân", "18:00"],
          ["T7", "23", "#FF8800", "Tất niên công ty", "còn 26 ngày"], ["T2", "25", "#16A765", "Tết Ông Táo", "còn 28 ngày"]]

# As Rear.kt sends them: the last ones are red, green and blue.
ORDERS = [["Grab", "12'", "#00B14F", "59X1-234.56", "Đang giao", "Grab", "Nguyễn Văn Tuấn", "0901 234 567", "59X1-234.56 · Honda Wave", "Lan Anh", "còn 12 phút", "Đơn hàng đang được giao", "Cơm Tấm Ba Ghiền", "0", "177", "79"],
          ["Be", "18:45", "#FFC61A", "51A-123.45", "Đang đến", "Be", "Trần Minh", "0907 654 321", "51A-123.45 · Toyota Vios", "", "lúc 18:45", "Tài xế đang đến", "", "255", "198", "26"],
          ["Shopee", "", "#EE4D2D", "Nhà hàng đang chuẩn bị món", "Đang làm", "Shopee", "", "", "", "", "", "Nhà hàng đang chuẩn bị món", "", "238", "77", "45"]]

PAGE = r"""<!doctype html><meta charset=utf8><title>Màn hình sau</title><style>body{margin:0;background:#15161c;color:#eee;font:15px "Segoe UI"}
#card{position:relative;width:976px;height:596px;border-radius:60px;overflow:hidden;touch-action:none;user-select:none;cursor:pointer}canvas{position:absolute;left:0;top:0}
#bar{padding:14px 8px;display:flex;gap:16px;align-items:center;width:960px;flex-wrap:wrap}input[type=range]{width:300px}select,button{font:inherit}</style>
<div id=card></div><div id=bar><label>Giờ <input id=hour type=range min=0 max=23.98 step=.05> <b id=label></b></label>
<select id=kind><option value=0>Quang đãng<option value=1>Nhiều mây<option value=2>Âm u<option value=11>Mưa nhỏ<option value=9>Mưa to<option value=7>Dông<option value=3>Sương mù</select>
<select id=day><option value=2>Ngày thường<option value=7>Thứ bảy<option value=1>Chủ nhật</select>
<select id=count><option value=10>10 sự kiện<option value=5>5<option value=3>3<option value=2>2<option value=1>1</select>
<select id=orders><option value=0>Không có đơn<option value=1>Đơn Grab<option value=2>Grab + Be<option value=3>Grab + Be + Shopee</select>
<select id=devices><option value=0>Không Bluetooth<option value=1>Tai nghe 80%<option value=2>Tai nghe 15% + đồng hồ<option value=3>Đồng hồ 9% + loa 100%</select><button id=jam>Tới lúc kẹt xe</button></div><script>
const XML=__XML__,LIFE=__LIFE__,PICTURES=__PICTURES__,EVENTS=__EVENTS__,ORDERS=__ORDERS__,W=976,H=596,ask=new URLSearchParams(location.search),$=id=>document.getElementById(id);
$('hour').value=ask.get('hour')||7.4;$('day').value=ask.get('day')||2;$('count').value=ask.get('count')||10;$('devices').value=ask.get('devices')||0;$('orders').value=ask.get('orders')||0;$('kind').value={3:9,4:7,5:3}[ask.get('kind')]||ask.get('kind')||0;
let skew=0;const clock=()=>Date.now()+skew;
if(ask.has('at')){const base=+ask.get('at')*1000;skew=base-Date.now()} // starts at this second of the epoch, so that a picture can be made again
// --- MAML: variables and expressions ---
const vars={view_width:W,view_height:H,time_format:1,rear_app_count:+ask.get('apps')||0,rear_app:[],aod_desk_state:'0',is_pause:0,daily_info_count:5,hourly_info_count:4,touch_begin_time:0,touch_begin_x:0,touch_begin_y:0,touch_x:0,touch_y:0,temperature:29,daily_tmp_high:['34'],daily_tmp_low:['25'],sunrise:22080000,sunset:63480000};
const two=n=>String(n).padStart(2,'0'),F={ifelse:(c,a,b)=>c?a:b,min:Math.min,max:Math.max,abs:Math.abs,sin:Math.sin,pow:Math.pow,floor:Math.floor,round:Math.round,int:Math.trunc,num:Number,strIsEmpty:s=>!s,eqs:(a,b)=>String(a)===String(b),
 formatDate:f=>{const h=+$('hour').value,H=Math.floor(h),m=Math.floor(h%1*60+.01);return f.includes('mm')?two(H)+':'+two(m):({1:'Chủ Nhật',7:'Thứ Bảy'}[$('day').value]||'Thứ Hai')+', 28/12'}};
const made={},exp=e=>made[e]??=new Function('v',...Object.keys(F),'return '+e.split(/('[^']*')/).map((p,i)=>i%2?p:p.replace(/\*\*/g,'&&').replace(/\{/g,'<').replace(/\}/g,'>').replace(/[#@]([\w.]+)/g,(m,n)=>`v["${n}"]`)).join(''));
const run=e=>{const x=exp(e)(vars,...Object.values(F));return typeof x==='boolean'?+x:x},of=(n,a,other=0)=>n.hasAttribute(a)?run(n.getAttribute(a)):other;
const dom=new DOMParser().parseFromString('<R>'+XML+'</R>','text/xml');if(dom.querySelector('parsererror'))throw Error(dom.querySelector('parsererror').textContent);
const list=[...dom.querySelectorAll('Var')];for(const v of list){const n=v.getAttribute('name');if(v.hasAttribute('values'))vars[n]=v.getAttribute('values').split(',').map(Number);else if(v.hasAttribute('size'))vars[n]??=[];else if(v.getAttribute('const'))vars[n]??=of(v,'expression')}
const act=t=>{for(const c of t.children){if(c.hasAttribute('condition')&&!run(c.getAttribute('condition')))continue;if(c.tagName==='VariableCommand')vars[c.getAttribute('name')]=run(c.getAttribute('expression'))}};
function tick(){const h=+$('hour').value,k=+$('kind').value,H=Math.floor(h),icon=(t,h)=>[0,1].includes(t)?t+(h<6.13||h>=17.63?'_dark':'_light'):''+t;vars.time_sys=clock();vars.hour24=H;vars.minute=Math.floor(h%1*60+.01);vars.day_of_week=+$('day').value;vars.daily_weather_type=[''+k];vars.temp_pag_path_suffix_deTpEHvv=icon(k,h).slice((''+k).length);
 vars.daily_description=[$('kind').selectedOptions[0].text];for(let i=1;i<5;i++){vars[`show_hourly_date_time_${i}_mvyBYpJN`]=(H+i)%24+':00';vars[`show_hourly_weather_type_${i}_mvyBYpJN`]=icon(k,(H+i)%24);vars[`show_hourly_temperature_${i}_mvyBYpJN`]=29-i+'°'}
 const e=[...ORDERS.slice(0,+$('orders').value),...EVENTS].slice(0,+$('count').value);vars.rear_event_count=e.length;['day','date','color','title','when','order','driver','phone','ride','host','arrives','note','more','red','green','blue'].forEach((n,i)=>vars['rear_'+n]=e.map(x=>x[i]||''));
 const d=[[],[['80%','#FFFFFF','0','buds','aptX Adaptive']],[['15%','#FFB04D','1','buds','LDAC'],['⌚ 62%','#FFFFFF','0','']],[['⌚ 9%','#FFB04D','2',''],['🔊 100%','#FFFFFF','0','']]][+$('devices').value];vars.rear_device_count=d.length;['','_color','_low','_icon','_codec'].forEach((n,i)=>vars['rear_device'+n]=d.map(x=>x[i]||''));
 for(const v of list){if(v.getAttribute('const')||v.hasAttribute('values')||v.hasAttribute('size'))continue;const n=v.getAttribute('name'),x=of(v,'expression'),old=vars[n];vars[n]=x;const t=v.querySelector('Trigger');if(t&&old!==undefined&&Math.abs(x-old)>=+v.getAttribute('threshold'))act(t)}}
// --- MAML: drawing ---
const pictures={},ready=Promise.all(Object.entries(PICTURES).map(([n,d])=>new Promise((done,no)=>{const p=pictures[n]=new Image;p.onload=done;p.onerror=()=>no(Error(n));p.src=d})));
const paint=c=>{if(c.startsWith('argb(')){const[a,...p]=c.slice(5,-1).split(',').map(run);return`rgba(${p.map(Math.trunc)},${a/255})`}c=c[0]==='#'?c:run(c);return c.length===9?'#'+c.slice(3)+c.slice(1,3):c};
function draw(x,node){for(const n of node.children){const tag=n.tagName;if(tag==='Var'||tag==='Button')continue;if(n.hasAttribute('visibility')&&!of(n,'visibility'))continue;const alpha=Math.max(0,Math.min(255,of(n,'alpha',255)))/255;if(!alpha)continue;
 if(tag==='JsCanvas'){x=layers[1].getContext('2d');continue}
 x.save();x.globalAlpha*=alpha;const X=of(n,'x'),Y=of(n,'y'),w=of(n,'w'),h=of(n,'h');
 if(tag==='Group'||tag==='Layer'){const px=of(n,'pivotX'),py=of(n,'pivotY');x.translate(X+px,Y+py);x.scale(of(n,'scaleX',1),of(n,'scaleY',1));x.translate(-px,-py);x=draw(x,n)||x}
 else if(tag==='Image'){if(n.getAttribute('srcType')){x.fillStyle='#8aa';x.beginPath();x.roundRect(X,Y,w,h,9);x.fill()}const s=n.getAttribute('srcType')?null:pictures[run(n.getAttribute('srcExp'))];if(s&&s.complete)x.drawImage(s,X-(n.getAttribute('align')==='center'?w/2:0),Y,w,h)}
 else if(tag==='Rectangle'){const shade=t=>{const s=n.querySelector(t+' LinearGradient'),g=x.createLinearGradient(X+of(s,'x'),Y+of(s,'y'),X+of(s,'x1'),Y+of(s,'y1'));for(const p of s.children)g.addColorStop(+p.getAttribute('position'),paint(p.getAttribute('color')));return g};x.beginPath();x.roundRect(X,Y,w,h,Math.min(of(n,'cornerRadiusExp'),w/2,h/2));if(n.hasAttribute('fillColor')){x.fillStyle=paint(n.getAttribute('fillColor'));x.fill()}if(n.querySelector('FillShaders')){x.fillStyle=shade('FillShaders');x.fill()}if(n.querySelector('StrokeShaders')){x.strokeStyle=shade('StrokeShaders');x.lineWidth=of(n,'weight',1);x.stroke()}if(n.hasAttribute('strokeColor')){x.strokeStyle=paint(n.getAttribute('strokeColor'));x.lineWidth=of(n,'weight',1);x.stroke()}}
 else if(tag==='Text'){const size=of(n,'size');let t=String(run(n.getAttribute('textExp'))??'');x.font=(n.getAttribute('fontFamily').includes('medium')?500:600)+' '+size+'px "Segoe UI"';x.fillStyle=paint(n.getAttribute('color'));x.textAlign=n.getAttribute('align')||'left';if(n.hasAttribute('shadowColor')){x.shadowColor=paint(n.getAttribute('shadowColor'));x.shadowBlur=+n.getAttribute('shadowRadius');x.shadowOffsetY=1}
  if(n.getAttribute('ellipsis')&&w&&x.measureText(t).width>w){while(t&&x.measureText(t+'…').width>w)t=t.slice(0,-1);t+='…'}if(n.getAttribute('name'))vars[n.getAttribute('name')+'.text_width']=x.measureText(t).width;x.fillText(t,X,Y+1.05*size)}
 else throw Error(tag);
 x.restore()}return x}
// --- the three layers: city, life, texts ---
const layers=[0,1,2].map(()=>{const c=document.createElement('canvas');c.width=W;c.height=H;$('card').append(c);return c}),data={},heard={};
const parts=(()=>{const all=[...dom.documentElement.children],i=all.findIndex(n=>n.tagName==='JsCanvas'),wrap=l=>({children:l});return[wrap(all.slice(0,i)),wrap(all.slice(i+1))]})();
const life=new Function('document','data','requestAnimationFrame','Date',LIFE.replace(/sans-serif/g,'"Segoe UI"')+';return{frame,settled,sayings:[...SAYINGS,...LOW.flat()],low:LOW,talk:TALK,shops:SHOPS,wide:t=>{font();return ctx.measureText(t).width},spoken:()=>[said,touched&&touched.who]}')({getElementById:()=>({getContext:()=>layers[1].getContext('2d'),addEventListener:(n,f)=>heard[n]=f})},data,()=>{},{now:clock});
function show(){tick();for(const c of layers)c.getContext('2d').clearRect(0,0,W,H);draw(layers[0].getContext('2d'),parts[0]);for(const v of ['sky_turn','sky_kind','sky_type','sky_now','sky_weekday','rear_open','rear_show','rear_low'])data[v]=vars[v];life.frame(clock());draw(layers[2].getContext('2d'),parts[1]);layers[2].getContext('2d').drawImage(pictures[`assets/weather/${vars.daily_weather_type[0]}${vars.temp_pag_path_suffix_deTpEHvv}.png`],944-38-Math.min(vars['rear_weather.text_width'],310)-27,23,54,54);$('label').textContent=F.formatDate('HH:mm')}
// --- touch ---
const buttons=[...dom.querySelectorAll('Button')].reverse();let pressed=null;
const inside=(b,x,y)=>x>=of(b,'x')&&x<=of(b,'x')+of(b,'w')&&y>=of(b,'y')&&y<=of(b,'y')+of(b,'h'),fire=(b,a)=>{const t=[...b.querySelectorAll('Trigger')].find(t=>t.getAttribute('action')===a);if(t)act(t)};
function touch(kind,x,y){vars.touch_x=x;vars.touch_y=y;if(kind==='down'){vars.touch_begin_x=x;vars.touch_begin_y=y;vars.touch_begin_time=clock();pressed=buttons.filter(b=>(!b.hasAttribute('visibility')||of(b,'visibility'))&&inside(b,x,y));pressed.forEach(b=>fire(b,'down'));heard.pointerdown({clientX:x,clientY:y})}
 if(kind==='move'&&pressed)heard.pointermove({clientX:x,clientY:y});if(kind==='up'&&pressed){pressed.forEach(b=>fire(b,inside(b,x,y)?'up':'cancel'));pressed=null}}
const spot=e=>{const r=$('card').getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
$('card').onpointerdown=e=>{$('card').setPointerCapture(e.pointerId);touch('down',...spot(e))};$('card').onpointermove=e=>pressed&&touch('move',...spot(e));$('card').onpointerup=e=>touch('up',...spot(e));
$('jam').onclick=()=>{$('hour').value=+$('hour').value<12?7.5:17.6;$('day').value=2;const p=clock()/1000%180;skew+=(((13-p)+180)%180)*1000};
if(!ask.has('still'))ready.then(function loop(){show();requestAnimationFrame(loop)});
</script>"""


CHECK = r"""<script>ready.then(()=>{const said=[],is=(name,ok,seen)=>{if(!ok)throw Error(name+': '+seen)};let calls=0,most=0,frames=0;
const pass=ms=>{for(let i=0;i<ms;i+=40){skew+=40;show()}},middle=()=>{const n=vars.rear_event_count;return((Math.round(vars.rear_pos)%n)+n)%n};
const tap=(x,y)=>{touch('down',x,y);pass(80);touch('up',x,y);pass(6000)},swipe=(dy,ms)=>{touch('down',600,370);for(let i=1;i<=6;i++){skew+=ms/6;touch('move',600,370+dy*i/6);show()}is('Xiaomi may not take the swipe',vars.intercept_sys_touch===1,vars.intercept_sys_touch);touch('up',600,370+dy);is('and gets the others',vars.intercept_sys_touch===0,1);pass(6000)};
try{const freeze=Date.now();Date.now=()=>freeze;$('hour').value=10;show();is('first',middle()===0,middle());
tap(600,445);is('tap below',middle()===1,middle());tap(600,475);is('tap below again',middle()===2,middle());tap(600,300);is('tap above',middle()===1,middle());tap(600,470);tap(600,384);is('tap the middle',middle()===2,middle());
pass(14000);is('back after ten seconds',vars.rear_pos===0,vars.rear_pos);swipe(70,400);is('swipe down goes round',middle()===9,middle());swipe(-140,600);is('swipe up',middle()===0,middle());
const flick=(px,ms)=>{touch('down',600,370);for(let i=1;i<7;i++){skew+=ms/6;touch('move',600,370-px*i/6);show()}touch('up',600,370-px)},turned=(...a)=>{const from=vars.rear_pos;flick(...a);pass(6000);return vars.rear_pos-from};
const far=[[60,200],[100,150],[200,100],[240,60]].map(a=>turned(...a));is('the stronger the further',far[0]===1&&far[1]===1&&far[2]>=2&&far[3]>far[2],far);is('and down as far',turned(-240,60)===-far[3],far);said[1]=' swipes turn '+far;
const from=vars.rear_pos;flick(80,100);pass(120);flick(80,100);pass(6000);is('two quick ones turn two',vars.rear_pos-from===2,vars.rear_pos-from);
flick(240,60);pass(200);touch('down',600,384);const there=vars.rear_pos;pass(200);is('a finger stops it',vars.rear_pos===there,vars.rear_pos-there);touch('up',600,384);pass(6000);is('there',Number.isInteger(vars.rear_pos)&&Math.abs(vars.rear_pos-there)<=1.5,vars.rear_pos-there);pass(14000);
for(const n of[5,3,2,1]){$('count').value=n;show();for(let i=0;i<7;i++)swipe(-140,600);is(n+' events up',n>2||middle()===n-1,middle());for(let i=0;i<9;i++)swipe(140,600);is(n+' events down',n>2||middle()===0,middle());for(let i=0;i<n;i++)is('whole',isFinite(vars['rear_away_'+i])&&Math.abs(vars['rear_away_'+i])<=Math.max(n/2,n-1),i);pass(14000)}$('count').value=10;
is('closed',vars.rear_fan===0,vars.rear_fan);const before=vars.rear_said;tap(800,60);is('open',vars.rear_fan===1,vars.rear_fan);is('no sentence for that',vars.rear_said===before,1);tap(600,200);is('closed again',vars.rear_fan===0,vars.rear_fan);tap(600,200);is('sky is sky once closed',vars.rear_fan===0&&vars.rear_said!==before,vars.rear_fan);
// orders: a touch opens them, and only them; what is left of the wheel stays where it was
$('orders').value=3;pass(14000);is('three orders',vars.rear_order_count===3,vars.rear_order_count);
const opened=()=>vars.rear_show?vars.rear_show_index:-1,quiet=vars.rear_said;touch('down',600,384);pass(80);touch('up',600,384);let top=0;for(let i=0;i<60;i++){pass(40);top=Math.max(top,vars.rear_shown)}
is('open the first',opened()===0&&vars.rear_shown===1,vars.rear_shown);is('it swells a little too far',top>1.02&&top<1.09,top);tap(600,200);is('closed by a touch on it',opened()===-1&&vars.rear_shown===0,vars.rear_shown);is('no sentence for that',vars.rear_said===quiet,1);
tap(600,460);is('open the one below',opened()===1&&middle()===1,opened());pass(14000);is('it stays',opened()===1,opened());tap(600,384);is('back at its card',opened()===-1&&middle()===1,middle());pass(14000);
tap(600,300);is('an event does not open',opened()===-1&&middle()===9,middle());pass(14000);swipe(-140,600);is('nor does a swipe',opened()===-1,opened());pass(14000);
flick(240,60);pass(200);touch('down',600,384);pass(80);touch('up',600,384);pass(3000);is('nor a finger that stops the wheel',opened()===-1,opened());pass(14000);
for(const wait of[80,300,600]){const poke=()=>{touch('down',600,384);pass(80);touch('up',600,384);pass(wait)};for(let i=0;i<6;i++){poke();is('quick touches open and close, '+wait+' ms apart',opened()===(i%2?-1:0),i)}pass(14000)}
tap(800,60);is('hours out',vars.rear_fan===1,1);tap(600,384);is('they go in for an order',opened()===0&&vars.rear_fan===0,vars.rear_fan);tap(800,60);is('and the order for them',opened()===-1&&vars.rear_fan===1,opened());tap(800,60);
for(const n of[1,2]){$('count').value=n;pass(14000);tap(600,384);is('of '+n,opened()===0,opened());tap(600,384);if(n>1){tap(600,460);is('second of two',opened()===1,opened());tap(600,384);is('back',middle()===1,middle())}}
$('count').value=10;$('orders').value=0;pass(14000);is('no orders',vars.rear_order_count===0&&vars.rear_pos===0,vars.rear_order_count);
// every hour of every kind of day; and a jam from beginning to end
for(const c of layers.slice(1,2)){const x=c.getContext('2d');for(const m of['stroke','fill','fillRect','fillText','drawImage']){const f=x[m].bind(x);x[m]=(...a)=>{calls++;if(a.some(v=>typeof v==='number'&&!isFinite(v)))throw Error(m+' '+a);f(...a)}}}
const look=()=>{calls=0;show();frames++;if(calls>most){most=calls;said[0]=$('hour').value+'h kind '+$('kind').value+' day '+$('day').value}};
for(const d of[1,2,7])for(const o of $('kind').options)for(let h=0;h<24;h+=.35){$('hour').value=h;$('kind').value=o.value;$('day').value=d;skew+=7919;look()}
for(const[h,k]of[[7.5,0],[18,9],[18,7]]){$('hour').value=h;$('kind').value=k;$('day').value=2;skew+=(180-clock()/1000%180)*1000;for(let i=0;i<70;i++){skew+=1000;look()}}
// every shop at every hour in every weather: it answers, what it does can be drawn, and the third touch gets the last sentence
const met=new Set;for(const l of[...life.sayings,...Object.values(life.talk).flat()])for(const row of l[3].split('\n'))is('fits its row',life.wide(row)<=590,row);
for(const d of[1,2])for(const o of $('kind').options)for(let h=0;h<24;h+=.75){$('hour').value=h;$('kind').value=o.value;$('day').value=d;skew+=9000;show();
for(const[x,,who]of life.settled(vars.sky_kind)){const[a,b]=life.shops[who],lines=life.talk[who].map(l=>l[3]),X=x+(a+Math.min(b,46))/2*.94;skew+=9000;
for(let n=1;n<=3;n++){touch('down',X,555);touch('up',X,555);const[said,by]=life.spoken();is('shop '+who+' at '+h,by===who&&lines.includes(said)&&(said===lines.at(-1))===(n===3),by+': '+said);skew+=700;look()}skew+=1500;look();met.add(who)}}
for(const[v,l]of[[2,0],[3,1]]){$('hour').value=12;$('kind').value=0;$('devices').value=v;show();const heard=[];for(let i=0;i<6;i++){tap(400,200);heard.push(life.low[l].some(x=>x[3]===life.spoken()[0]))}is('a low battery is told every other time',heard.filter(Boolean).length===3,heard)}$('devices').value=0;
is('all shops met',met.size===Object.keys(life.talk).length,[...met]);
document.body.textContent='@@OK '+frames+' pictures, at most '+most+' shapes ('+said[0]+')'+said[1]+'@@'}catch(e){document.body.textContent='@@FAILED '+e.message+' '+e.stack.slice(0,400)+'@@'}})</script>"""


def check(page):
    """In a browser without a window."""
    page.with_name("check.html").write_text(page.read_text("utf8").replace("if(!ask.has('still'))", "if(0)") + CHECK, "utf8")
    browser = next(b for b in card.BROWSERS if card.Path(b).exists())
    dom = subprocess.run([browser, "--headless=new", "--disable-gpu", f"--user-data-dir={card.HERE / 'out/browser'}", "--virtual-time-budget=60000",
                          "--dump-dom", page.with_name("check.html").as_uri()], capture_output=True, timeout=110).stdout.decode()
    found = re.search(r"@@(OK|FAILED) ([^@]*)@@</body>", dom)
    sys.exit(None if found and not print(*found.groups()) and found[1] == "OK" else "The check failed.")


def main():
    pictures = {}
    with zipfile.ZipFile(card.CARD) as z:
        for name in z.namelist():
            if name.startswith(("assets/city/", "assets/weather/")) and name.endswith((".webp", ".png")):
                pictures[name] = f"data:image/{name.rsplit('.')[-1]};base64," + base64.b64encode(z.read(name)).decode()
    xml = card.VARIABLES + card.SKY_VARIABLES + card.river() + card.behind_clouds() + card.before_clouds() + "<JsCanvas/>" + card.weather() + card.clock_apps_events()
    page = PAGE
    for name, value in dict(XML=xml, LIFE=(card.HERE / "life.js").read_text("utf8"), PICTURES=pictures, EVENTS=EVENTS, ORDERS=ORDERS).items():
        page = page.replace(f"__{name}__", json.dumps(value).replace("</", "<\\/"), 1)
    out = card.HERE / "out/preview.html"
    out.write_text(page, "utf8")
    print(out, round(out.stat().st_size / 1e6, 1), "MB")
    if sys.argv[1:] == ["check"]:
        check(out)


if __name__ == "__main__":
    main()
