const colors=['#64ddff','#ff885c','#6be7a6','#eb97ff','#fff270','#48ebdf']
const names=['长星','烈隼','岩盾','夜弧','鸣雷','霜铃'],roles=['贯穿狙击','集群轰炸','震退护盾','标记猎杀','连锁眩晕','冰封前排'],period=[1.65,2.3,5.5,1.9,1.8,3.6]
const ammoNames=['穿甲弹','爆裂弹','冰霜弹','弹射弹','散射弹'],ammoColors=['#ffde64','#ff784e','#6edcff','#eb86fa','#7bff99']
const kinds=['行尸','疾行者','铁甲','巨兽','分裂者','毒囊','潜行者','小尸','自爆者','虫母','暴君','复苏者','突袭者']
const coats=['#82a263','#e2563a','#7894bc','#de424e','#db70df','#a2e54b','#31bfa6','#a58469','#ff912d','#bf55eb','#ec394c','#5bffab','#ffc645']
const districts=['荒废高架','毒雾港口','赤沙矿区','冷冻仓库','隔离城区','夜袭隧道']
let hazardAt=39,charge=42,ammo=-1,bullets=0,combo=0,chain=0,peak=0,warnings=[],nextAmmo=0,district=0,raid=0,skillCount=0,shake=0,loot=0
const lanes=[104,225,346],clamp=(a,l,h)=>Math.max(l,Math.min(h,a)),pick=a=>a[~~(rand()*a.length)]
function shuffled(a){for(let i=a.length-1;i>0;i--){let j=~~(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}

// Gate entries: effect, starting value, ceiling, hits per step.
const MAX_TEAM=99
const routes=[
 [['兵力',3,8,24],['兵力',-3,16,15]],
 [['护盾',1,8,30],['狂热',2,12,24]],
 [['脉冲',10,100,15],['僚机',2,15,20]],
 [['增幅',-10,80,15],['护盾',2,8,35]],
 [['狂热',1,14,23],['脉冲',15,100,17]],
 [['僚机',3,16,21],['护盾',1,8,25]]
]
const tones={兵力:'#60daff',护盾:'#85ffd1',增幅:'#f5bcff',脉冲:'#75ecff',狂热:'#ffbb52',僚机:'#b7a2ff'}
let route=0,rush=0,drone=0,droneCD=0,stars=Array(6).fill(0),maxWave=1,gateCount=0,mutation=0
const events=['常规推进','铁甲围城','疾行尸潮','孢子复苏','爆破狂潮']
try{maxWave=+localStorage.roadWave||1}catch{}
function newGate(){
 const sides=shuffled(routes[route++%routes.length].map(([type,n,cap,step])=>({type,n,cap,step,hits:0})))
 gates.push({y:65,mid:225,sides,phase:time})
}
function raise(s){
 if(s.n>=s.cap)return
 if(++s.hits>=s.step){
  s.n=Math.min(s.cap,s.n+(['增幅','脉冲'].includes(s.type)?5:1))
  s.hits=0
 }
}
function label(s){
 return s.type+(s.n>=0?'+':'')+s.n+(['增幅','脉冲'].includes(s.type)?'%':['狂热','僚机'].includes(s.type)?'秒':'')
}
function passGate(s){
 let {type,n}=s,info=label(s)
 gateCount++
 if(type==='兵力'||type==='增幅'){
  const add=type==='兵力'?n:Math.sign(n)*Math.ceil(hp*Math.abs(n)/100)
  let over=Math.max(0,hp+add-MAX_TEAM)
  hp=clamp(hp+add,0,MAX_TEAM)
  if(over){rush+=over*.35;info='超员 '+over+' 人 · 狂热 +'+(over*.35).toFixed(1)+'秒'}
 }else if(type==='护盾')shield=Math.min(8,shield+n)
 else if(type==='脉冲')charge=Math.min(100,charge+n)
 else if(type==='狂热')rush+=n
 else drone+=n
 notice(info);burst(x,603,tones[type],76);sound(n>0?760:95,.2)
}
function support(dt){
 if(echoes&&(echoTime-=dt)<=0){echoes--;echoTime=.65;pulseWave(true)}
 rush=Math.max(0,rush-dt);drone=Math.max(0,drone-dt)
 if(drone>0&&(droneCD-=dt)<=0){
  let target=mobs.find(m=>m.h>0&&m.y>85)
  if(target){droneCD=.42;ray(x+54,576,target.x,target.y,tones.僚机);hurt(target,7+wave*1.5)}
 }
}

// After wave 12 keep the curve continuous and slow its acceleration.
function vitality(w){
 let a=Math.min(w,12),d=Math.max(w-12,0)
 return 1+.16*(a-1)+.055*Math.max(0,a-3)**2+.9*d+.033*d*d
}
const castAt=Array(6).fill(-10)
let reserves=[null,null,null],medic=0,aidAt=6,aidTick=0,grace=0,pressure=0,reliefs=0
function fieldSupport(dt){
 grace=Math.max(0,grace-dt);pressure=Math.max(0,pressure-15*dt)
 if(medic>0){
  medic=Math.max(0,medic-dt)
  if((aidTick-=dt)<=0&&medic>0){
   aidTick+=2;hp=Math.min(MAX_TEAM,hp+5);burst(x,638,'#68ffb7',52)
  }
 }
 reserves.forEach((r,j)=>{
  if(!r)return
  if((r.left-=dt)<=0){reserves[j]=null;return}
  if((r.wait-=dt)<=0)skill(r.i,false,r)
 })
}
function rescue(){
 if(hp>18||wave<aidAt)return
 aidAt=wave+5;medic=10;aidTick=1;grace=2;reliefs++
 hp=Math.min(MAX_TEAM,hp+10);charge=100;shield=8;cd.fill(0)
 for(let m of mobs)if(m.h>0&&m.y>415){m.y-=m.boss?25:105;m.freeze=Math.max(m.freeze,1.5)}
 notice('白昼驻场 · 满能量，立即释放脉冲！');sound(720,.35)
}
function mob(u,y,k=0){
let boss=k===3||(k===9||k===10)
let h=[2,1.5,10,115,5,5,3,1,4,88,145,7,4][k]*vitality(wave)
let s=[.54,.49,.78,1.38,.63,.62,.49,.36,.57,1.25,1.4,.74,.63][k]
mobs.push({x:u,y,k,boss,h,max:h,s,speed:[57,113,42,31,52,44,81,106,83,27,36,39,67][k]*((wave===1?.72:1+.047*Math.min(15,wave)+.012*Math.max(0,Math.min(30,wave)-15))),flash:0,phase:rand()*6,freeze:0,mark:0,action:1.6,armor:k===2?4:0})}
function group(){
let j=~~(rand()*3),n=6+Math.min(7,~~(wave*.75))+~~(rand()*3)
let special=[[1,1,8],[5,4,5],[2,8,2],[4,6,4],[2,5,6],[1,6,8]][district]
let style=~~(rand()*4)
for(let i=0;i<n;i++){
let u=style===0?62+(i%10)*36:style===1?76+i%2*230+~~(i/2)*12:lanes[j]+(i%5-2)*27
let y=style===0?48-~~(i/10)*40:style===1?45-~~(i/2)*29:48-~~(i/5)*39-(style===2?Math.abs(i%5-2)*17:0)
let k=rand()<Math.min(.42,.14+.026*wave)?pick(special):rand()<.12?1:0
if(i===0&&wave>=2)k=wave%2?12:11
else if(mutation&&rand()<.21)k=[0,2,1,11,8][mutation]
mob(clamp(u+rand()*10,48,402),y,k)}}
function notice(s){msg=s;ttl=1.55}
const perks=[
 ['火力强化','每级增加 20% 齐射伤害','#ff9165'],
 ['快速装填','每级增加 15% 齐射频率','#ffce55'],
 ['能量回收','每级增加 30% 击杀充能','#65e6ff'],
 ['战地支援','立即增援 8 人，每级每波增援 2 人','#74e99a'],
 ['护盾再生','立即补满护盾，每级每波恢复 2 点','#b09bff'],
 ['协同作战','每级增加 25% 英雄技能频率','#ff9bb9'],
 ['极限突破','齐射伤害再增加 15% · 可重复','#ff9663'],['空中支援','获得 18 秒自动追击僚机','#cdbaff'],['全队狂热','获得 16 秒加速齐射','#ffce55'],
 ['脉冲过载','每级提升 50% 脉冲伤害','#ffab62'],
 ['极寒脉冲','每级延长 0.6 秒冻结时间','#77ecff'],
 ['脉冲回响','每级追加一次 40% 威力的余波','#d39bff'],
 ['脉冲超频','充满能量，脉冲伤害本局 +25%','#69dbff'],['紧急集结','增援 25 人并立即补满护盾','#89e8b0'],['英雄集结','全员技能立即就绪，补给 30 能量','#ffafdf']
]
let levels=[],offers=[]
const links=['每第 5 轮穿透','脉冲补满护盾','技能冻结前排']
const buddies=[1,0,4,5,2,3]
function linked(i){return levels[i]>0&&levels[buddies[i]]>0}
let volley=0
let rerolls=1,echoes=0,echoTime=0,casts=0
function pulseRank(){return (levels[9]||0)+(levels[10]||0)+(levels[11]||0)}
function deal(exclude=[]){
 const pool=shuffled([0,1,2,3,4,5,9,10,11].filter(i=>levels[i]<3))
 const fresh=pool.filter(i=>!exclude.includes(i))
 const bonus=shuffled([6,7,8,12,13,14].filter(i=>!exclude.includes(i)))
 const cards=fresh.slice(0,3)
 if(wave%4===2&&!exclude.length){
  const pulseCard=fresh.find(i=>i>=9)
  if(pulseCard!==undefined&&!cards.includes(pulseCard))cards[2]=pulseCard
  if(wave===2)cards.splice(0,3,pulseCard,...fresh.filter(i=>i<6).slice(0,2))
 }
 if(cards.length<3)cards.push(...bonus.slice(0,3-cards.length))
 return shuffled(cards)
}
function refreshCards(){
 if(mode!=='draft'||!rerolls)return
 let next=deal(offers)
 if(!next.some(i=>!offers.includes(i)))return
 offers=next;rerolls--;sound(580,.12);draw()
}
function draft(){
 hp=Math.min(MAX_TEAM,hp+2*levels[3])
 shield=Math.min(8,shield+2*levels[4])
 if(wave%2)return
 offers=deal()
 mode='draft';keys={};held=false;goal=x;sound(850,.2)
}
function choose(j){
 if(mode!=='draft'||offers[j]===undefined)return
 let i=offers[j];levels[i]++
 if(i===12)charge=100
 if(i===13){hp=Math.min(MAX_TEAM,hp+25);shield=8}
 if(i===14){cd.fill(0);charge=Math.min(100,charge+30)}
 if(i>=9&&i<=11&&pulseRank()===5){charge=100;notice('脉冲觉醒 · 满能量 · 破甲易伤');sound(1040,.3);mode='play';keys={};held=false;goal=x;return}
 if(i===7)drone+=18
 if(i===8)rush+=16
 if(i===3)hp=Math.min(MAX_TEAM,hp+8)
 if(i===4)shield=8
 mode='play';keys={};held=false;goal=x
 notice(i<6&&levels[i]===1&&linked(i)?'联动 · '+links[i<2?0:i===2||i===4?1:2]:perks[i][0]+' Lv.'+levels[i]+' · 第 '+wave+' 波')
 sound(1050,.16)
}
function cooldown(i){return period[i]/(1.06+.25*levels[5]+.15*Math.max(0,stars[i]-1))}
function start(){
castAt.fill(-10);reserves.fill(null);medic=aidTick=grace=pressure=reliefs=0;aidAt=6
rerolls=1;echoes=echoTime=casts=0;volley=route=rush=drone=droneCD=gateCount=mutation=0;stars.fill(0)
levels=perks.map(()=>0);offers=[]
mode='play';hazardAt=39;time=scroll=kills=shield=hit=fire=seq=ttl=combo=peak=chain=skillCount=shake=loot=0
spawn=1.25;gateAt=0;heroAt=4.9;nextAmmo=2.4;hp=21;wave=1;team.fill(0);cd.fill(0);x=goal=225;keys={};held=false;mobs=[];gates=[];drums=[];shots=[];fx=[];warnings=[];order=shuffled([0,1,2]);district=0;charge=42;ammo=-1;bullets=0;raid=13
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
if(m.boss){rerolls++;hp=Math.min(MAX_TEAM,hp+6);ammo=~~(rand()*5);bullets=48;notice('首领 +6人 · 换卡 +1 · '+ammoNames[ammo]);shake=.2;sound(94,.45)}
}
function pulseWave(echo){
 const awake=pulseRank()>=5
 const power=(1+.5*levels[9]+.25*levels[12])*(echo?.4:1)
 burst(x,565,echo?'#cf9eff':awake?'#ffcd58':'#8afaff',530)
 for(let m of mobs.slice())if(m.y>40&&m.h>0){
  if(awake){m.armor=0;m.mark=Math.max(m.mark,3)}
  hurt(m,(m.boss?56:14)*power)
  m.freeze=Math.max(m.freeze,echo?.38:1.3+.6*levels[10])
 }
 if(echo)sound(490,.13)
}
function pulse(){
 if(mode!=='play'||charge<100)return
 charge=0;casts++;shake=.24;sound(360,.48,'sawtooth')
 echoes+=levels[11];echoTime=.65;pulseWave(false)
 warnings=[];shield=linked(2)?8:Math.min(8,shield+3)
 notice((pulseRank()>=5?'觉醒 · 破甲易伤':'脉冲冻结')+(echoes?' · 余波 ×'+echoes:'')+(linked(2)?' · 满盾':' · 护盾 +3'))
}
function skill(i,extra=false,reserve=null){
let pool=mobs.filter(m=>m.h>0&&m.y>57)
if(!pool.length&&i!==2&&!extra)return
let u=reserve?[41,409,225][i%3]:x+[-30,30,0][i%3],power=(extra?1.8:1)*(1+.35*(stars[i]-1))
const elite=stars[i]===3
const scale=1+Math.max(0,wave-5)*.047
function hitSkill(m,base){
 hurt(m,base*power*scale*(reserve?.65:1)*(m.boss?1.65:1))
}
if(reserve)reserve.wait=cooldown(i)*1.3
else cd[i%3]=cooldown(i)
castAt[i]=time;skillCount++;burst(u,615,colors[i],reserve?28:39)
if(!reserve&&linked(3))for(let m of pool)if(m.y>440)m.freeze=Math.max(m.freeze,m.boss?.09:.23)
if(i===0){
let target=pool.reduce((a,b)=>a&&a.h>b.h?a:b,null),slope=target?(target.x-u)/(615-target.y):0
ray(u,615,u+slope*565,50,colors[i]);for(let m of pool)if(Math.abs(m.x-u-slope*(615-m.y))<22*power){if(elite)m.armor=0;hitSkill(m,18)}
}else if(i===1){
let best=0,target=pool[0]||{x:u,y:240}
for(let m of pool.slice(0,28)){let count=pool.filter(a=>(m.x-a.x)**2+(m.y-a.y)**2<72**2).length;if(count>best){best=count;target=m}}
ray(u,615,target.x,target.y,colors[i]);burst(target.x,target.y,colors[i],73*power)
for(let m of pool)if(Math.hypot(m.x-target.x,m.y-target.y)<73*power){hitSkill(m,8);if(elite)m.freeze=Math.max(m.freeze,.4)}
}else if(i===2){shield=Math.min(8,shield+1+stars[i]);ray(24,560,426,560,colors[i]);for(let m of pool)if(m.y>470-60*power){m.y-=(m.boss?16:47*power)/(1+(m.pushes||0)*.7);m.pushes=(m.pushes||0)+1;if(elite)m.mark=Math.max(m.mark,2);hitSkill(m,5)}
}else if(i===3){for(let m of pool.slice().sort((a,b)=>Number(b.boss)-Number(a.boss)||b.y-a.y).slice(0,Math.round(4*power))){ray(u,615,m.x,m.y,colors[i]);m.mark=3;hitSkill(m,6);if(elite&&m.h>0&&!m.boss&&m.h<m.max*.28)hurt(m,m.h)}
}else if(i===4){let y=615;for(let m of pool.slice(0,Math.round(7*power))){ray(u,y,m.x,m.y,colors[i]);u=m.x;y=m.y;hitSkill(m,5);m.freeze=Math.max(m.freeze,m.boss?.22:elite?1.05:.78)}
}else{burst(225,515,colors[i],185);for(let m of pool)if(m.y>315){m.freeze=Math.max(m.freeze,m.boss?.45:Math.min(1.85,1.3*power));m.mark=elite?4:2;hitSkill(m,4)}}}
function reward(b){
for(let a of drums)if(a.pair===b.pair)a.h=0
if(b.ammo){ammo=b.i;bullets=38;loot++;notice(ammoNames[ammo]+' ×38 轮');burst(b.x,b.y,ammoColors[ammo],42)}
else{let i=b.i,j=i%3,again=stars[i]>0;stars[i]=Math.min(3,stars[i]+1);let old=team[j]-1
if(old>=0&&old!==i)reserves[j]={i:old,left:14,wait:.45}
team[j]=i+1;skill(i,again);if(again)charge=Math.min(100,charge+22)
notice(old>=0&&old!==i?names[i]+' '+stars[i]+'★ · '+names[old]+' 驻场 14 秒':names[i]+(again?' '+stars[i]+'星 · 爆发 +22 能量':' 入队 · '+roles[i]));burst(b.x,b.y,colors[i],60)}
sound(980,.28)}
function drop(isAmmo){
let pair=seq++,opts=isAmmo?shuffled([0,1,2,3,4]).slice(0,2):[order[0],order[0]+3]
if(!isAmmo)order.push(order.shift())
shuffled(opts).forEach((i,j)=>drums.push({pair,i,x:j?340:110,y:56,h:isAmmo?6:10,max:isAmmo?6:10,ammo:isAmmo}))}
function shoot(){
volley++;let pierce=linked(0)&&volley%5===0
let n=Math.min(12,Math.max(4,5+Math.floor(hp/5)))+Math.floor(hp/30),boost=1+Math.max(0,hp-9)*.012,a=bullets?ammo:-1
if(bullets)bullets--
if(a===4)n+=6
for(let i=0;i<n;i++)shots.push({x:x+(i-(n-1)/2)*10,y:598,v:a===4?(i-(n-1)/2)*27:0,d:boost*(1+.2*levels[0]+.15*levels[6])*(i===Math.floor(n/2)?1.7:1),a,pierce,left:(a===0?4:1)+(pierce?2:0),seen:[]})
sound(170,.07,'sawtooth',.018)}
function damage(dmg,breach=false){
if(grace>0)return
// Limit clustered breaches only. Telegraph attacks still deal full damage.
if(breach&&wave>=6){
 const allowed=Math.max(0,18-Math.floor(pressure))
 dmg=Math.min(dmg,allowed)
 if(!dmg)return
 pressure+=dmg
}
let absorb=Math.min(shield,dmg);shield-=absorb;hp=Math.max(0,hp-dmg+absorb);hit=.13;shake=.08;combo=0;sound(75,.16);rescue()}
function hazard(u,r,d,source){if(![74,125,175,225,275,325,376].some(p=>Math.abs(p-u)>r+8&&warnings.every(w=>Math.abs(w.x-p)>w.r+8)))return;warnings.push({x:u,r,d,source,t:1.65})}
function tick(dt){
time+=dt;fieldSupport(dt);support(dt);scroll+=dt*85;ttl-=dt;hit-=dt;shake-=dt;if((chain-=dt)<=0)combo=0
if(time>=wave*18){wave++;mutation=wave%3===0?0:1+~~(rand()*4)
if(wave>maxWave){maxWave=wave;try{localStorage.roadWave=wave}catch{}}
district=(district+1+~~(rand()*4))%6
if(wave%3===0){let k=[3,9,10][(wave/3-1)%3];mob(225,35,k);notice('首领来袭 · '+kinds[k])}else notice('第 '+wave+' 波 · '+events[mutation]);draft();if(mode==='draft')return}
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
if(time>=gateAt){newGate();gateAt+=7.4}
if(time>=heroAt){drop(false);heroAt+=7.4}
if(time>=nextAmmo){drop(true);nextAmmo+=7.4}
for(let g of gates){g.y+=dt*86;g.mid=225+Math.sin(time*1.7+g.phase)*33
if(g.y>=616)passGate(g.sides[+(x>=g.mid)])}
if(hp<=0)return endRun()
gates=gates.filter(g=>g.y<616)
for(let b of drums)b.y+=dt*86
drums=drums.filter(b=>b.y<598&&b.h>0)
if((fire-=dt)<=0){shoot();fire+=(rush>0?.086:.128)/(1+.15*levels[1])}
for(let p of shots){
let last=p.y;p.y-=dt*690;p.x+=p.v*dt
for(let g of gates)if(last>g.y-dt*86&&p.y<=g.y){raise(g.sides[+(p.x>=g.mid)])}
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
if(m.freeze>0){
 m.frozenFor=(m.frozenFor||0)+dt
 if(m.frozenFor<(m.boss?2.5:4))continue
 // Repeated freezes become a slow so enemies cannot be stalled indefinitely.
 m.y+=dt*m.speed*.32
 if(m.y<600)continue
}
if(m.y<600&&m.dash>0){m.dash-=dt;if(m.dash>.4)continue}
m.y+=dt*m.speed*(m.dash>0?4:1);m.x=clamp(m.x+Math.sin(time*3+m.phase)*dt*(m.k===6?190:8),46,404)
if(m.y<600&&m.y>100&&(m.action-=dt)<=0){
m.action=3.4
if(m.k===11){
 for(let a of mobs)if(a!==m&&!a.boss&&a.h>0&&a.h<a.max&&(a.x-m.x)**2+(a.y-m.y)**2<110**2){
  if(time<(a.healAt||0))continue;a.healAt=time+2;a.h=Math.min(a.max,a.h+a.max*.16);ray(m.x,m.y,a.x,a.y,coats[11])
 }
 burst(m.x,m.y,coats[11],110)
}
if(m.k===12){m.action=2.8;m.dash=.95}
if(m.k===5&&warnings.length<2)hazard(x,48,3,m)
if(m.k===3)hazard(x,95,6,m)
if(m.k===9)for(let i=-2;i<=2;i++)mob(clamp(m.x+31*i,45,405),m.y,7)
if(m.k===10){hazard(120,76,5,m);hazard(330,76,5,m);m.x=pick(lanes)}}
if(m.y>=600){damage([1,1,3,14,2,2,1,1,4,12,16,2,3][m.k],true);m.h=0}}
warnings=warnings.filter(w=>{if(w.source.h<=0)return false;if((w.t-=dt)>0)return true;burst(w.x,595,red,w.r);if(Math.abs(x-w.x)<w.r)damage(w.d);return false})
mobs=mobs.filter(m=>m.h>0).sort((a,b)=>b.y-a.y);fx=fx.filter(p=>(p.t-=dt)>0).slice(-100)
if(hp<=0)endRun()}
function endRun(){mode='dead';held=false;best=Math.max(best,kills);try{localStorage.lastStand=best}catch{}sound(135,.6)}
