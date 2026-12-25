const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const canvas=$('#gameCanvas'),ctx=canvas.getContext('2d');
let W,H,dpr=1,last=0,running=false,paused=false;
const state={name:'Ren',hero:'Ren',level:1,xp:0,hp:100,stamina:100,ult:35,x:0,y:0,dir:0,food:3,water:5,wood:4,ore:2,herbs:2,fish:0,day:0,mission:0,kills:0,fragments:0,base:false,slots:[null,null,null]};
const heroes=[
 {name:'Ren',role:'Espadachim',element:'Fogo',c:'#ef8e55',level:1,hp:100,ult:35},
 {name:'Yuna',role:'Arqueira',element:'Gelo',c:'#65bfe3',level:1,hp:92,ult:20},
 {name:'Mira',role:'Maga',element:'Água',c:'#4fa3e8',level:1,hp:78,ult:10},
 {name:'Kael',role:'Lanceiro',element:'Raio',c:'#d4b84b',level:1,hp:105,ult:15}
];
let currentHero=0, enemies=[], items=[], particles=[], keys={};
const saveKey='lumina-save-v1';

function resize(){dpr=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=W*dpr;canvas.height=H*dpr;canvas.style.width=W+'px';canvas.style.height=H+'px';ctx.setTransform(dpr,0,0,dpr,0,0)}addEventListener('resize',resize);resize();

setTimeout(()=>{ $('#splash').classList.remove('active'); $('#titleScreen').classList.add('active') },2000);

$$('.menu-btn').forEach(b=>b.onclick=()=>menuAction(b.dataset.action));
function menuAction(a){
 if(a==='new'){$('#creator').classList.add('active');return}
 if(a==='continue'||a==='load') loadGame();
 if(a==='characters')openPanel('<h2>Equipe atual</h2><div class="grid-list">'+heroes.map(h=>`<div class="card-item"><b>${h.name}</b><br>${h.role} · ${h.element}<br>Lv. ${h.level}<br><small>${h.hp} vida</small></div>`).join('')+'</div>');
 if(a==='settings')openSettings();
 if(a==='credits')openPanel('<h2>Créditos</h2><p>Direção e desenvolvimento — Lumina Studio</p><p>Arte, narrativa, sistemas e áudio — produção procedural original.</p><p>Esta vertical slice funciona offline no navegador.</p>');
}
$$('.twin').forEach(t=>t.onclick=()=>{$$('.twin').forEach(x=>x.classList.remove('selected'));t.classList.add('selected');state.hero=t.dataset.character;state.name=state.hero;$('#playerName').value=state.hero});
$('#playerName').oninput=e=>state.name=e.target.value||state.hero;
$('#startGame').onclick=()=>startGame(true);

function startGame(newGame){
 $('#creator').classList.remove('active');$('#titleScreen').classList.remove('active');$('#hud').classList.add('active');running=true;paused=false;
 state.name=$('#playerName').value.trim()||state.hero; $('#hudName').textContent=state.name;
 if(newGame){state.x=0;state.y=0;state.level=1;state.hp=100;state.mission=0;state.kills=0;setupWorld()}
 buildTeam();saveGame();requestAnimationFrame(loop);
}

function setupWorld(){
 enemies=[];items=[];
 for(let i=0;i<10;i++){const a=i*.9;enemies.push({x:Math.cos(a)*(180+i*12),y:Math.sin(a)*(130+i*9),hp:28+i%3*8,max:28+i%3*8,type:i===9?'lobo':'slime',dead:false})}
 const pts=[[-190,-80,'madeira'],[210,-40,'fruta'],[-50,210,'erva'],[260,180,'minério'],[150,-220,'fruta'],[-230,190,'erva']];pts.forEach(p=>items.push({x:p[0],y:p[1],type:p[2]}));
}

function buildTeam(){
 $('#team').innerHTML=heroes.map((h,i)=>`<div class="hero-card ${i===currentHero?'active':''}" data-index="${i}"><div class="face" style="--c:${h.c}">${h.name[0]}</div><b>${h.name}</b><span>${h.element}</span><i style="width:${h.hp}%"></i><em>Lv.${h.level}</em></div>`).join('');
 $$('.hero-card').forEach(c=>c.onclick=()=>switchHero(+c.dataset.index));
}
function switchHero(i){if(i===currentHero)return;currentHero=i;state.hero=heroes[i].name;state.hp=Math.min(state.hp,heroes[i].hp);$('#hudName').textContent=state.name===heroes[0].name||state.name===heroes[1].name?heroes[i].name:state.name+' · '+heroes[i].name;buildTeam();toast(heroes[i].name+' entrou em combate');burst(state.x,state.y,heroes[i].c,30)}

function saveGame(slot=0){try{state.x=Math.round(state.x);state.y=Math.round(state.y);localStorage.setItem(slot?`lumina-slot-${slot}`:saveKey,JSON.stringify({state,heroes,currentHero}));toast('Progresso salvo')}catch(e){toast('Não foi possível salvar')}}
function loadGame(){try{let raw=localStorage.getItem(saveKey)||localStorage.getItem('lumina-slot-1');if(!raw){toast('Nenhum save encontrado');return}let s=JSON.parse(raw);Object.assign(state,s.state);currentHero=s.currentHero||0;setupWorld();if(s.heroes)s.heroes.forEach((h,i)=>Object.assign(heroes[i],h));$('#playerName').value=state.name;startGame(false);toast('Aventura carregada')}catch(e){toast('Save inválido')}}

function openPanel(html){$('#panelContent').innerHTML=html;$('#panelModal').classList.add('active');paused=true}
$('.close').onclick=()=>{$('#panelModal').classList.remove('active');paused=false};
function openSettings(){openPanel(`<h2>Configurações</h2><p>Qualidade gráfica</p><select id="quality"><option>Baixo</option><option>Médio</option><option selected>Alto</option><option>Ultra</option></select><p><label>Vibração <input id="vibrate" type="checkbox" checked></label></p><p><label>Legendas <input type="checkbox" checked></label></p><p>Toque, teclado e joystick habilitados.</p>`)}

$('#pauseBtn').onclick=()=>{paused=!paused;$('#pause').classList.toggle('active',paused)};$('#resumeBtn').onclick=()=>{paused=false;$('#pause').classList.remove('active')};
$$('[data-pause]').forEach(b=>b.onclick=()=>{const a=b.dataset.pause;if(a==='map')openMap();if(a==='bag')openBag();if(a==='team')openTeam();if(a==='missions')openMissions();if(a==='craft')openCraft();if(a==='settings')openSettings()});

function openMap(){openPanel(`<h2>Mapa de Lumina</h2><div style="height:330px;border-radius:16px;background:linear-gradient(135deg,#79c98d,#6ed5ef 35%,#f0d28a 55%,#d89bd7 75%,#6c80a4);position:relative;color:white"><b style="position:absolute;left:12%;top:25%">Vale Verdejante</b><b style="position:absolute;left:55%;top:18%">Sakura</b><b style="position:absolute;right:8%;top:45%">Deserto</b><b style="position:absolute;left:42%;bottom:18%">Cidade Celeste</b><span style="position:absolute;left:${50+state.x/8}%`;openPanel(`<h2>Mapa de Lumina</h2><div style="height:330px;border-radius:16px;background:linear-gradient(135deg,#79c98d,#6ed5ef 35%,#f0d28a 55%,#d89bd7 75%,#6c80a4);position:relative;color:white"><b style="position:absolute;left:12%;top:25%">Vale Verdejante</b><b style="position:absolute;left:55%;top:18%">Sakura</b><b style="position:absolute;right:8%;top:45%">Deserto</b><b style="position:absolute;left:42%;bottom:18%">Cidade Celeste</b><span style="position:absolute;left:${50+state.x/8}%;top:${50+state.y/8}%;font-size:28px">◆</span></div>`)}
function openBag(){openPanel(`<h2>Mochila</h2><div class="grid-list"><div class="card-item"><b>Frutas</b><br>${state.food}</div><div class="card-item"><b>Água</b><br>${state.water}</div><div class="card-item"><b>Madeira</b><br>${state.wood}</div><div class="card-item"><b>Minério</b><br>${state.ore}</div><div class="card-item"><b>Ervas</b><br>${state.herbs}</div><div class="card-item"><b>Peixe</b><br>${state.fish}</div></div>`)}
function openTeam(){openPanel('<h2>Equipe de viagem</h2><div class="grid-list">'+heroes.map((h,i)=>`<div class="card-item"><b>${h.name}</b><br>${h.role} · ${h.element}<br>Lv. ${h.level}<br><button onclick="switchHero(${i});document.querySelector('.close').click()">Selecionar</button></div>`).join('')+'</div>')}
function openMissions(){openPanel(`<h2>Diário de missões</h2><div class="quest-row"><b>Fragmento do Vale</b><br>Derrote os 10 inimigos do vale · ${state.kills}/10</div><div class="quest-row"><b>Eco de Sakura</b><br>${state.mission>=1?'Santuário ativado':'Restaurar o santuário após derrotar os inimigos'}</div><div class="quest-row"><b>Caçador de Tesouros</b><br>Recoleta restante: ${items.length} itens</div>`)}
function openCraft(){openPanel(`<h2>Cozinha & Forja</h2><div class="grid-list"><div class="card-item"><b>Fruta assada</b><br>Recupera 25 vida<button onclick="cook()">Cozinhar</button></div><div class="card-item"><b>Poção de erva</b><br>Recupera stamina<button onclick="brew()">Preparar</button></div><div class="card-item"><b>Tenda simples</b><br>4 madeira<button onclick="buildBase()">Construir</button></div></div>`)}
function cook(){if(state.food>0){state.food--;state.hp=Math.min(100,state.hp+25);toast('Fruta assada: +25 vida');updateBars()}else toast('Precisa de fruta')}
function brew(){if(state.herbs>0){state.herbs--;state.stamina=100;toast('Poção preparada')}else toast('Precisa de erva')}
function buildBase(){if(state.wood>=4){state.wood-=4;state.base=true;toast('Tenda construída')}else toast('Precisa de 4 madeira')}

let joy={x:0,y:0};const joyEl=$('#joystick'),stick=$('#stick');
function joyMove(e){const r=joyEl.getBoundingClientRect(),p=e.touches?e.touches[0]:e,cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=p.clientX-cx,dy=p.clientY-cy,l=Math.hypot(dx,dy),m=38;if(l>m){dx*=m/l;dy*=m/l}stick.style.transform=`translate(${dx}px,${dy}px)`;joy={x:dx/m,y:dy/m}}
joyEl.addEventListener('touchstart',e=>{e.prevent.preventDefault?.();joyMove(e)},{passive:false});joyEl.addEventListener('touchmove',e=>{e.prevent.preventDefault?.();joyMove(e)},{passive:false});joyEl.addEventListener('touchend',()=>{joy={x:0,y:0};stick.style.transform=''});
addEventListener('keydown',e=>keys[e.key.toLowerCase()]=true);addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);

function attack(){if(!running||paused)return;let h=heroes[currentHero],closest=null,d=999;enemies.forEach(e=>{if(e.dead)return;let dd=Math.hypot(e.x-state.x,e.y-state.y);if(dd<d&&dd<75){d=dd;closest=e}});if(closest){closest.hp-=18+h.level*2;burst(closest.x,closest.y,h.c,15);if(closest.hp<=0){closest.dead=true;state.kills++;state.xp+=20;toast('Inimigo derrotado')}state.ult=Math.min(100,state.ult+12);updateBars()}else toast('Sem alvo próximo');if(navigator.vibrate)navigator.vibrate(20)}
function skill(){if(!running||paused)return;let h=heroes[currentHero];burst(state.x,state.y,h.c,35);enemies.forEach(e=>{if(!e.dead&&Math.hypot(e.x-state.x,e.y-state.y)<110)e.hp-=28});state.stamina=Math.max(0,state.stamina-18);toast(h.element+' · impacto elemental');updateBars();cleanEnemies()}
function ult(){if(!running||paused||state.ult<100)return;let h=heroes[currentHero];burst(state.x,state.y,'#ffd66a',200);enemies.forEach(e=>{if(!e.dead&&Math.hypot(e.x-state.x,e.y-state.y)<180)e.hp-=70});state.ult=0;toast(h.name+': Supremacia da Aurora');updateBars();cleanEnemies()}
function cleanEnemies(){enemies.forEach(e=>{if(e.hp<=0&&!e.dead){e.dead=true;state.kills++;state.xp+=20}});if(state.kills>=10&&state.mission===0){state.mission=1;state.fragments=1;$('#objectiveTitle').textContent='Santuário ativado';$('#objectiveText').textContent='Retorne a Piu no Vale';toast('Fragmento restaurado! 1/7')}}
$('#attackBtn').onclick=attack;$('#skillBtn').onclick=skill;$('#ultBtn').onclick=ult;$('#jumpBtn').onclick=()=>toast('Pulo realizado');$('#dodgeBtn').onclick=()=>{state.stamina=Math.max(0,state.stamina-12);updateBars();toast('Esquiva')};$('#interactBtn').onclick=interact;
function interact(){let item=null;items.forEach(i=>{if(Math.hypot(i.x-state.x,i.y-state.y)<42)item=i});if(item){if(item.type==='madeira')state.wood++;if(item.type==='fruta')state.food++;if(item.type==='erva')state.herbs++;if(item.type==='minério')state.ore++;items.splice(items.indexOf(item),1);toast(item.type+' coletado');saveGame()}else if(state.mission===1&&Math.hypot(state.x,state.y)<160){toast('Piu: O Vale respira de novo');state.mission=2;saveGame()}else toast('Nada próximo')}

function burst(x,y,c,n){for(let i=0;i<n;i++){let a=Math.random()*Math.PI*2,r=Math.random()*35;particles.push({x,y,dx:Math.cos(a)*(20+Math.random()*50),dy:Math.sin(a)*(20+Math.random()*50),life:1,c,size:2+Math.random()*4})}}

let cam={x:0,y:0};
function loop(t){if(!running)return;let dt=Math.min(.033,(t-last)/1000||.016);last=t;if(!paused)update(dt);draw(t/1000);requestAnimationFrame(loop)}
function update(dt){state.day=(state.day+dt/48)%1;let dx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+joy.x,dy=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0)+joy.y,l=Math.hypot(dx,dy);if(l){dx/=l;dy/=l;let run=keys.shift?1.55:1;if(state.stamina>0||run===1){state.x+=dx*150*run*dt;state.y+=dy*150*run*dt;if(run===1.55&&l)state.stamina=Math.max(0,state.stamina-10*dt)}state.dir=Math.atan2(dy,dx)}else state.stamina=Math.min(100,state.stamina+8*dt);state.stamina=Math.min(100,state.stamina+(!l?8*dt:0));cam.x+=(state.x-cam.x)*.08;cam.y+=(state.y-cam.y)*.08;particles.forEach(p=>{p.x+=p.dx*dt;p.y+=p.dy*dt;p.life-=dt*1.5});particles=particles.filter(p=>p.life>0);updateBars();if(Math.random()<.004)saveGame()}
function updateBars(){let hp=Math.max(0,state.hp);$('#hpFill').style.width=hp+'%';$('#staminaFill').style.width=state.stamina+'%';$('#hudLevel').textContent=state.level;$('#ultBtn').classList.toggle('ready',state.ult>=100)}

function draw(time){ctx.clearRect(0,0,W,H);let sun=120+Math.sin(state.day*Math.PI*2)*25;let sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,`rgb(${sun},${190+sun/8},255)`);sky.addColorStop(.65,'#d9f2b7');sky.addColorStop(1,'#66bfa1');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);ctx.save();ctx.translate(W/2-cam.x,H/2-cam.y);
// world grid and regions
ctx.fillStyle='#77c99a';ctx.beginPath();ctx.moveTo(-500,-500);ctx.lineTo(500,-500);ctx.lineTo(500,500);ctx.lineTo(-500,500);ctx.closePath();ctx.fill();drawRegion(-700,-500,'#69b879','#9be0a2');drawRegion(250,-500,'#f1d18b','#ffe8a1');drawRegion(-700,180,'#76a6d9','#a8d8e8');drawRegion(250,180,'#a77bbb','#d5a1d2');
// paths
ctx.strokeStyle='#c8dca0';ctx.lineWidth=45;ctx.beginPath();ctx.moveTo(-500,0);ctx.quadraticCurveTo(0,-80,500,0);ctx.stroke();
// trees and scenery
for(let i=-5;i<6;i++){for(let j=-4;j<5;j++){let x=i*105+(j%2)*30,y=j*115;if(Math.abs(x-state.x)<700&&Math.abs(y-state.y)<500){ctx.fillStyle='#416e54';ctx.fillRect(x-5,y+8,10,20);ctx.fillStyle=i%3?'#5abd76':'#82cf83';ctx.beginPath();ctx.arc(x,y,25,0,7);ctx.fill();}}}
// items
items.forEach(i=>{ctx.save();ctx.translate(i.x,i.y);ctx.fillStyle=i.type==='fruta'?'#ff7eb6':i.type==='erva'?'#72e59a':i.type==='minério'?'#8db2d9':'#8d7044';ctx.beginPath();ctx.arc(0,0,11,0,7);ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=2;ctx.stroke();ctx.restore()});
// shrine
ctx.save();ctx.translate(0,0);ctx.fillStyle='#fff7b0';ctx.strokeStyle='#e8b84b';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-42,28);ctx.lineTo(0,-55);ctx.lineTo(42,28);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
// enemies
enemies.forEach(e=>{if(e.dead)return;ctx.save();ctx.translate(e.x,e.y);ctx.fillStyle=e.type==='lobo'?'#69778a':'#72d68e';ctx.beginPath();ctx.arc(0,0,e.type==='lobo'?18:22,0,7);ctx.fill();ctx.fillStyle='white';ctx.beginPath();ctx.arc(-7,-5,4,0,7);ctx.arc(7,-5,4,0,7);ctx.fill();ctx.fillStyle='#263238';ctx.beginPath();ctx.arc(-7,-5,2,0,7);ctx.arc(7,-5,2,0,7);ctx.fill();ctx.fillStyle='#263238';ctx.fillRect(-22,-34,44,5);ctx.fillStyle='#ff4d5e';ctx.fillRect(-22,-34,44*(e.hp/e.max),5);ctx.restore()});
// player
ctx.save();ctx.translate(state.x,state.y);ctx.rotate(state.dir);ctx.fillStyle='#263238';ctx.beginPath();ctx.arc(0,-2,26,0,7);ctx.fill();ctx.fillStyle=heroes[currentHero].c;ctx.beginPath();ctx.ellipse(0,10,19,30,0,0,7);ctx.fill();ctx.fillStyle='#ffe0c2';ctx.beginPath();ctx.arc(0,-18,15,0,7);ctx.fill();ctx.fillStyle=heroes[currentHero].c;ctx.beginPath();ctx.moveTo(-16,-24);ctx.quadraticCurveTo(0,-42,16,-24);ctx.lineTo(10,-10);ctx.lineTo(-10,-10);ctx.fill();ctx.strokeStyle='#263238';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-10,-18);ctx.lineTo(10,-18);ctx.stroke();ctx.restore();
particles.forEach(p=>{ctx.globalAlpha=Math.max(0,p.life);ctx.fillStyle=p.c;ctx.beginPath();ctx.arc(p.x,p.y,p.size,0,7);ctx.fill();ctx.globalAlpha=1});
if(state.base){ctx.fillStyle='#d9a866';ctx.fillRect(state.x-38,state.y+30,76,42);ctx.beginPath();ctx.moveTo(state.x-45,state.y+30);ctx.lineTo(state.x,state.y-8);ctx.lineTo(state.x+45,state.y+30);ctx.fill()}
ctx.restore();drawMini(time);
}
function drawRegion(x,y,c1,c2){ctx.fillStyle=c1;ctx.fillRect(x,y,750,680);ctx.fillStyle=c2;for(let i=0;i<80;i++){ctx.fillRect(x+(i*73)%750,y+(i*47)%680,8,8)}}

function drawMini(time){const m=$('#miniCanvas'),mc=m.getContext('2d'),s=m.width;m.width=s;mc.fillStyle='#78c99a';mc.fillRect(0,0,s,s);mc.fillStyle='#d7a7df';mc.fillRect(68,68,68,68);mc.fillStyle='#f1d18b';mc.fillRect(68,0,68,68);mc.fillStyle='#263238';mc.beginPath();mc.arc(68+(state.x/400)*45,68+(state.y/400)*45,5,0,7);mc.fill();mc.fillStyle='#fff';mc.beginPath();mc.moveTo(s/2,4);mc.lineTo(s/2-5,16);mc.lineTo(s/2+5,16);mc.fill()}
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('show'),1800)}

// tutorial and autosave baseline
setInterval(()=>{if(running&&!paused)saveGame()},30000);
