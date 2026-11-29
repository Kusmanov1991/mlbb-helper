const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const num=n=>n.toFixed(1).replace(".",",");
const fmt=n=>"+"+num(n)+" п.п.";
const sgn=n=>(n>=0?"+":"−")+num(Math.abs(n));
const ico=en=>{const t=IT[en];return `<span class="ico ${t[2]}" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="${G[t[1]]}"/></svg></span>`;};
const AB={popol:"ПК",luoyi:"ЛЙ",xborg:"ИБ",yisunshin:"ЛС",lapulapu:"ЛЛ",change:"ЧЭ",suyou:"СЁ"};
const ava=(id,big)=>{const ru=H[id][0];let h=0;for(const c of id)h=(h*31+c.charCodeAt(0))%360;
 return `<span class="ava${big?" big":""}" style="background:hsl(${h} 42% 38%)" aria-hidden="true">${AB[id]||ru.slice(0,2)}</span>`;};
const LANE_NAME={gold:"Золото",mid:"Мид",roam:"Роум",exp:"Опыт",jungle:"Лес"};
const TITLE={gold:"линии золота",exp:"линии опыта",roam:"для роума",bans:"и баны",predict:"и прогноз"};
const RU2ID={};for(const k in H)RU2ID[H[k][0]]=k;
const wrOf=id=>MH[id]?MH[id][0]:50;
const banOf=id=>MH[id]?MH[id][1]:0;
const popOf=id=>POP[id]||0;
const TABS=["gold","exp","roam","bans","predict"];   // мид и лес спрятаны: данные остались, вкладок нет

const st={tab:"gold",enemy:{gold:null,exp:null},pick:0,ban:new Set(),chips:new Set(),pred:{us:[],them:[],side:"us",f:"all",edit:false}};
const laneOf=()=>st.tab==="gold"||st.tab==="exp"?st.tab:null;

// ---------- общие куски ----------
function buildBlock(id,lane){
  const b=B[id+"@"+lane]||B[id];
  if(!b) return "";
  return `<div><h2 class="sp">Закуп на всю игру: ${esc(H[id][0])}</h2>
      <ol class="build">${b.i.map(x=>`<li>${ico(x)}<span>${esc(IT[x][0])}</span></li>`).join("")}</ol></div>
    <div class="meta"><span>Заклинание: <b>${esc(SP[b.s]||b.s)}</b></span>${b.r?`<span>${esc(b.rk||"Благословение роума")}: <b>${esc(b.r)}</b></span>`:""}</div>
    <p class="note">${esc(b.n)}</p>`;
}
function bannedLine(){
  if(!st.ban.size) return "";
  return `<div class="banline"><span>В бане: ${[...st.ban].map(id=>esc(H[id][0])).join(", ")}</span><button class="link" type="button" data-tab="bans">изменить</button></div>`;
}
const ALIAS={zetian:"Зетиан",luoyi:"Луо И",pharsa:"Фарса",zhuxin:"Чжу Синь",vale:"Вейл",aamon:"Аамон",bane:"Бейн",barats:"Баратс",baxia:"Баксия",change:"Чанъэ",dyrroth:"Дайрот Джавхед",jawhead:"Джавхед",kalea:"Калея",rafaela:"Рафаэла",silvanna:"Сильванна",suyou:"Суё Су Е",terizla:"Теризла",yisunshin:"И Сун-Син",yuzhong:"Юй Чжун Ю Чжун",fredrinn:"Фредерин"};
function matches(id,q){const [ru,en]=H[id];return ru.toLowerCase().includes(q)||en.toLowerCase().includes(q)||(ALIAS[id]||"").toLowerCase().includes(q);}
function phaseBox(v,label,time){
  const cls=v>0?"hi":v<0?"lo":"";
  const txt=v>0?"сильный":v<0?"слабый":"ровно";
  return `<div class="${cls}"><b>${label}</b>${time}<br>${txt}</div>`;
}
// комбо по кнопкам: 1-е, 2-е, 3-е умение и ульт
function comboBlock(id){
  const c=COMBO[id]; if(!c) return "";
  const row=(k,t)=>t?`<li><b>${k}:</b> ${esc(t)}</li>`:"";
  return `<ul class="plain combo">${row("Комбо на линии",c.lane)}${row("Комбо в драке",c.fight)}${row("Лайфхак",c.hack)}</ul>`;
}
const pmLine=([v,t])=>`<li class="${v>=0?"up":"dn"}"><b>${sgn(v)}</b><span>${esc(t)}</span></li>`;
function banButton(id){
  return `<button class="link" type="button" data-banpick="${id}">${esc(H[id][0])} в бане → показать следующего</button>`;
}
function banWarn(id){
  const b=banOf(id);
  return b>=20?`<p class="note"><span class="tag w">часто банят</span> ${esc(H[id][0])} банят в ${Math.round(b)}% игр на Мифической чести. Держи запасной вариант из списка ниже.</p>`:"";
}

// ---------- матрица матчапов из данных всех линий (включая спрятанные) ----------
const MX={};
function addM(a,b,e){if(!a||!b||a===b||!(e>0))return;const r=MX[a]||(MX[a]={});if(!(r[b]>=e))r[b]=e;}
for(const l in LANES){const E=LANES[l].E;for(const id in E){const d=E[id];
  d.p.forEach(p=>{if(p[1]!=null)addM(p[0],id,p[1]);});
  d.t.forEach(([n,e])=>addM(RU2ID[n],id,e));
  d.a.forEach(([n,e])=>addM(id,RU2ID[n],e));}}
for(const l in BL)BL[l].forEach(c=>{c.c.forEach(([n,e])=>addM(RU2ID[n],c.id,e));c.s.forEach(([n,e])=>addM(c.id,RU2ID[n],e));});
const edgeOf=(a,b)=>(MX[a]&&MX[a][b])||0;
const net=(a,b)=>edgeOf(a,b)-edgeOf(b,a);

// ---------- золото и опыт: только прямые контрпики, иначе мета патча ----------
const poolOf=lane=>LANES[lane].order;
const MIN_EDGE=1.0;   // меньше +1 п.п. считаем шумом, а не контрпиком
// прямой контрпик: по статистике выигрывает этот матчап (≥ +1 п.п.) или контрит механикой умений, а не «перерастанием»
function countersOf(lane,e){
  const E=LANES[lane].E[e], out=[];
  for(const c of poolOf(lane)){
    if(c===e||st.ban.has(c)) continue;
    const meas=net(c,e), pe=E.p.find(p=>p[0]===c);
    const mech=!!(pe&&pe[1]==null&&pe[3]!=="wr"&&!PATIENCE.has(lane+":"+e+":"+c));
    if(meas>=MIN_EDGE) out.push({id:c,meas,mech:false,pe});
    else if(mech&&meas>=0) out.push({id:c,meas:0,mech:true,pe});
  }
  return out.sort((a,b)=>(b.meas-a.meas)||(wrOf(b.id)-wrOf(a.id)));
}
// мета патча: самые сильные герои линии, которых этот соперник не контрит
function metaOf(lane,e){
  return poolOf(lane).filter(c=>c!==e&&!st.ban.has(c)&&(!e||net(c,e)>=0))
    .sort((a,b)=>wrOf(b)-wrOf(a)).slice(0,5).map(c=>({id:c,meas:e?net(c,e):0,mech:false,pe:null,meta:true}));
}
// кто на линии контрит героя (для предупреждения)
const laneCounters=(lane,c)=>poolOf(lane).filter(y=>y!==c&&!st.ban.has(y)&&net(y,c)>=MIN_EDGE).sort((a,b)=>net(b,c)-net(a,c));
// план по стадиям: сравниваем, в какой стадии сильнее каждый из двух героев
function phasePlan(lane,c,e){
  const pc=LANES[lane].E[c].ph, pe=LANES[lane].E[e].ph;
  const d0=pc[0]-pe[0], d1=pc[1]-pe[1], d2=pc[2]-pe[2];
  const early=d0>0?"Ты сильнее в начале: дави линию и бери размены до 10-й минуты."
    :d0<0?"Он сильнее в начале: фарми у башни и не меняйся до 10-й минуты."
    :"Начало ровное: решают размены и уход от его главного умения.";
  const late=d2>0?"После 16-й минуты ты сильнее: если отстаёшь, тяни игру."
    :d2<0?"После 16-й минуты он сильнее: набери преимущество раньше и дави башни."
    :d1>0?"С 10-й по 16-ю минуту твоё окно силы: ищи драки за черепаху и лорда."
    :d1<0?"С 10-й по 16-ю минуту он сильнее: в это время не дерись без команды."
    :"Дальше всё решают предметы и драки за объекты.";
  return {early,late};
}
function planBlock(lane,c,e){
  const mu=MU[lane+":"+e+":"+c], ph=phasePlan(lane,c,e), pv=PROF[e]||{}, pc=PROF[c]||{};
  const row=(k,t)=>t?`<li><b>${k}.</b> ${esc(t)}</li>`:"";
  const buy=(mu&&mu.b)||pv.buy;
  return `<div class="mu"><h2 class="sp">План на матчап «${esc(H[c][0])} — ${esc(H[e][0])}»</h2><ul class="plain">
    ${row("Начало",(mu&&mu.e)||ph.early)}${row("Дальше",(mu&&mu.l)||ph.late)}${row("Не делай",mu&&mu.x)}
    ${mu?"":row("Против соперника",pv.vs)}${row("Докупи",buy)}</ul></div>
    ${pc.play?`<div><h2 class="sp">Как играть: ${esc(H[c][0])}</h2><p class="why">${esc(pc.play)}</p>${comboBlock(c)}</div>`:""}`;
}
const edgeTxt=x=>x.meta?`винрейт ${num(wrOf(x.id))}%`:x.mech?"контрит механикой умений":`${fmt(x.meas)} в матчапе · ≈${num(wrOf(x.id)+x.meas)}% побед`;
function pickList(list){
  return `<ul class="bans">${list.map((x,i)=>{const on=i===st.pick, b=banOf(x.id);
    return `<li><button type="button" class="banrow pk" data-i="${i}" aria-pressed="${on}">${ava(x.id)}<span class="bn"><b>${esc(H[x.id][0])}</b><small>${esc(edgeTxt(x))}${b>=20?` · банят в ${Math.round(b)}%`:""}</small></span><span class="mk">${on?"выбран":"смотреть"}</span></button></li>`;}).join("")}</ul>`;
}
function drawGrid(){
  const lane=laneOf(), q=$("#q").value.trim().toLowerCase(), sel=st.enemy[lane];
  const ids=poolOf(lane).slice().sort((a,b)=>popOf(b)-popOf(a)).filter(id=>!q||matches(id,q));
  $("#grid").innerHTML=ids.map(id=>{const bn=st.ban.has(id);
    return `<button class="chip${bn?" banned":""}" type="button" data-id="${id}" aria-pressed="${id===sel}">${ava(id)}<span>${esc(H[id][0])}${bn?"<small>в бане</small>":""}</span></button>`;}).join("");
  const em=$("#empty");
  if(!ids.length){
    const other=TABS.filter(t=>t!==lane&&LANES[t]).flatMap(t=>poolOf(t).filter(id=>matches(id,q)).map(id=>[t,id]));
    em.hidden=false;
    em.innerHTML=other.length?`<span>На этой линии такого героя нет. Он есть здесь:</span><div class="alts">${other.slice(0,6).map(([t,id])=>
      `<button class="alt" type="button" data-golane="${t}" data-id="${id}">${ava(id)}${esc(H[id][0])}<span class="e">${LANE_NAME[t]}</span></button>`).join("")}</div>`
      :"Такого героя нет. Попробуй другое написание.";
  }else em.hidden=true;
  $("#unknownRow").innerHTML=sel?`<span>Соперник: <b>${esc(H[sel][0])}</b></span><button class="link" type="button" id="unk">Не знаю соперника</button>`
    :`<span>Соперник не выбран — показаны сильные герои патча.</span>`;
}

function drawVs(lane,e){
  const d=LANES[lane].E[e], cnt=countersOf(lane,e), hasC=cnt.length>0;
  const list=hasC?cnt.slice(0,6):metaOf(lane,e);
  if(!list.length){$("#result").innerHTML=`${bannedLine()}<p class="why">Все герои линии в бане.</p>`;return;}
  if(st.pick>=list.length) st.pick=0;
  const x=list[st.pick], c=x.id, mu=MU[lane+":"+e+":"+c];
  const why=x.meta?(x.meas>0?"Прямым контрпиком не считается, но по статистике этот матчап ему немного удобнее.":"Прямого контрпика к этому сопернику нет. Это сильный герой патча, и соперник его не контрит.")
    :(mu&&mu.w)||(x.pe&&x.pe[2])||"По статистике выигрывает этот матчап.";
  const tag=x.meta?`<span class="tag k">мета патча</span>`:x.mech?`<span class="tag k">по механике</span>`:`<span class="tag m">${fmt(x.meas)}</span>`;
  const flat=d.ph.every(v=>v===0);
  $("#result").innerHTML=`${bannedLine()}
    <div class="versus">Против: <b>${esc(H[e][0])}</b>${st.ban.has(e)?` <span class="tag k">в бане</span>`:""}</div>
    <div><h2 class="sp">${hasC?"Прямые контрпики":"Прямого контрпика нет — сильные герои патча"}</h2>${pickList(list)}</div>
    <div class="verdict">${ava(c,true)}<span class="name">Бери: ${esc(H[c][0])}</span>${tag}</div>
    <p class="why">${esc(why)}</p>
    ${banWarn(c)}${banButton(c)}
    ${planBlock(lane,c,e)}
    ${buildBlock(c,lane)}
    <div><h2 class="sp">Когда соперник опасен</h2>
      ${flat?`<p class="note">Заметной разницы между стадиями игры нет.</p>`:`<div class="phase">${phaseBox(d.ph[0],"Начало","0–10 мин")}${phaseBox(d.ph[1],"Середина","10–16 мин")}${phaseBox(d.ph[2],"Поздняя","16+ мин")}</div>`}</div>
    <div><h2 class="sp">Как играть против соперника</h2><ul class="plain">${d.tips.map(t=>`<li>${esc(t)}</li>`).join("")}</ul></div>
    ${d.t.length?`<div><h2 class="sp">Попроси у команды</h2><div class="rows">${d.t.map(y=>`<span class="pill">${esc(y[0])}<i>${fmt(y[1])}</i></span>`).join("")}</div></div>`:""}
    ${d.a.length?`<div><h2 class="sp">Не бери против соперника</h2><div class="rows">${d.a.map(y=>`<span class="pill bad">${esc(y[0])}<i>−${num(y[1])}</i></span>`).join("")}</div></div>`:""}`;
}

function drawBlind(lane){
  const list=metaOf(lane,null);
  if(!list.length){$("#result").innerHTML=`${bannedLine()}<p class="why">Все герои линии в бане.</p>`;return;}
  if(st.pick>=list.length) st.pick=0;
  const c=list[st.pick].id, pc=PROF[c]||{}, cnt=laneCounters(lane,c).slice(0,5);
  $("#result").innerHTML=`${bannedLine()}
    <div class="versus">Соперник по линии не выбран</div>
    <div><h2 class="sp">Сильные герои патча на ${lane==="gold"?"линии золота":"линии опыта"}</h2>${pickList(list)}</div>
    <div class="verdict">${ava(c,true)}<span class="name">${esc(H[c][0])}</span><span class="tag m">${num(wrOf(c))}% побед</span></div>
    <p class="why">${cnt.length?`Его контрит на линии ${esc(H[cnt[0]][0])} — если соперник уже открыт и это не он, бери смело.`:"Прямых контрпиков на линии у него нет: можно брать, не видя соперника."}</p>
    ${banWarn(c)}${banButton(c)}
    ${pc.play?`<div><h2 class="sp">Как играть: ${esc(H[c][0])}</h2><p class="why">${esc(pc.play)}</p>${comboBlock(c)}</div>`:""}
    ${cnt.length?`<div><h2 class="sp">Кто его контрит на линии</h2><div class="rows">${cnt.map(y=>`<span class="pill bad">${esc(H[y][0])}<i>−${num(net(y,c))}</i></span>`).join("")}</div></div>`:""}
    ${buildBlock(c,lane)}
    <p class="note">Как только увидишь соперника по линии, выбери его в списке выше: покажу прямые контрпики.</p>`;
}

// ---------- роум: метовые герои + ситуация ----------
const ROAM_WR=0.5;  // все восемь и так метовые: половина разницы винрейта, чтобы ситуация решала
const CHIP_TXT={};ROAM_CHIPS.forEach(([k,t])=>CHIP_TXT[k]=t);
function roamRank(){
  const meta=ROAM_META.filter(m=>!st.ban.has(m.id)).map(m=>{
    const base=(wrOf(m.id)-50)*ROAM_WR, up=[[base,`Сила в патче: винрейт ${num(wrOf(m.id))}% на Мифической чести`]];
    let sc=base;
    for(const k of st.chips){const v=m.tags[k]; if(v){sc+=v;up.push([v,CHIP_TXT[k]]);}}
    return {m,id:m.id,sc,up};
  }).sort((a,b)=>b.sc-a.sc);
  if(meta.length) return meta;
  // все метовые в бане: берём следующих по силе из всех роумеров
  return BL.roam.map(c=>c.id).filter(id=>!st.ban.has(id)&&!ROAM_META.some(m=>m.id===id))
    .map(id=>({m:null,id,sc:wrOf(id)-50,up:[[wrOf(id)-50,`Сила в патче: винрейт ${num(wrOf(id))}% на Мифической чести`]]})).sort((a,b)=>b.sc-a.sc);
}
function drawChips(){
  $("#chips").innerHTML=ROAM_CHIPS.map(([k,t])=>`<button class="tog" type="button" data-chip="${k}" aria-pressed="${st.chips.has(k)}">${esc(t)}</button>`).join("")+
    (st.chips.size?`<button class="link" type="button" data-chipclear="1">Сбросить</button>`:"");
}
function drawRoam(){
  const r=roamRank();
  if(!r.length){$("#result").innerHTML=`${bannedLine()}<p class="why">Все роумеры в бане.</p>`;return;}
  if(st.pick>=r.length) st.pick=0;
  const x=r[st.pick], c=x.id, m=x.m;
  const list=ROAM_META.map(mm=>{const on=st.ban.has(mm.id), idx=r.findIndex(y=>y.id===mm.id);
    return `<li><button type="button" class="banrow" ${on?`data-unban="${mm.id}"`:`data-i="${idx}"`} aria-pressed="${on}">${ava(mm.id)}<span class="bn"><b>${esc(H[mm.id][0])}</b><small>винрейт ${num(wrOf(mm.id))}% · банят в ${Math.round(banOf(mm.id))}%</small></span><span class="mk">${on?"в бане":idx===st.pick?"выбран":"смотреть"}</span></button></li>`;}).join("");
  $("#result").innerHTML=`${bannedLine()}
    <div class="verdict">${ava(c,true)}<span class="name">Бери: ${esc(H[c][0])}</span><span class="tag m">${num(wrOf(c))}% побед</span></div>
    ${m?`<p class="why">${esc(m.when)}</p>`:`<p class="why">Все метовые роумеры в бане: это следующий по силе в патче.</p>`}
    <div><h2 class="sp">Почему он</h2><ul class="pm">${x.up.map(pmLine).join("")}</ul></div>
    ${banWarn(c)}${banButton(c)}
    ${m?`<div><h2 class="sp">Как играть</h2><p class="why">${esc(m.play)}</p>${comboBlock(c)}</div>`:""}
    ${buildBlock(c,"roam")}
    <div><h2 class="sp">Метовые роумеры патча</h2><ul class="bans">${list}</ul></div>
    <p class="note">Порядок: половина разницы винрейта с 50% плюс бонусы за отмеченную ситуацию. Забаненный герой выпадает из рекомендации.</p>`;
}

// ---------- баны ----------
const threat=id=>(MH[id][0]-50)+MH[id][1]/20;
function banGroup(id){
  const [w,b]=MH[id];
  if(w>=52&&b>=15) return ["сильный, его банят","m"];
  if(w>=53.5&&b<15) return ["сильный, но редко банят","w"];
  if(b>=25&&w<52) return ["банят часто, винрейт обычный","k"];
  return null;
}
function drawBans(){
  const list=Object.keys(MH).sort((a,b)=>threat(b)-threat(a)).slice(0,18);
  const next=list.filter(id=>!st.ban.has(id)).slice(0,3);
  const bq=($("#bq")&&$("#bq").value||"").trim().toLowerCase();
  const found=bq?Object.keys(MH).filter(id=>matches(id,bq)).slice(0,10):[];
  $("#result").innerHTML=`
    <div><h2 class="sp">Кого банить на Мифической чести (25–49 звёзд)</h2>
      <p class="note">Каждая команда банит 5 героев. Отмечать баны не обязательно: если отметишь, эти герои пропадут из советов на всех вкладках.</p></div>
    <div class="next"><span>Следующий бан:</span> ${next.map(id=>`<b>${esc(H[id][0])}</b>`).join(", ")}</div>
    <ul class="bans">${list.map(id=>{const g=banGroup(id),[w,b]=MH[id],on=st.ban.has(id);
      return `<li><button type="button" class="banrow" data-ban="${id}" aria-pressed="${on}">${ava(id)}<span class="bn"><b>${esc(H[id][0])}</b><small>винрейт ${num(w)}% · банят в ${Math.round(b)}%</small></span>${g?`<span class="tag ${g[1]}">${g[0]}</span>`:""}<span class="mk">${on?"в бане":"бан"}</span></button></li>`;}).join("")}</ul>
    <div><h2 class="sp">Отметить другого героя в бане</h2>
      <input id="bq" type="search" placeholder="Имя героя" autocomplete="off" aria-label="Найти героя для бана" value="${esc(bq)}">
      <div class="alts" id="bfound">${found.map(id=>`<button class="alt" type="button" data-ban="${id}" aria-pressed="${st.ban.has(id)}">${ava(id)}${esc(H[id][0])}<span class="e">${st.ban.has(id)?"в бане":"бан"}</span></button>`).join("")}</div></div>
    ${st.ban.size?`<button class="link" type="button" data-reset="1">Новый матч: снять все баны</button>`:""}`;
}

// ---------- прогноз по драфту ----------
const PS={};for(const k in PRED_SETS)PS[k]=new Set(PRED_SETS[k]);
PS.front=new Set([...PRED_SETS.tank,...PRED_SETS.fighter]);
const ALL_IDS=Object.keys(H);
const LANE_ORDER=["gold","exp","mid","jungle","roam"];
const PRED_WR=0.5, PRED_MU=0.25;   // половина силы героев и четверть матчапов: данные шумные, не переоцениваем
const SIDE_RU={us:"Мы",them:"Они"};
const otherSide=s=>s==="us"?"them":"us";
const predFull=()=>st.pred.us.length===5&&st.pred.them.length===5;
function laneData(id){for(const l of LANE_ORDER){const d=LANES[l].E[id]; if(d) return d;} return null;}
const phOf=id=>{const d=laneData(id);return d&&d.ph?d.ph:[0,0,0];};
const tipsOf=id=>{const d=laneData(id);return d&&d.tips?d.tips:[];};
const names=ids=>ids.map(id=>H[id][0]).join(", ");
const plural=(n,f)=>{const a=n%10,b=n%100;return f[a===1&&b!==11?0:a>=2&&a<=4&&(b<10||b>=20)?1:2];};
const avgWr=ids=>ids.length?ids.reduce((s,id)=>s+wrOf(id),0)/ids.length:50;
// шанс: 50 + половина разницы суммарной силы героев + четверть суммы матчапов между командами
function predict(us,them){
  const sw=ids=>ids.reduce((s,id)=>s+wrOf(id)-50,0);
  const wrPart=PRED_WR*(sw(us)-sw(them));
  let mu=0; const pairs=[];
  for(const a of us)for(const b of them){const n=net(a,b); mu+=n; if(edgeOf(a,b)||edgeOf(b,a)) pairs.push([a,b,n]);}
  const muPart=PRED_MU*mu;
  return {p:Math.max(25,Math.min(75,50+wrPart+muPart)),wrPart,muPart,pairs};
}
const teamPh=ids=>ids.reduce((s,id)=>{const p=phOf(id);return s.map((v,i)=>v+p[i]);},[0,0,0]);
function teamPlan(d){
  const out=[];
  if(d[0]>=2) out.push("Начало за вами: заходите в их лес, деритесь за первую черепаху и давите башни до 10-й минуты.");
  else if(d[0]===1) out.push("В начале вы чуть сильнее: берите размены на линиях и первую черепаху.");
  else if(d[0]===-1) out.push("В начале они чуть сильнее: не начинайте драки первыми, спокойно фармите.");
  else if(d[0]<=-2) out.push("Начало за ними: до 10-й минуты не деритесь, прикрывайте своего лесника, первую черепаху отдайте, если они пришли толпой.");
  if(d[1]>=1) out.push("С 10-й по 16-ю минуту ваше окно: собирайтесь впятером на черепаху и первого лорда.");
  else if(d[1]<=-1) out.push("С 10-й по 16-ю минуту сильнее они: не идите на лорда без обзора, деритесь у своих башен.");
  if(d[2]>=1) out.push("После 16-й минуты сильнее вы: если отстаёте, не сдавайтесь — держите башни и ждите предметов.");
  else if(d[2]<=-1) out.push("После 16-й минуты сильнее они: закрывайте игру раньше — после выигранной драки сразу лорд и башни.");
  if(!out.length) out.push("По стадиям составы ровные: решают драки за черепаху и лорда.");
  return out;
}
const tbox=(v,label,time)=>`<div class="${v>0?"lo":v<0?"hi":""}"><b>${label}</b>${time}<br>${v>0?"вы сильнее":v<0?"они сильнее":"ровно"}</div>`;
// насколько герой x силён против состава team: сила в патче + сумма матчапов
function vsTeam(x,team){let s=wrOf(x)-50; const vs=[];
  for(const y of team){const n=net(x,y); s+=n; if(n>=MIN_EDGE) vs.push([y,n]);}
  return {id:x,s,vs:vs.sort((a,b)=>b[1]-a[1])};}
const isCarry=id=>(PS.magic.has(id)||PS.phys.has(id))&&!PS.front.has(id);
function comp(ids){
  const c=f=>ids.filter(f);
  return {front:c(id=>PS.front.has(id)),tank:c(id=>PS.tank.has(id)),magic:c(id=>PS.magic.has(id)&&!PS.tank.has(id)),
    phys:c(id=>PS.phys.has(id)&&!PS.tank.has(id)),heal:c(id=>PS.heal.has(id)),cc:c(id=>PS.cc.has(id))};
}
const BIG_HEAL=new Set(["estes","floryn","angela"]);
// что докупить под состав врага: [заголовок, предметы, пояснение]
function itemTips(t,them,focus){
  const out=[], P=t.phys.length, M=t.magic.length;
  if(P-M>=2) out.push(["Основной урон физический: "+names(t.phys),
    [["Antique Cuirass","против бойцов и умений"],["Blade Armor","против стрелков"],["Wind of Nature","стрелку"]],""]);
  else if(M>P) out.push(["Основной урон магический: "+names(t.magic),
    [["Athena's Shield","против прокаста"],["Radiant Armor","против постоянного урона"],["Rose Gold Meteor","стрелку или убийце"]],""]);
  else if(P+M){
    const ft=!focus?null:PS.magic.has(focus)?"магический":PS.phys.has(focus)?"физический":null;
    const it=[["Antique Cuirass","против физического урона"],["Athena's Shield","против магов"]];
    out.push(["Урон смешанный: физический — "+(P?names(t.phys):"нет")+"; магический — "+(M?names(t.magic):"нет"),
      ft==="магический"?it.reverse():it, ft?`Первой берите защиту против главной угрозы (${H[focus][0]}, урон ${ft}).`:""]);
  }
  if(t.heal.length>=2||them.some(id=>BIG_HEAL.has(id))) out.push(["Лечение у них: "+names(t.heal),
    [["Sea Halberd","стрелку или бойцу"],["Glowing Wand","магу"],["Dominance Ice","танку или роуму"]],"Режут лечение и щиты. Хватит одного-двух на команду, раньше обычного."]);
  if(t.tank.length>=2) out.push(["Два и больше танка: "+names(t.tank),
    [["Malefic Roar","стрелку или бойцу"],["Divine Glaive","магу"]],"Пробивание брони и магической защиты — третьим-четвёртым предметом."]);
  if(t.cc.length>=4) out.push(["Много контроля: "+names(t.cc),
    [["Tough Boots","бойцам и танку"],["Winter Crown","магу: 2 секунды неуязвимости"]],"Стрелку или убийце — заклинание «Очищение»."]);
  return out;
}
function compNotes(u,t,us,them){
  const risks=[], weak=[];
  if(us.length===5){
    if(!u.front.length) risks.push("Нет танка и живучего бойца: некому начинать драки и принимать урон. Не заходите первыми — бейте в ответ, когда они потратят умения.");
    if(u.magic.length+u.phys.length<=1) risks.push("Мало урона: почти все — танки и поддержка. Драки будут долгими, берегите своего главного дамагера.");
    else if(!u.magic.length) risks.push("Весь урон физический: если они соберут броню, урон просядет. Стрелку и бойцам — «Злобный рык» к середине игры.");
    else if(!u.phys.length) risks.push("Весь урон магический: против «Щита Афины» магу понадобится «Божественный меч» раньше обычного.");
    if(u.cc.length<=1) risks.push("Мало контроля: тяжело ловить ловких героев и сбивать их ульты. Держитесь вместе и не догоняйте поодиночке.");
  }
  if(them.length===5){
    if(!t.front.length) weak.push("Нет танка и живучего бойца: их стрелок и маг без защиты — ныряйте в заднюю линию.");
    if(!t.magic.length&&t.phys.length>=2) weak.push("Весь урон физический: всем, кто впереди, броня в приоритете.");
    if(!t.phys.length&&t.magic.length>=2) weak.push("Весь урон магический: всем, кто впереди, магическая защита в приоритете.");
    if(t.cc.length<=1) weak.push("Мало контроля: ловкие герои и стрелки могут играть смелее.");
  }
  return {risks,weak,ok:us.length===5&&!risks.length};
}
function drawTeams(){
  const P=st.pred, any=P.us.length||P.them.length;
  const row=side=>{const ids=P[side], on=P.side===side&&!predFull();
    const slots=[0,1,2,3,4].map(i=>{const id=ids[i];
      return id?`<button class="slot" type="button" data-rm="${side}" data-id="${id}" aria-label="Убрать: ${esc(H[id][0])}">${ava(id)}<span>${esc(H[id][0])}</span></button>`
        :`<span class="slot empty" aria-hidden="true"></span>`;}).join("");
    return `<div class="team ${side}${on?" on":""}"><button class="tlab" type="button" data-side="${side}" aria-pressed="${on}">${SIDE_RU[side]} <small>${ids.length} из 5${on?" · добавляю сюда":""}</small></button><div class="slots">${slots}</div></div>`;};
  const r=P.us.length&&P.them.length?predict(P.us,P.them):null;
  $("#teams").innerHTML=row("us")+row("them")+(any?`<div class="trow">${r?`<span class="now">Шанс сейчас: ${Math.round(r.p)}%</span><button class="link" type="button" data-go="1">подробно</button>`:""}
    ${predFull()?`<button class="link" type="button" data-edit="1">${P.edit?"Скрыть список героев":"Изменить героев"}</button>`:""}
    <button class="link" type="button" data-swap="1">Поменять стороны</button><button class="link" type="button" data-clear="1">Очистить</button></div>`:"");
}
const PF=[["all","Все"],["gold","Золото"],["exp","Опыт"],["mid","Мид"],["jungle","Лес"],["roam","Роум"]];
function drawPGrid(){
  const P=st.pred, q=$("#pq").value.trim().toLowerCase();
  $("#ppick").hidden=predFull()&&!P.edit;
  $("#pseg").innerHTML=PF.map(([k,t])=>`<button type="button" data-f="${k}" aria-pressed="${!q&&P.f===k}">${t}</button>`).join("");
  const ids=(q?ALL_IDS.filter(id=>matches(id,q)):P.f==="all"?ALL_IDS:poolOf(P.f)).slice().sort((a,b)=>popOf(b)-popOf(a));
  $("#pgrid").innerHTML=ids.map(id=>{const s=P.us.includes(id)?"us":P.them.includes(id)?"them":"";
    return `<button class="chip${s?" in"+s:""}" type="button" data-id="${id}">${ava(id)}<span>${esc(H[id][0])}${s?`<small>${s==="us"?"у нас":"у них"}</small>`:""}</span></button>`;}).join("")
    ||`<p class="hint">Такого героя нет. Попробуй другое написание.</p>`;
}
function drawPred(){
  const P=st.pred, us=P.us, them=P.them;
  if(!us.length||!them.length){
    $("#result").innerHTML=`<div><h2 class="sp">Прогноз на победу</h2>
      <p class="why">${us.length||them.length?`Добавь хотя бы одного героя в «${us.length?"Они":"Мы"}», и появится шанс.`:"Отметь героев обеих команд в рядах «Мы» и «Они»."} Покажу шанс на победу, из чего он сложился, в какой стадии игры вы сильнее, кого фокусить и что докупить под их состав.</p></div>`;
    return;
  }
  const r=predict(us,them), p=Math.round(r.p);
  const vd=p>=58?["Драфт в вашу пользу","m"]:p>=53?["Небольшое преимущество у вас","m"]:p>47?["Драфт ровный","k"]:p>42?["Небольшое преимущество у них","r"]:["Драфт в их пользу","r"];
  const part=us.length<5||them.length<5;
  const d=teamPh(us).map((v,i)=>v-teamPh(them)[i]);
  const th=them.map(b=>vsTeam(b,us)).sort((a,b)=>b.s-a.s), focus=th.find(x=>isCarry(x.id))||th[0], danger=th[0];
  const key=us.map(a=>vsTeam(a,them)).sort((a,b)=>b.s-a.s)[0];
  const u=comp(us), t=comp(them), items=itemTips(t,them,focus.id), notes=compNotes(u,t,us,them);
  const good=r.pairs.filter(x=>x[2]>=MIN_EDGE).sort((a,b)=>b[2]-a[2]).slice(0,4);
  const badp=r.pairs.filter(x=>x[2]<=-MIN_EDGE).sort((a,b)=>a[2]-b[2]).slice(0,4);
  const fTips=tipsOf(focus.id).slice(0,2);
  const dangerTxt=danger.id===focus.id?"":`<p class="why"><b>Самый сильный у них — ${esc(H[danger.id][0])}</b> (винрейт ${num(wrOf(danger.id))}%${danger.vs.length?`, контрит ваших: ${esc(names(danger.vs.map(v=>v[0])))}`:""}). ${PS.front.has(danger.id)?"Живучий герой: в драке первыми бейте их стрелка и мага, а этого героя держите контролем.":"Следите по карте и не давайте спокойно фармить."}</p>`;
  $("#result").innerHTML=`
    <div><h2 class="sp">Шанс на победу</h2>
      <div class="verdict"><span class="big">${p}%</span><span class="tag ${vd[1]}">${vd[0]}</span></div>
      <div class="chance" role="img" aria-label="Мы ${p}%, они ${100-p}%"><span class="a" style="width:${p}%"></span><span class="b" style="width:${100-p}%"></span></div>
      <div class="chlab"><span>Мы ${p}%</span><span>Они ${100-p}%</span></div></div>
    ${part?`<p class="note">Пока ${us.length} из 5 у вас и ${them.length} из 5 у них: недостающие считаются средними. Шанс уточнится, когда добавишь всех.</p>`:""}
    <div><h2 class="sp">Из чего сложился шанс</h2><ul class="pm">
      ${pmLine([r.wrPart,`Сила героев в патче: средний винрейт ваших ${num(avgWr(us))}%, их ${num(avgWr(them))}%`])}
      ${pmLine([r.muPart,`Матчапы между героями: по статистике есть ${r.pairs.length} ${plural(r.pairs.length,["пара","пары","пар"])} из ${us.length*them.length}`])}</ul></div>
    <div><h2 class="sp">По стадиям игры</h2>
      <div class="phase">${tbox(d[0],"Начало","0–10 мин")}${tbox(d[1],"Середина","10–16 мин")}${tbox(d[2],"Поздняя","16+ мин")}</div>
      <ul class="plain plan">${teamPlan(d).map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div>
    <div><h2 class="sp">Кого фокусить</h2>
      <div class="verdict">${ava(focus.id,true)}<span class="name">${esc(H[focus.id][0])}</span><span class="tag w">винрейт ${num(wrOf(focus.id))}%</span></div>
      <p class="why">${focus.vs.length?`Контрит ваших: ${focus.vs.map(([y,n])=>esc(H[y][0])+" ("+fmt(n)+")").join(", ")}.`:isCarry(focus.id)?"Самая большая угроза среди их стрелков, магов и убийц.":"Самый сильный герой их состава в этом патче."} ${isCarry(focus.id)?"Цель номер один: ловите вне команды, в драке убивайте в первую очередь.":PS.front.has(focus.id)?"Следите за заходом и держите контроль наготове.":"Без поддержки их команда слабее: если достаёте, убивайте в начале драки."}</p>
      ${fTips.length?`<ul class="plain">${fTips.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:""}
      ${dangerTxt}</div>
    ${key&&key.s>0?`<div><h2 class="sp">Ваш козырь</h2><p class="why"><b>${esc(H[key.id][0])}</b>: ${key.vs.length?`сильнее всего против их состава, контрит: ${esc(names(key.vs.map(v=>v[0])))}.`:`самый сильный герой вашего состава в патче (винрейт ${num(wrOf(key.id))}%).`} Стройте драки вокруг этого героя.</p></div>`:""}
    <div><h2 class="sp">Что докупить под их состав</h2>${items.length?items.map(([h,its,why])=>`<div class="mu"><p class="why"><b>${esc(h)}</b></p>
      <div class="itemrow">${its.map(([en,who])=>`<span>${ico(en)}${esc(IT[en][0])} <small>${esc(who)}</small></span>`).join("")}</div>${why?`<p class="note">${esc(why)}</p>`:""}</div>`).join("")
      :`<p class="note">${them.length<5?"Пока ничего особенного. Добавь всех пятерых — проверю ещё раз.":"Ничего особенного: собирайте обычную сборку."}</p>`}</div>
    ${notes.risks.length?`<div><h2 class="sp">Риски вашего состава</h2><ul class="plain">${notes.risks.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div>`
      :notes.ok?`<p class="note">Ваш состав в порядке: есть фронтлайн, физический и магический урон, контроль.</p>`:""}
    ${notes.weak.length?`<div><h2 class="sp">Слабости их состава</h2><ul class="plain">${notes.weak.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div>`:""}
    ${good.length?`<div><h2 class="sp">Пары, где сильнее вы</h2><div class="rows">${good.map(([a,b,n])=>`<span class="pill">${esc(H[a][0])} — ${esc(H[b][0])}<i>${fmt(n)}</i></span>`).join("")}</div></div>`:""}
    ${badp.length?`<div><h2 class="sp">Пары, где сильнее они</h2><div class="rows">${badp.map(([a,b,n])=>`<span class="pill bad">${esc(H[b][0])} — ${esc(H[a][0])}<i>${fmt(-n)}</i></span>`).join("")}</div></div>`:""}
    <p class="note">Это оценка драфта, а не гарантия: даже при 60% примерно 4 игры из 10 с таким драфтом проигрываются. Остальное решает игра.</p>`;
}
function predTap(id){
  const P=st.pred;
  for(const s of ["us","them"]){const i=P[s].indexOf(id); if(i>=0){P[s].splice(i,1); P.side=s; P.edit=false; return;}}
  if(P[P.side].length>=5){if(P[otherSide(P.side)].length>=5) return; P.side=otherSide(P.side);}
  P[P.side].push(id);
  if(P[P.side].length>=5&&P[otherSide(P.side)].length<5) P.side=otherSide(P.side);
}

// ---------- отрисовка и адрес ----------
function setHash(){
  const lane=laneOf(), P=st.pred;
  const h=lane&&st.enemy[lane]?lane+"-"+st.enemy[lane]
    :st.tab==="predict"&&(P.us.length||P.them.length)?"predict-"+P.us.join(".")+"_"+P.them.join("."):st.tab;
  try{ if(location.hash!=="#"+h) history.replaceState(null,"","#"+h); }catch(e){ try{location.hash=h;}catch(_){} }
}
function draw(scroll){
  document.querySelectorAll("[data-tab]").forEach(b=>{if(b.closest(".switches"))b.setAttribute("aria-pressed",b.dataset.tab===st.tab);});
  $("#laneTitle").textContent=TITLE[st.tab];
  const lane=laneOf();
  $("#pickKnown").hidden=!lane; $("#pickRoam").hidden=st.tab!=="roam"; $("#pickPred").hidden=st.tab!=="predict";
  $("#sitCard").hidden=st.tab==="bans"||st.tab==="predict";
  if(lane){drawGrid(); st.enemy[lane]?drawVs(lane,st.enemy[lane]):drawBlind(lane);}
  else if(st.tab==="roam"){drawChips();drawRoam();}
  else if(st.tab==="predict"){drawTeams();drawPGrid();drawPred();}
  else drawBans();
  if(SIT[st.tab]) $("#sit").innerHTML=SIT[st.tab].map(([en,t])=>`<div>${ico(en)}<p><b>${esc(IT[en][0])}</b>${esc(t)}</p></div>`).join("");
  setHash();
  if(scroll){
    const smooth=!matchMedia("(prefers-reduced-motion: reduce)").matches;
    $("#result").scrollIntoView({behavior:smooth?"smooth":"auto",block:"start"});
  }
}
function fromHash(){
  const h=location.hash.slice(1); if(!h) return false;
  if(h==="bans"||h==="draft"){st.tab="bans";return true;}
  if(h==="roam"||h.startsWith("roam-")){st.tab="roam";return true;}
  if(h==="predict"||h.startsWith("predict-")){st.tab="predict";
    if(h.length>8){const seen=new Set(), take=x=>(x||"").split(".").filter(id=>H[id]&&!seen.has(id)&&seen.add(id)).slice(0,5);
      const [u,t]=h.slice(8).split("_"); st.pred.us=take(u); st.pred.them=take(t);
      st.pred.side=st.pred.us.length<5?"us":"them"; st.pred.edit=false;}
    return true;}
  if(h==="gold"||h==="exp"){st.tab=h;return true;}
  if(EG[h]){st.tab="gold";st.enemy.gold=h;return true;}
  const i=h.indexOf("-"); if(i<0) return false;
  const lane=h.slice(0,i), rest=h.slice(i+1);
  if(lane!=="gold"&&lane!=="exp"){st.tab="gold";return true;}   // старые ссылки на мид и лес
  st.tab=lane; st.enemy[lane]=LANES[lane].E[rest]?rest:null; return true;
}

document.querySelector(".switches").addEventListener("click",e=>{
  const b=e.target.closest("[data-tab]"); if(!b) return;
  st.tab=b.dataset.tab; st.pick=0; $("#q").value=""; draw(false);
});
$("#grid").addEventListener("click",e=>{const b=e.target.closest(".chip"); if(!b) return;
  const lane=laneOf(), id=b.dataset.id; st.enemy[lane]=st.enemy[lane]===id?null:id; st.pick=0; $("#q").value=""; draw(true);});
$("#unknownRow").addEventListener("click",e=>{if(e.target.id==="unk"){st.enemy[laneOf()]=null;st.pick=0;draw(false);}});
$("#empty").addEventListener("click",e=>{const b=e.target.closest("[data-golane]"); if(!b) return;
  st.tab=b.dataset.golane; st.enemy[st.tab]=b.dataset.id; st.pick=0; $("#q").value=""; draw(true);});
$("#pickRoam").addEventListener("click",e=>{const b=e.target.closest("button"); if(!b) return;
  if(b.dataset.chipclear){st.chips.clear();}
  else if(b.dataset.chip){const k=b.dataset.chip; st.chips.has(k)?st.chips.delete(k):st.chips.add(k);}
  else return;
  st.pick=0; drawChips(); drawRoam();});
function predRedraw(scroll){drawTeams();drawPGrid();drawPred();setHash();
  if(scroll){const smooth=!matchMedia("(prefers-reduced-motion: reduce)").matches;$("#result").scrollIntoView({behavior:smooth?"smooth":"auto",block:"start"});}}
$("#pgrid").addEventListener("click",e=>{const b=e.target.closest(".chip"); if(!b) return;
  const was=predFull(); predTap(b.dataset.id); $("#pq").value=""; predRedraw(!was&&predFull());});
$("#pseg").addEventListener("click",e=>{const b=e.target.closest("[data-f]"); if(!b) return;
  st.pred.f=b.dataset.f; $("#pq").value=""; drawPGrid();});
$("#pq").addEventListener("input",drawPGrid);
$("#teams").addEventListener("click",e=>{const b=e.target.closest("button"); if(!b) return; const d=b.dataset, P=st.pred;
  if(d.rm){predTap(d.id);}
  else if(d.side){P.side=d.side; if(predFull()) P.edit=true;}
  else if(d.swap){[P.us,P.them]=[P.them,P.us]; P.side=P.us.length<5?"us":"them";}
  else if(d.clear){P.us=[];P.them=[];P.side="us";P.edit=false;$("#pq").value="";}
  else if(d.edit){P.edit=!P.edit;}
  else if(d.go){predRedraw(true);return;}
  else return;
  predRedraw(false);});
$("#result").addEventListener("click",e=>{
  const a=e.target.closest("button"); if(!a) return;
  const d=a.dataset;
  if(d.i!=null){st.pick=+d.i;draw(false);return;}
  if(d.banpick){st.ban.add(d.banpick);st.pick=0;draw(false);return;}
  if(d.unban){st.ban.delete(d.unban);draw(false);return;}
  if(d.ban){st.ban.has(d.ban)?st.ban.delete(d.ban):st.ban.add(d.ban);st.pick=0;drawBans();return;}
  if(d.reset){st.ban.clear();st.pick=0;if($("#bq"))$("#bq").value="";drawBans();return;}
  if(d.tab){st.tab=d.tab;st.pick=0;draw(true);}
});
$("#result").addEventListener("input",e=>{
  if(e.target.id!=="bq") return;
  const pos=e.target.selectionStart; drawBans();
  const q=$("#bq"); if(q){q.focus(); try{q.setSelectionRange(pos,pos);}catch(_){}}
});
$("#q").addEventListener("input",drawGrid);
addEventListener("hashchange",()=>{if(fromHash()){st.pick=0;draw(false);}});
fromHash(); draw(false);
