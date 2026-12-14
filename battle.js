const colors=['#64ddff','#ff885c','#6be7a6','#eb97ff','#fff270','#48ebdf']
const names=['长星','烈隼','岩盾','夜弧','鸣雷','霜铃'],roles=['贯穿狙击','集群轰炸','震退护盾','标记猎杀','连锁眩晕','冰封前排'],period=[1.65,2.3,5.5,1.9,1.8,3.6]
const ammoNames=['穿甲弹','爆裂弹','冰霜弹','弹射弹','散射弹'],ammoColors=['#ffde64','#ff784e','#6edcff','#eb86fa','#7bff99']
const kinds=['行尸','疾行者','铁甲','巨兽','分裂者','毒囊','潜行者','小尸','自爆者','虫母','暴君']
const coats=['#82a263','#e2563a','#7894bc','#de424e','#db70df','#a2e54b','#31bfa6','#a58469','#ff912d','#bf55eb','#ec394c']
const districts=['荒废高架','毒雾港口','赤沙矿区','冷冻仓库','隔离城区','夜袭隧道']
let hazardAt=39,charge=42,ammo=-1,bullets=0,combo=0,chain=0,peak=0,warnings=[],nextAmmo=0,district=0,raid=0,skillCount=0,shake=0,loot=0
const lanes=[104,225,346],clamp=(a,l,h)=>Math.max(l,Math.min(h,a)),pick=a=>a[~~(rand()*a.length)]
function shuffled(a){for(let i=a.length-1;i>0;i--){let j=~~(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function mob(u,y,k=0){
let boss=k===3||k>=9
let h=[2,1.5,10,115,5,5,3,1,4,88,145][k]*(1+.16*(wave-1)+.055*Math.max(0,wave-3)**2)
let s=[.54,.49,.78,1.38,.63,.62,.49,.36,.57,1.25,1.4][k]
mobs.push({x:u,y,k,boss,h,max:h,s,speed:[57,113,42,31,52,44,81,106,83,27,36][k]*((wave===1?.72:1+.047*wave)),flash:0,phase:rand()*6,freeze:0,mark:0,action:1.6,armor:k===2?4:0})}
function group(){
let j=~~(rand()*3),n=6+Math.min(7,~~(wave*.75))+~~(rand()*3)
let special=[[1,1,8],[5,4,5],[2,8,2],[4,6,4],[2,5,6],[1,6,8]][district]
let style=~~(rand()*4)
for(let i=0;i<n;i++){
let u=style===0?62+(i%10)*36:style===1?76+i%2*230+~~(i/2)*12:lanes[j]+(i%5-2)*27
let y=style===0?48-~~(i/10)*40:style===1?45-~~(i/2)*29:48-~~(i/5)*39-(style===2?Math.abs(i%5-2)*17:0)
let k=rand()<Math.min(.42,.14+.026*wave)?pick(special):rand()<.12?1:0
mob(clamp(u+rand()*10,48,402),y,k)}}
function notice(s){msg=s;ttl=1.55}
const perks=[
 ['火力强化','每级增加 20% 齐射伤害','#ff9165'],
 ['快速装填','每级增加 15% 齐射频率','#ffce55'],
 ['能量回收','每级增加 30% 击杀充能','#65e6ff'],
 ['战地支援','立即增援 8 人，每级每波增援 2 人','#74e99a'],
 ['护盾再生','立即补满护盾，每级每波恢复 2 点','#b09bff'],
 ['协同作战','每级增加 25% 英雄技能频率','#ff9bb9']
]
let levels=[],offers=[]
function draft(){
 hp=Math.min(42,hp+2*levels[3])
 shield=Math.min(8,shield+2*levels[4])
 if(wave%2)return
 offers=shuffled(perks.map((_,i)=>i).filter(i=>levels[i]<3)).slice(0,3)
 if(!offers.length)return
 mode='draft';keys={};held=false;goal=x;sound(850,.2)
}
function choose(j){
 if(mode!=='draft'||offers[j]===undefined)return
 let i=offers[j];levels[i]++
 if(i===3)hp=Math.min(42,hp+8)
 if(i===4)shield=8
 mode='play';keys={};held=false;goal=x
 notice(perks[i][0]+' Lv.'+levels[i]+' · 第 '+wave+' 波')
 sound(1050,.16)
}
function cooldown(i){return period[i]/(1+.25*levels[5])}
function start(){
levels=perks.map(()=>0);offers=[]
mode='play';hazardAt=39;time=scroll=kills=shield=hit=fire=seq=ttl=combo=peak=chain=skillCount=shake=loot=0
spawn=1.25;gateAt=0;heroAt=2.5;nextAmmo=.65;hp=21;wave=1;team.fill(0);cd.fill(0);x=goal=225;keys={};held=false;mobs=[];gates=[];drums=[];shots=[];fx=[];warnings=[];order=shuffled([0,1,2]);district=0;charge=42;ammo=-1;bullets=0;raid=13
for(let i=0;i<20;i++)mob(63+(i%8)*46,125+~~(i/8)*52+rand()*25,i===5?8:0)
sound(620,.3)}
function toggle(){if(mode==='draft')return;goal=x;held=false;keys={};if(mode==='play')mode='pause';else if(mode==='pause')mode='play';else start()}
function burst(u,y,col,r){fx.push({u,y,col,r,t:.32})}
function ray(u,y,v,z,col){fx.push({u,y,v,z,col,t:.14})}
function hurt(m,n){
if(m.h<=0)return
m.h-=n*(m.mark>0?1.65:1);m.flash=.065
if(m.h>0)return
kills++;chain=1.65;combo++;peak=Math.max(peak,combo)
charge=Math.min(100,charge+(1+.3*levels[2])*(m.boss?24:(combo>=15?2:1.3)/(1+.19*(wave-1))))
burst(m.x,m.y,coats[m.k],m.boss?110:14)
if(m.k===4)for(let d of [-1,1])mob(clamp(m.x+d*19,44,406),m.y-18,7)
if(m.k===8){burst(m.x,m.y,'#ff962f',78);for(let a of mobs)if(a.h>0&&Math.hypot(a.x-m.x,a.y-m.y)<78)hurt(a,6)}
if(m.boss){hp=Math.min(42,hp+6);ammo=~~(rand()*5);bullets=48;notice('首领击破 +6 人 · '+ammoNames[ammo]);shake=.2;sound(94,.45)}
}
function pulse(){
if(mode!=='play'||charge<100)return
charge=0;shake=.24;burst(x,565,'#8afaff',530);sound(360,.48,'sawtooth')
for(let m of mobs.slice())if(m.y>40){hurt(m,m.boss?56:14);m.freeze=1.3}
warnings=[];shield=Math.min(8,shield+3);notice('脉冲清场 · 护盾 +3')}
function skill(i,extra=false){
let pool=mobs.filter(m=>m.h>0&&m.y>57)
if(!pool.length&&i!==2&&!extra)return
let u=x+[-30,30,0][i%3],power=extra?1.8:1
cd[i%3]=cooldown(i);skillCount++
if(i===0){
let target=pool.reduce((a,b)=>a&&a.h>b.h?a:b,null),slope=target?(target.x-u)/(615-target.y):0
ray(u,615,u+slope*565,50,colors[i]);for(let m of pool)if(Math.abs(m.x-u-slope*(615-m.y))<22*power)hurt(m,14*power)
}else if(i===1){
let best=0,target=pool[0]||{x:u,y:240}
for(let m of pool.slice(0,28)){let count=pool.filter(a=>(m.x-a.x)**2+(m.y-a.y)**2<72**2).length;if(count>best){best=count;target=m}}
ray(u,615,target.x,target.y,colors[i]);burst(target.x,target.y,colors[i],73*power)
for(let m of pool)if(Math.hypot(m.x-target.x,m.y-target.y)<73*power)hurt(m,6*power)
}else if(i===2){shield=Math.min(8,shield+2);ray(24,560,426,560,colors[i]);for(let m of pool)if(m.y>470-60*power){m.y-=m.boss?12:55*power;hurt(m,3*power)}
}else if(i===3){for(let m of pool.slice().sort((a,b)=>Number(b.boss)-Number(a.boss)||a.y-b.y).slice(0,Math.round(4*power))){ray(u,615,m.x,m.y,colors[i]);m.mark=3;hurt(m,3*power)}
}else if(i===4){let y=615;for(let m of pool.slice(0,Math.round(7*power))){ray(u,y,m.x,m.y,colors[i]);u=m.x;y=m.y;hurt(m,3*power);m.freeze=m.boss?.18:.72}
}else{burst(225,515,colors[i],185);for(let m of pool)if(m.y>315){m.freeze=m.boss?.44:1.55*power;m.mark=2;hurt(m,2*power)}}}
function reward(b){
for(let a of drums)if(a.pair===b.pair)a.h=0
if(b.ammo){ammo=b.i;bullets=38;loot++;notice(ammoNames[ammo]+' ×38 轮');burst(b.x,b.y,ammoColors[ammo],42)}
else{let i=b.i,j=i%3,again=team[j]===i+1;team[j]=i+1;skill(i,again);if(again)charge=Math.min(100,charge+22)
notice(names[i]+(again?' · 技能爆发 +22 能量':' 入队 · '+roles[i]));burst(b.x,b.y,colors[i],60)}
sound(980,.28)}
function drop(isAmmo){
let pair=seq++,opts=isAmmo?shuffled([0,1,2,3,4]).slice(0,2):[order[0],order[0]+3]
if(!isAmmo)order.push(order.shift())
shuffled(opts).forEach((i,j)=>drums.push({pair,i,x:j?340:110,y:56,h:isAmmo?6:10,max:isAmmo?6:10,ammo:isAmmo}))}
function shoot(){
let n=Math.min(9,Math.max(4,hp)),boost=1+Math.max(0,hp-9)*.016,a=bullets?ammo:-1
if(bullets)bullets--
if(a===4)n+=6
for(let i=0;i<n;i++)shots.push({x:x+(i-(n-1)/2)*10,y:598,v:a===4?(i-(n-1)/2)*27:0,d:boost*(1+.2*levels[0])*(i===Math.floor(n/2)?1.7:1),a,left:a===0?4:1,seen:[]})
sound(170,.07,'sawtooth',.018)}
function damage(dmg){
let absorb=Math.min(shield,dmg);shield-=absorb;hp=Math.max(0,hp-dmg+absorb);hit=.13;shake=.08;combo=0;sound(75,.16)}
function hazard(u,r,d,source){if(![74,125,175,225,275,325,376].some(p=>Math.abs(p-u)>r+8&&warnings.every(w=>Math.abs(w.x-p)>w.r+8)))return;warnings.push({x:u,r,d,source,t:1.65})}
function tick(dt){
time+=dt;scroll+=dt*85;ttl-=dt;hit-=dt;shake-=dt;if((chain-=dt)<=0)combo=0
if(time>=wave*18){wave++;district=(district+1+~~(rand()*4))%6
if(wave%3===0){let k=[3,9,10][(wave/3-1)%3];mob(225,35,k);notice('首领来袭 · '+kinds[k])}else notice('第 '+wave+' 波 · '+districts[district]);draft();if(mode==='draft')return}
let dir=(keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0)
if(dir)goal=x+dir*dt*430
goal=clamp(goal,70,380);x+=clamp(goal-x,-dt*760,dt*760)
if((spawn-=dt)<=0){group();spawn=Math.max(.55,wave===1?2:1.72-.116*wave)*(time%18>14?1.35:1)}
if(wave>2&&time>=hazardAt){
hazardAt=time+Math.max(3.7,8.5-wave*.6)
let u=x<150?100:x>300?350:225
hazard(u,76,4+Math.floor(wave/4),{h:1})
if(wave>=5)hazard(u===225?pick([87,363]):225,67,5,{h:1})
}
if(time>raid){raid+=14;for(let j=0;j<12+Math.min(wave,12);j++)mob(53+j%11*34,42-~~(j/11)*41,rand()<.3?1:7);notice('突袭 · 横排尸群')}
if(time>=gateAt){let a=rand()<.5;gates.push({y:65,n:a?[-5,2]:[2,-5],cap:a?[10,4]:[4,10],hits:[0,0],phase:time});gateAt+=8}
if(time>=heroAt&&(!drums.length||drums[0].y>185)){drop(false);heroAt=time+9}
if(time>=nextAmmo&&(!drums.length||drums[0].y>185)){drop(true);nextAmmo=time+6.6}
for(let g of gates){g.y+=dt*86;g.mid=225+Math.sin(time*1.7+g.phase)*33
if(g.y>=616){let n=g.n[+(x>=g.mid)];hp=clamp(hp+n,0,42);notice('小队人数 '+(n>=0?'+':'')+n);sound(n>0?760:95,.2)}}
if(hp<=0)return endRun()
gates=gates.filter(g=>g.y<616)
for(let b of drums)b.y+=dt*101
drums=drums.filter(b=>b.y<598&&b.h>0)
if((fire-=dt)<=0){shoot();fire+=.128/(1+.15*levels[1])}
for(let p of shots){
let last=p.y;p.y-=dt*690;p.x+=p.v*dt
for(let g of gates)if(last>g.y-dt*86&&p.y<=g.y){let j=+(p.x>=g.mid);if(++g.hits[j]%18===0)g.n[j]=Math.min(g.cap[j],g.n[j]+1)}
let b=drums.find(b=>b.h>0&&Math.abs(p.x-b.x)<36&&Math.abs(p.y-b.y)<28)
if(b){if(--b.h===0)reward(b);p.y=-99;continue}
let m=mobs.find(m=>m.h>0&&Math.abs(m.y-p.y)<32*m.s+5&&Math.abs(m.x-p.x)<22*m.s+4&&!p.seen.includes(m))
if(!m)continue
if(m.armor>0&&p.a!==0){m.armor--;p.y=-99;continue}
if(p.a===2){m.freeze=m.boss?.1:1.3;m.mark=1.8}
hurt(m,p.d*(p.a===0?1.6:1))
if(p.a===1){burst(m.x,m.y,ammoColors[1],40);for(let a of mobs)if(a!==m&&(a.x-m.x)**2+(a.y-m.y)**2<1600)hurt(a,1.5)}
if(p.a===3){let a=mobs.find(a=>a.h>0&&a!==m&&Math.abs(a.y-m.y)<120);if(a){ray(m.x,m.y,a.x,a.y,ammoColors[3]);hurt(a,2)}}
p.seen.push(m);if(--p.left<=0)p.y=-99}
shots=shots.filter(p=>p.y>36&&p.x>28&&p.x<422)
team.forEach((on,j)=>{if(on&&(cd[j]-=dt)<=0)skill(on-1)})
for(let m of mobs){if(m.h<=0)continue;m.flash-=dt;m.freeze-=dt;m.mark-=dt
if(m.freeze>0)continue
m.y+=dt*m.speed;m.x=clamp(m.x+Math.sin(time*3+m.phase)*dt*(m.k===6?190:8),46,404)
if(m.y>100&&(m.action-=dt)<=0){
m.action=3.4
if(m.k===5&&warnings.length<2)hazard(x,48,3,m)
if(m.k===3)hazard(x,95,6,m)
if(m.k===9)for(let i=-2;i<=2;i++)mob(clamp(m.x+31*i,45,405),m.y,7)
if(m.k===10){hazard(120,76,5,m);hazard(330,76,5,m);m.x=pick(lanes)}}
if(m.y>=600){damage([1,1,3,14,2,2,1,1,4,12,16][m.k]);m.h=0}}
warnings=warnings.filter(w=>{if(w.source.h<=0)return false;if((w.t-=dt)>0)return true;burst(w.x,595,red,w.r);if(Math.abs(x-w.x)<w.r)damage(w.d);return false})
mobs=mobs.filter(m=>m.h>0).sort((a,b)=>b.y-a.y);fx=fx.filter(p=>(p.t-=dt)>0).slice(-100)
if(hp<=0)endRun()}
function endRun(){mode='dead';held=false;best=Math.max(best,kills);try{localStorage.lastStand=best}catch{}sound(135,.6)}
