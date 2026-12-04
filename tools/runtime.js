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
// свои тиры: по винрейту героя на Мифической чести за 7 дней (один на все линии)
const TIERS=[["S",54],["A",52],["B",50],["C",48],["D",-Infinity]];
const TIER_TAG={S:"w",A:"m",B:"k",C:"k",D:"r"};
const tierOf=id=>TIERS.find(([,min])=>wrOf(id)>=min)[0];
const pickOf=id=>Math.max(0,popOf(id)-banOf(id));
const fewGames=id=>pickOf(id)<0.2;   // берут реже чем в 0,2% игр — винрейт по малому числу матчей
const tierBadge=id=>{const t=tierOf(id);return `<i class="tr t${t}" aria-label="${t}-тир">${t}</i>`;};
const avaT=id=>`<span class="avw">${ava(id)}${tierBadge(id)}</span>`;
const tierTag=id=>{const t=tierOf(id);return `<span class="tag ${TIER_TAG[t]}">${t}-тир${fewGames(id)?" · мало игр":""}</span>`;};
function tierBlock(ids,title){
  const rows=TIERS.map(([t])=>[t,ids.filter(id=>tierOf(id)===t).sort((a,b)=>wrOf(b)-wrOf(a))]).filter(([,xs])=>xs.length);
  return `<div><h2 class="sp">${title}</h2><div class="tiers">${rows.map(([t,xs])=>`<div class="tierrow"><i class="tr t${t}">${t}</i><span>${xs.map(id=>`${star(id)}${esc(H[id][0])}${fewGames(id)?"<sup>?</sup>":""}`).join(", ")}</span></div>`).join("")}</div>
    <p class="note">Свои тиры по винрейту на Мифической чести за 7 дней: S — от 54%, A — от 52%, B — от 50%, C — от 48%, D — ниже.${ids.some(fewGames)?" Знак ? — героя берут редко, винрейт посчитан по малому числу игр.":""} Тир — сила героя в патче, а не контрпик.</p></div>`;
}
const TITLE={gold:"линии золота",exp:"линии опыта",roam:"для роума",bans:"и баны",my:"и мой журнал",chat:"и фразы для чата"};
const RU2ID={};for(const k in H)RU2ID[H[k][0]]=k;
const wrOf=id=>MH[id]?MH[id][0]:50;
const banOf=id=>MH[id]?MH[id][1]:0;
const popOf=id=>POP[id]||0;
const TABS=["gold","exp","roam","bans","my","chat"];   // мид и лес спрятаны: данные остались, вкладок нет

const st={tab:"gold",enemy:{gold:null,exp:null},pick:0,ban:new Set(),roamSel:null,
  jr:{h:null,e:null,eSet:false,lane:null,msg:"",undo:0,io:"",confirmClear:false},poolLane:"gold",
  chatTheme:"team",chatRole:null};

// ---------- мой пул и журнал матчей: хранятся только в этом браузере ----------
const STORE_KEY="mlbbHelper.v1";
const my={pool:new Set(),pl:{},games:[],last:null};   // pl — на какой линии герой в пуле; last — последний выбранный соперник по линии: {id,lane,t}
let storeOk=true;
function cleanGames(a){
  return (Array.isArray(a)?a:[]).filter(g=>g&&H[g.h]&&(g.w===0||g.w===1)&&+g.t>0)
    .map(g=>({t:+g.t,h:g.h,w:g.w,e:g.e&&H[g.e]?g.e:null,l:g.l&&LANES[g.l]?g.l:null})).sort((a,b)=>a.t-b.t);
}
function loadMy(){
  try{
    const x=JSON.parse(localStorage.getItem(STORE_KEY)||"{}")||{};
    my.pool=new Set((x.pool||[]).filter(id=>H[id]));
    my.pl={}; for(const k in (x.pl||{})) if(my.pool.has(k)&&LANES[x.pl[k]]) my.pl[k]=x.pl[k];
    my.games=cleanGames(x.games);
    const L=x.last; my.last=L&&H[L.id]&&(L.lane==="gold"||L.lane==="exp")&&+L.t>0?L:null;
    storeOk=true;
  }catch(e){storeOk=false;}
}
function saveMy(){
  try{localStorage.setItem(STORE_KEY,JSON.stringify({v:1,pool:[...my.pool],pl:my.pl,games:my.games,last:my.last}));storeOk=true;}
  catch(e){storeOk=false;}
  return storeOk;
}
const isMine=id=>my.pool.has(id);
const star=id=>isMine(id)?"★ ":"";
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
    if(meas>=MIN_EDGE) out.push({id:c,meas,mech:false,pe,mine:isMine(c)});
    else if(mech&&meas>=0) out.push({id:c,meas:0,mech:true,pe,mine:isMine(c)});
  }
  // твои герои из пула — первыми: контрпик, на котором не умеешь играть, не поможет
  return out.sort((a,b)=>(b.mine-a.mine)||(b.meas-a.meas)||(wrOf(b.id)-wrOf(a.id)));
}
// мета патча: самые сильные герои линии, которых этот соперник не контрит; твои герои из пула — первыми
function metaOf(lane,e){
  const ok=c=>c!==e&&!st.ban.has(c)&&(!e||net(c,e)>=0), byWr=(a,b)=>wrOf(b)-wrOf(a);
  const mine=poolOf(lane).filter(c=>ok(c)&&isMine(c)).sort(byWr);
  const meta=poolOf(lane).filter(c=>ok(c)&&!isMine(c)).sort(byWr).slice(0,5);
  return [...mine,...meta].map(c=>({id:c,meas:e?net(c,e):0,mech:false,pe:null,meta:true,mine:isMine(c)}));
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
const recLink=id=>`<button class="link rec" type="button" data-rec="${id}">Сыграл? Записать результат: ${esc(H[id][0])}</button>`;
const edgeTxt=x=>x.meta?`винрейт ${num(wrOf(x.id))}%`:x.mech?"контрит механикой умений":`${fmt(x.meas)} в матчапе · ≈${num(wrOf(x.id)+x.meas)}% побед`;
function pickList(list){
  return `<ul class="bans">${list.map((x,i)=>{const on=i===st.pick, b=banOf(x.id);
    return `<li><button type="button" class="banrow pk" data-i="${i}" aria-pressed="${on}">${avaT(x.id)}<span class="bn"><b>${star(x.id)}${esc(H[x.id][0])}</b><small>${x.mine?"твой пул · ":""}${esc(edgeTxt(x))}${b>=20?` · банят в ${Math.round(b)}%`:""}</small></span><span class="mk">${on?"выбран":"смотреть"}</span></button></li>`;}).join("")}</ul>`;
}
function drawGrid(){
  const lane=laneOf(), q=$("#q").value.trim().toLowerCase(), sel=st.enemy[lane];
  const ids=poolOf(lane).slice().sort((a,b)=>popOf(b)-popOf(a)).filter(id=>!q||matches(id,q));
  $("#grid").innerHTML=ids.map(id=>{const bn=st.ban.has(id);
    return `<button class="chip${bn?" banned":""}" type="button" data-id="${id}" aria-pressed="${id===sel}">${avaT(id)}<span>${esc(H[id][0])}${bn?"<small>в бане</small>":""}</span></button>`;}).join("");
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
  const why=x.meta?(x.meas>0?"Прямым контрпиком не считается, но по статистике этот матчап ему немного удобнее."
      :x.mine?"Прямого контрпика к этому сопернику нет. Это твой герой, и соперник его не контрит.":"Прямого контрпика к этому сопернику нет. Это сильный герой патча, и соперник его не контрит.")
    :(mu&&mu.w)||(x.pe&&x.pe[2])||"По статистике выигрывает этот матчап.";
  const tag=x.meta?`<span class="tag k">мета патча</span>`:x.mech?`<span class="tag k">по механике</span>`:`<span class="tag m">${fmt(x.meas)}</span>`;
  const flat=d.ph.every(v=>v===0);
  const shown=new Set(list.map(y=>y.id)), others=poolOf(lane).filter(y=>isMine(y)&&y!==e&&!shown.has(y));
  const mineBlock=others.length?`<div><h2 class="sp">Остальные твои герои против соперника</h2><div class="rows">${others.map(y=>{const v=net(y,e), banned=st.ban.has(y);
      return `<span class="pill${!banned&&v<=-MIN_EDGE?" bad":""}">${esc(H[y][0])}<i>${banned?"в бане":v<=-MIN_EDGE?sgn(v)+" · невыгодно":v>=MIN_EDGE?sgn(v):"ровно"}</i></span>`;}).join("")}</div></div>`:"";
  $("#result").innerHTML=`${bannedLine()}
    <div class="versus">Против: <b>${esc(H[e][0])}</b>${st.ban.has(e)?` <span class="tag k">в бане</span>`:""}</div>
    <div><h2 class="sp">${hasC?"Прямые контрпики":"Прямого контрпика нет — сильные герои патча"}</h2>${pickList(list)}</div>
    ${mineBlock}
    <div class="verdict">${ava(c,true)}<span class="name">Бери: ${esc(H[c][0])}</span>${tag}${tierTag(c)}${x.mine?`<span class="tag w">твой пул</span>`:""}</div>
    <p class="why">${esc(why)}</p>
    ${recLink(c)}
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
    <div><h2 class="sp">${list.some(y=>y.mine)?"Твои герои и сильные герои патча":"Сильные герои патча на "+(lane==="gold"?"линии золота":"линии опыта")}</h2>${pickList(list)}</div>
    <div class="verdict">${ava(c,true)}<span class="name">${esc(H[c][0])}</span>${tierTag(c)}<span class="tag k">${num(wrOf(c))}% побед</span>${isMine(c)?`<span class="tag w">твой пул</span>`:""}</div>
    <p class="why">${cnt.length?`Его контрит на линии ${esc(H[cnt[0]][0])} — если соперник уже открыт и это не он, бери смело.`:"Прямых контрпиков на линии у него нет: можно брать, не видя соперника."}</p>
    ${recLink(c)}
    ${banWarn(c)}${banButton(c)}
    ${pc.play?`<div><h2 class="sp">Как играть: ${esc(H[c][0])}</h2><p class="why">${esc(pc.play)}</p>${comboBlock(c)}</div>`:""}
    ${cnt.length?`<div><h2 class="sp">Кто его контрит на линии</h2><div class="rows">${cnt.map(y=>`<span class="pill bad">${esc(H[y][0])}<i>−${num(net(y,c))}</i></span>`).join("")}</div></div>`:""}
    ${buildBlock(c,lane)}
    <p class="note">Как только увидишь соперника по линии, выбери его в списке выше: покажу прямые контрпики.</p>
    ${tierBlock(poolOf(lane),"Тир-лист "+(lane==="gold"?"линии золота":"линии опыта"))}`;
}

// ---------- роум: метовые герои + ситуация ----------
// ---------- роум: мои роумеры и метовые роумеры патча ----------
const ROAM_M={}; ROAM_META.forEach(m=>ROAM_M[m.id]=m);
function roamLists(){
  const byWr=(a,b)=>wrOf(b)-wrOf(a);
  return {mine:poolOf("roam").filter(isMine).sort(byWr), meta:ROAM_META.map(m=>m.id).filter(id=>!isMine(id)).sort(byWr)};
}
function drawRoam(){
  const {mine,meta}=roamLists(), free=[...mine,...meta].filter(id=>!st.ban.has(id));
  // выбор запоминается, только если герой нажат вручную; иначе — первый свободный из моих, потом из метовых
  const c=free.includes(st.roamSel)?st.roamSel:(free[0]||null), m=c&&ROAM_M[c];
  const rowOf=id=>{const on=st.ban.has(id), sel=id===c;
    return `<li><button type="button" class="banrow${on?"":" pk"}" ${on?`data-unban="${id}"`:`data-rsel="${id}"`} aria-pressed="${on||sel}">${avaT(id)}<span class="bn"><b>${esc(H[id][0])}</b><small>винрейт ${num(wrOf(id))}%${banOf(id)>=20?` · банят в ${Math.round(banOf(id))}%`:""}</small></span><span class="mk">${on?"в бане":sel?"выбран":"смотреть"}</span></button></li>`;};
  $("#result").innerHTML=`
    <div><h2 class="sp">Мои роумеры</h2>${mine.length?`<ul class="bans">${mine.map(rowOf).join("")}</ul>`
      :`<p class="note">Пока пусто: отметь своих роумеров в пуле на вкладке «Мои», и они появятся здесь первыми. <button class="link" type="button" data-tab="my">Открыть «Мои»</button></p>`}</div>
    <div><h2 class="sp">Метовые роумеры патча</h2><ul class="bans">${meta.map(rowOf).join("")}</ul></div>
    ${c?`<div class="verdict" id="rcard">${ava(c,true)}<span class="name">${esc(H[c][0])}</span>${tierTag(c)}<span class="tag k">${num(wrOf(c))}% побед</span>${isMine(c)?`<span class="tag w">твой пул</span>`:""}</div>
    ${m?`<p class="why">${esc(m.when)}</p>`:""}
    ${m||COMBO[c]?`<div><h2 class="sp">Как играть</h2>${m?`<p class="why">${esc(m.play)}</p>`:""}${comboBlock(c)}</div>`:""}
    ${buildBlock(c,"roam")}
    ${recLink(c)}`
    :`<p class="why">Все эти роумеры в бане: нажми на героя, чтобы снять бан.</p>`}`;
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
  const threats=poolThreats();
  $("#result").innerHTML=`
    <div><h2 class="sp">Кого банить на Мифической чести (25–49 звёзд)</h2>
      <p class="note">Каждая команда банит 5 героев. Отмечать баны не обязательно: если отметишь, эти герои пропадут из советов на всех вкладках.</p></div>
    ${threats.length?`<div><h2 class="sp">Опасны для твоих героев</h2><ul class="bans">${threats.map(t=>{const on=st.ban.has(t.id);
      return `<li><button type="button" class="banrow" data-ban="${t.id}" aria-pressed="${on}">${avaT(t.id)}<span class="bn"><b>${esc(H[t.id][0])}</b><small>${t.vs.length?"контрит: "+t.vs.map(([p,v])=>esc(H[p][0])+" "+sgn(v)).join(", "):""}${t.j?`${t.vs.length?" · ":""}по журналу ты ${t.j} против него`:""}</small></span><span class="mk">${on?"в бане":"бан"}</span></button></li>`;}).join("")}</ul>
      <p class="note">Если твой бан свободен, бань отсюда: эти герои мешают именно твоему пулу.</p></div>`:""}
    <div class="next"><span>Следующий бан:</span> ${next.map(id=>`<b>${esc(H[id][0])}</b>`).join(", ")}</div>
    <ul class="bans">${list.map(id=>{const g=banGroup(id),[w,b]=MH[id],on=st.ban.has(id);
      return `<li><button type="button" class="banrow" data-ban="${id}" aria-pressed="${on}">${avaT(id)}<span class="bn"><b>${esc(H[id][0])}</b><small>винрейт ${num(w)}% · банят в ${Math.round(b)}%</small></span>${g?`<span class="tag ${g[1]}">${g[0]}</span>`:""}<span class="mk">${on?"в бане":"бан"}</span></button></li>`;}).join("")}</ul>
    <div><h2 class="sp">Отметить другого героя в бане</h2>
      <input id="bq" type="search" placeholder="Имя героя" autocomplete="off" aria-label="Найти героя для бана" value="${esc(bq)}">
      <div class="alts" id="bfound">${found.map(id=>`<button class="alt" type="button" data-ban="${id}" aria-pressed="${st.ban.has(id)}">${ava(id)}${esc(H[id][0])}<span class="e">${st.ban.has(id)?"в бане":"бан"}</span></button>`).join("")}</div></div>
    ${st.ban.size?`<button class="link" type="button" data-reset="1">Новый матч: снять все баны</button>`:""}`;
}

// ---------- вкладка «Мои»: запись матча, статистика, пул ----------
const HERO_LANES=["gold","exp","roam","mid","jungle"];
const heroLane=id=>HERO_LANES.find(l=>LANES[l].order.includes(id))||null;
const plural=(n,f)=>{const a=n%10,b=n%100;return f[a===1&&b!==11?0:a>=2&&a<=4&&(b<10||b>=20)?1:2];};
const nGames=n=>n+" "+plural(n,["игра","игры","игр"]);
const pct=(w,n)=>n?Math.round(w/n*100):0;
const LAST_TTL=60*60*1000;   // соперник, выбранный в драфте, подставляется в запись в течение часа
const MON=["янв","фев","мар","апр","мая","июн","июл","авг","сен","окт","ноя","дек"];
function when(t){
  const d=new Date(t), now=new Date(), hm=String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0");
  const day=x=>new Date(x.getFullYear(),x.getMonth(),x.getDate()).getTime(), dd=Math.round((day(now)-day(d))/864e5);
  return dd===0?"сегодня, "+hm:dd===1?"вчера, "+hm:d.getDate()+" "+MON[d.getMonth()]+", "+hm;
}
// соперник по линии из драфта: если недавно выбран на вкладке золота или опыта и герой с той же линии
function autoEnemy(h){
  const L=my.last;
  if(!h||!L||Date.now()-L.t>LAST_TTL||L.id===h) return null;
  return LANES[L.lane].order.includes(h)?L.id:null;
}
const jrEnemy=()=>st.jr.eSet?st.jr.e:autoEnemy(st.jr.h);
const ROLE3=["gold","exp","roam"];
const heroRoles=id=>ROLE3.filter(l=>LANES[l].order.includes(id));
const inLane=(id,l)=>!!l&&!!LANES[l]&&LANES[l].order.includes(id);
// на какой роли сыгран матч: выбрана вручную или пришла с вкладки → линия соперника из драфта → линия в пуле → основная линия героя
function jrLane(){
  const J=st.jr, h=J.h; if(!h) return null;
  if(inLane(h,J.lane)) return J.lane;
  const e=jrEnemy(); if(e&&my.last&&my.last.id===e&&inLane(h,my.last.lane)) return my.last.lane;
  if(inLane(h,my.pl[h])) return my.pl[h];
  return heroLane(h);
}
function jrRecord(w){
  const J=st.jr; if(!J.h) return null;
  const e=jrEnemy(), g={t:Date.now(),h:J.h,w:w?1:0,e:e||null,l:jrLane()};
  if(my.games.length&&my.games[my.games.length-1].t>=g.t) g.t=my.games[my.games.length-1].t+1;
  my.games.push(g);
  if(e&&my.last&&my.last.id===e) my.last=null;   // соперник использован — в следующую запись не подставлять
  saveMy();
  J.msg=`Записано: ${H[g.h][0]} — ${g.w?"победа":"поражение"}${e?` (соперник: ${H[e][0]})`:""}.`;
  J.undo=g.t; J.e=null; J.eSet=false; J.lane=null; J.confirmClear=false;
  return g;
}
function jrUndo(t){
  my.games=my.games.filter(g=>g.t!==t); saveMy();
  st.jr.msg="Запись отменена."; st.jr.undo=0;
}
function drawJr(){
  const J=st.jr, q=$("#jq").value.trim().toLowerCase();
  if(!J.h&&my.games.length){J.h=my.games[my.games.length-1].h;J.eSet=false;}
  const chip=id=>`<button class="chip" type="button" data-jh="${id}" aria-pressed="${id===J.h}">${avaT(id)}<span>${esc(H[id][0])}</span></button>`;
  const pool=[...my.pool].sort((a,b)=>popOf(b)-popOf(a));
  if(J.h&&!my.pool.has(J.h)) pool.unshift(J.h);
  $("#jrPool").innerHTML=pool.length?pool.map(chip).join("")
    :`<p class="note">Отметь свой пул внизу страницы — тогда твои герои будут здесь, и запись займёт два нажатия. А пока найди героя через поиск.</p>`;
  const found=q?Object.keys(H).filter(id=>matches(id,q)&&!pool.includes(id)).sort((a,b)=>popOf(b)-popOf(a)).slice(0,9):[];
  $("#jgrid").innerHTML=found.map(chip).join("")||(q&&!pool.some(id=>matches(id,q))?`<p class="note">Такого героя нет. Попробуй другое написание.</p>`:"");
  const e=jrEnemy();
  const roles=J.h?heroRoles(J.h):[], cur=jrLane();
  $("#jrSel").innerHTML=J.h?`Герой: <b>${esc(H[J.h][0])}</b>${e?` · соперник на линии: <b>${esc(H[e][0])}</b> <button class="link" type="button" data-noe="1">убрать</button>`:""}
    ${roles.length>1?`<div class="jrrole"><span>Роль:</span>${roles.map(l=>`<button class="tog" type="button" data-jl="${l}" aria-pressed="${l===cur}">${LANE_NAME[l]}</button>`).join("")}</div>`:""}`
    :"Выбери героя, на котором играл, и нажми результат.";
  $("#jrWin").disabled=!J.h; $("#jrLoss").disabled=!J.h;
  $("#jrMsg").hidden=!J.msg;
  $("#jrMsg").innerHTML=J.msg?`${esc(J.msg)}${J.undo?` <button class="link" type="button" data-undo="${J.undo}">Отменить</button>`:""}`:"";
}
function drawMyStats(){
  const G=my.games, n=G.length, J=st.jr;
  const io=`<div class="trow">${n&&canExport()?`<button class="link" type="button" data-export="1">Скачать копию</button>`:""}<label class="link" for="jfile">Загрузить копию</label>${n?`<button class="link" type="button" data-clear="1">Очистить журнал</button>`:""}</div>
    ${J.confirmClear?`<div class="next">Удалить все записи (${nGames(n)})? <button class="link" type="button" data-clearyes="1">Да, удалить</button> <button class="link" type="button" data-clearno="1">Отмена</button></div>`:""}
    ${J.io?`<p class="note">${esc(J.io)}</p>`:""}
    <p class="note">${storeOk?"Записи и пул хранятся только в этом браузере на этом телефоне. Чтобы не потерять их, добавь сайт на главный экран и иногда скачивай копию.":"Браузер не даёт сохранять данные (например, в приватном режиме): записи пропадут, когда закроешь страницу."}</p>`;
  if(!n){
    $("#result").innerHTML=`<div><h2 class="sp">Моя статистика</h2><p class="why">Пока нет записей. После каждой игры отмечай героя и результат — через 10–20 игр здесь будет видно, на ком и против кого ты реально выигрываешь.</p></div>${io}`;
    return;
  }
  const w=G.filter(g=>g.w).length, l10=G.slice(-10), w10=l10.filter(g=>g.w).length;
  let streak=0; const sw=G[n-1].w; for(let i=n-1;i>=0&&G[i].w===sw;i--) streak++;
  const by=key=>{const m=new Map(); for(const g of G){const k=key(g); if(!k) continue; const r=m.get(k)||{k,n:0,w:0}; r.n++; r.w+=g.w; m.set(k,r);} return [...m.values()];};
  const heroes=by(g=>g.h).sort((a,b)=>b.n-a.n||pct(b.w,b.n)-pct(a.w,a.n));
  const roles=by(g=>g.l||heroLane(g.h)).sort((a,b)=>b.n-a.n);
  const foes=by(g=>g.e).filter(r=>r.n>=2).sort((a,b)=>(b.n-b.w)-(a.n-a.w)||b.n-a.n).slice(0,8);
  const tips=[];
  if(n<10) tips.push(`Пока ${nGames(n)} — для выводов мало. После 10–20 игр картина станет надёжнее.`);
  const solid=heroes.filter(r=>r.n>=5), byWr=solid.slice().sort((a,b)=>pct(b.w,b.n)-pct(a.w,a.n));
  const best=byWr[0], worst=byWr[byWr.length-1];
  if(best&&pct(best.w,best.n)>=55) tips.push(`Лучше всего у тебя идёт ${H[best.k][0]}: ${best.w} из ${best.n}. Бери чаще.`);
  if(worst&&worst!==best&&pct(worst.w,worst.n)<=40) tips.push(`Хуже всего идёт ${H[worst.k][0]}: ${worst.w} из ${worst.n}. Возьми паузу на этом герое или убери его из пула.`);
  const hard=foes.find(r=>r.n>=3&&r.w/r.n<=0.34);
  if(hard) tips.push(`Тяжёлый соперник — ${H[hard.k][0]}: ${hard.w}–${hard.n-hard.w}. Выбери его на вкладке своей линии: там прямые контрпики и план на матчап. В драфте его стоит банить.`);
  const cls=r=>r.n<5?"few":pct(r.w,r.n)>=55?"up":pct(r.w,r.n)<=45?"dn":"";
  const row=(label,r)=>`<li><span class="sn"><b>${label}</b><small>${nGames(r.n)} · ${r.w}–${r.n-r.w}${r.n<5?" · мало игр":""}</small></span><span class="wr ${cls(r)}">${pct(r.w,r.n)}%</span></li>`;
  $("#result").innerHTML=`
    <div><h2 class="sp">Моя статистика</h2>
      <div class="kpis"><div><b>${n}</b>${plural(n,["игра","игры","игр"])}</div><div><b>${pct(w,n)}%</b>побед</div><div><b>${w10}–${l10.length-w10}</b>последние ${l10.length}</div></div></div>
    ${streak>=2?`<p class="note">Серия: ${streak} ${sw?plural(streak,["победа","победы","побед"]):plural(streak,["поражение","поражения","поражений"])} подряд.${sw?"":" Если играешь на тильте — сделай перерыв."}</p>`:""}
    ${tips.length?`<ul class="plain">${tips.map(t=>`<li>${esc(t)}</li>`).join("")}</ul>`:""}
    ${roles.length>1?`<div><h2 class="sp">По ролям</h2><ul class="stat">${roles.map(r=>row(LANE_NAME[r.k],r)).join("")}</ul></div>`:""}
    <div><h2 class="sp">По героям</h2><ul class="stat">${heroes.map(r=>row(`${ava(r.k)} ${esc(H[r.k][0])}`,r)).join("")}</ul></div>
    ${foes.length?`<div><h2 class="sp">Соперники на линии</h2><ul class="stat">${foes.map(r=>row(`${ava(r.k)} ${esc(H[r.k][0])}`,r)).join("")}</ul>
      <p class="note">Твой винрейт против этих героев. Соперник записывается сам, если перед игрой выбрал его на вкладке своей линии.</p></div>`:""}
    <div><h2 class="sp">Последние игры</h2><ul class="stat">${G.slice(-10).reverse().map(g=>`<li>${ava(g.h)}<span class="sn"><b>${esc(H[g.h][0])}</b><small>${when(g.t)}${g.e?" · соперник: "+esc(H[g.e][0]):""}</small></span><span class="wr ${g.w?"up":"dn"}">${g.w?"победа":"поражение"}</span><button class="link x" type="button" data-del="${g.t}" aria-label="Удалить запись: ${esc(H[g.h][0])}, ${when(g.t)}">×</button></li>`).join("")}</ul></div>
    ${io}`;
}
const POOL_LANES=[["gold","Золото"],["exp","Опыт"],["roam","Роум"]];
function drawPool(){
  const q=$("#poolq").value.trim().toLowerCase(), L=st.poolLane, P=[...my.pool];
  $("#poolSeg").innerHTML=POOL_LANES.map(([k,t])=>`<button type="button" data-pl="${k}" aria-pressed="${!q&&L===k}">${t}</button>`).join("");
  const ids=(q?Object.keys(H).filter(id=>matches(id,q)):poolOf(L)).slice().sort((a,b)=>popOf(b)-popOf(a));
  $("#poolGrid").innerHTML=ids.map(id=>`<button class="chip" type="button" data-pool="${id}" aria-pressed="${isMine(id)}">${avaT(id)}<span>${star(id)}${esc(H[id][0])}</span></button>`).join("")
    ||`<p class="note">Такого героя нет. Попробуй другое написание.</p>`;
  const groups=HERO_LANES.map(l=>[l,P.filter(id=>(inLane(id,my.pl[id])?my.pl[id]:heroLane(id))===l)]).filter(([,xs])=>xs.length);
  $("#poolNow").innerHTML=P.length?`<b>В пуле ${P.length}:</b> ${groups.map(([l,xs])=>`${LANE_NAME[l]} — ${xs.map(id=>esc(H[id][0])).join(", ")}`).join("; ")}. Нажми на героя ещё раз, чтобы убрать.`
    :"Пул пуст. Нажми на героев, на которых уверенно играешь, — обычно хватает 2–3 на каждую роль.";
}
// сохранение копии: внутри Claude — через площадку (capability downloads), в обычном браузере — ссылкой на файл
let DL=null, dlState=typeof window!=="undefined"&&window.claude&&typeof window.claude.use==="function"?"wait":"blob";
if(dlState==="wait"){
  try{window.claude.use("downloads").then(ns=>{DL=ns;dlState=ns?"claude":"none";if(st.tab==="my")drawMyStats();},
    ()=>{dlState="none";if(st.tab==="my")drawMyStats();});}
  catch(e){dlState="none";}
}
const canExport=()=>dlState==="blob"||dlState==="claude";
async function exportMy(){
  const filename="mlbb-zhurnal-"+new Date().toISOString().slice(0,10)+".json";
  const data=JSON.stringify({app:"mlbb-helper",v:1,saved:new Date().toISOString(),pool:[...my.pool],pl:my.pl,games:my.games});
  if(dlState==="claude"){
    try{const r=await DL.save({filename,data}); st.jr.io=r&&r.status==="delivered"?"Копия передана.":"Копия сохранена: файл "+filename+".";}
    catch(e){
      const c=e&&e.code;
      st.jr.io=c==="declined"?"Сохранение отменено.":c==="rate_limited"?"Подожди пару секунд и нажми ещё раз."
        :c==="host_unavailable"?"Это приложение не умеет сохранять файлы: открой страницу в браузере.":"Сохранить файл здесь не получилось.";
      if(c!=="declined"&&c!=="rate_limited") dlState="none";
    }
    return;
  }
  try{
    const a=document.createElement("a");
    a.href=URL.createObjectURL(new Blob([data],{type:"application/json"}));
    a.download=filename; document.body.appendChild(a); a.click();
    setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1500);
    st.jr.io="Копия сохранена в загрузки: файл "+filename+".";
  }catch(e){st.jr.io="Этот браузер не дал скачать файл.";}
}
function importMy(text){
  let x; try{x=JSON.parse(text);}catch(e){return "Это не похоже на копию журнала.";}
  if(!x||!Array.isArray(x.games)) return "Это не похоже на копию журнала.";
  const seen=new Set(my.games.map(g=>g.t+":"+g.h)); let add=0, addP=0;
  for(const g of cleanGames(x.games)){const k=g.t+":"+g.h; if(!seen.has(k)){seen.add(k);my.games.push(g);add++;}}
  my.games.sort((a,b)=>a.t-b.t);
  for(const id of (Array.isArray(x.pool)?x.pool:[]))if(H[id]&&!my.pool.has(id)){my.pool.add(id);addP++;if(x.pl&&inLane(id,x.pl[id]))my.pl[id]=x.pl[id];}
  saveMy();
  return `Загружено: ${add} ${plural(add,["новая запись","новые записи","новых записей"])}${addP?`, героев в пул: ${addP}`:""}.`;
}
// герои, опасные для твоего пула: сумма их матчапов против твоих героев и тяжёлые соперники из журнала
function poolThreats(){
  if(!my.pool.size) return [];
  const mine=[...my.pool], jr=new Map();
  for(const g of my.games)if(g.e){const r=jr.get(g.e)||{n:0,w:0}; r.n++; r.w+=g.w; jr.set(g.e,r);}
  return Object.keys(MH).filter(x=>!isMine(x)).map(x=>{
      const vs=mine.map(p=>[p,net(x,p)]).filter(([,v])=>v>=MIN_EDGE).sort((a,b)=>b[1]-a[1]);
      const j=jr.get(x), jbad=j&&j.n>=3&&j.w/j.n<=0.34;
      return {id:x,s:vs.reduce((a,[,v])=>a+v,0)+(jbad?3:0),vs,j:jbad?`${j.w}–${j.n-j.w}`:""};})
    .filter(t=>(t.s>=2&&wrOf(t.id)>=48)||t.j).sort((a,b)=>b.s-a.s).slice(0,5);
}

// ---------- вкладка «Чат»: готовые короткие фразы, нажатие копирует ----------
const CHAT_ROLES=["roam","exp","gold"];
// роль для фраз о пати: выбрана вручную, иначе линия, где больше всего героев из пула (при равенстве — роум)
function chatRole(){
  if(CHAT_ROLE[st.chatRole]) return st.chatRole;
  const n=l=>[...my.pool].filter(id=>(inLane(id,my.pl[id])?my.pl[id]:heroLane(id))===l).length;
  return CHAT_ROLES.reduce((a,b)=>n(b)>n(a)?b:a);
}
const chatText=(m,role)=>m.replace(/\{(r|na|p)\}/g,(_,k)=>CHAT_ROLE[role][k]);
const usesRole=th=>th.groups.some(g=>g.m.some(m=>/\{(r|na|p)\}/.test(m)));
function drawChat(){
  const th=CHAT.find(x=>x.k===st.chatTheme)||CHAT[0], role=chatRole();
  $("#result").innerHTML=`
    <div class="seg" id="chatSeg" role="group" aria-label="Кому пишем">${CHAT.map(x=>`<button type="button" data-ct="${x.k}" aria-pressed="${x===th}">${esc(x.t)}</button>`).join("")}</div>
    <p class="note">${esc(th.hint)}</p>
    ${usesRole(th)?`<div class="jrrole"><span>Моя роль:</span>${CHAT_ROLES.map(l=>`<button class="tog" type="button" data-cr="${l}" aria-pressed="${l===role}">${LANE_NAME[l]}</button>`).join("")}</div>`:""}
    ${th.groups.map(g=>`<div><h2 class="sp">${esc(g.h)}</h2><ul class="msgs">${g.m.map(m=>{const t=chatText(m,role);
      return `<li><button type="button" class="msg" data-copy="${esc(t)}"><span class="mt">${esc(t)}</span><span class="mc" aria-hidden="true">${t.length}</span></button></li>`;}).join("")}</ul></div>`).join("")}
    <p class="note">Нажми на фразу — она скопируется. В игре зажми поле ввода чата и выбери «Вставить». Число справа — длина фразы: все короче ${CHAT_MAX} знаков, чтобы влезать в лимит чата.</p>`;
}
let toastT=0;
function toast(msg){
  const el=$("#toast"); if(!el) return;
  el.textContent=msg; el.classList.add("on");
  clearTimeout(toastT); toastT=setTimeout(()=>{el.classList.remove("on"); toastT=setTimeout(()=>{el.textContent="";},300);},2200);
}
async function copyText(t){
  try{ if(navigator.clipboard&&navigator.clipboard.writeText){ await navigator.clipboard.writeText(t); return true; } }catch(e){}
  // запасной путь для браузеров без доступа к буферу обмена
  try{
    const ta=document.createElement("textarea");
    ta.value=t; ta.setAttribute("readonly",""); ta.style.cssText="position:fixed;top:0;left:0;width:1px;height:1px;opacity:0";
    document.body.appendChild(ta); ta.select(); try{ta.setSelectionRange(0,t.length);}catch(_){}
    const ok=document.execCommand("copy"); ta.remove(); return !!ok;
  }catch(e){ return false; }
}
async function chatCopy(btn,t){
  const ok=await copyText(t);
  document.querySelectorAll(".msg.ok").forEach(b=>b.classList.remove("ok"));
  if(ok){
    btn.classList.add("ok"); setTimeout(()=>btn.classList.remove("ok"),2200);
    toast("Скопировано: "+t);
    return true;
  }
  // не дали скопировать: показываем фразу в поле и выделяем — можно скопировать вручную
  const li=btn.closest("li"); let inp=li&&li.querySelector("input");
  if(li&&!inp){inp=document.createElement("input"); inp.readOnly=true; inp.className="mfall"; inp.setAttribute("aria-label","Фраза для копирования"); li.appendChild(inp);}
  if(inp){inp.value=t; inp.focus(); inp.select(); try{inp.setSelectionRange(0,t.length);}catch(_){}}
  toast("Не скопировалось само: фраза выделена, скопируй её вручную");
  return false;
}

// ---------- отрисовка и адрес ----------
function setHash(){
  const lane=laneOf(), h=lane&&st.enemy[lane]?lane+"-"+st.enemy[lane]:st.tab;
  try{ if(location.hash!=="#"+h) history.replaceState(null,"","#"+h); }catch(e){ try{location.hash=h;}catch(_){} }
}
function draw(scroll){
  document.querySelectorAll("[data-tab]").forEach(b=>{if(b.closest(".switches"))b.setAttribute("aria-pressed",b.dataset.tab===st.tab);});
  $("#laneTitle").textContent=TITLE[st.tab];
  const lane=laneOf();
  $("#pickKnown").hidden=!lane;
  $("#pickMy").hidden=st.tab!=="my"; $("#poolCard").hidden=st.tab!=="my"; $("#sitCard").hidden=!lane;   // сборка по ситуации — только на золоте и опыте
  if(lane){drawGrid(); st.enemy[lane]?drawVs(lane,st.enemy[lane]):drawBlind(lane);}
  else if(st.tab==="roam"){drawRoam();}
  else if(st.tab==="my"){drawJr();drawMyStats();drawPool();}
  else if(st.tab==="chat"){drawChat();}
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
  if(h==="my"){st.tab="my";return true;}
  if(h==="chat"){st.tab="chat";return true;}
  if(h==="roam"||h.startsWith("roam-")){st.tab="roam";return true;}
  if(h==="gold"||h==="exp"){st.tab=h;return true;}
  if(EG[h]){st.tab="gold";st.enemy.gold=h;return true;}
  const i=h.indexOf("-"); if(i<0) return false;
  const lane=h.slice(0,i), rest=h.slice(i+1);
  if(lane!=="gold"&&lane!=="exp"){st.tab="gold";return true;}   // старые ссылки на мид, лес и прогноз
  st.tab=lane; st.enemy[lane]=LANES[lane].E[rest]?rest:null; return true;
}

document.querySelector(".switches").addEventListener("click",e=>{
  const b=e.target.closest("[data-tab]"); if(!b) return;
  st.tab=b.dataset.tab; st.pick=0; $("#q").value=""; draw(false);
});
$("#grid").addEventListener("click",e=>{const b=e.target.closest(".chip"); if(!b) return;
  const lane=laneOf(), id=b.dataset.id; st.enemy[lane]=st.enemy[lane]===id?null:id; st.pick=0; $("#q").value="";
  if(st.enemy[lane]){my.last={id,lane,t:Date.now()};saveMy();}
  draw(true);});
$("#unknownRow").addEventListener("click",e=>{if(e.target.id==="unk"){st.enemy[laneOf()]=null;st.pick=0;draw(false);}});
$("#empty").addEventListener("click",e=>{const b=e.target.closest("[data-golane]"); if(!b) return;
  st.tab=b.dataset.golane; st.enemy[st.tab]=b.dataset.id; st.pick=0; $("#q").value="";
  my.last={id:b.dataset.id,lane:st.tab,t:Date.now()}; saveMy(); draw(true);});
$("#result").addEventListener("click",e=>{
  const a=e.target.closest("button"); if(!a) return;
  const d=a.dataset;
  if(d.i!=null){st.pick=+d.i;draw(false);return;}
  if(d.rsel){st.roamSel=d.rsel;drawRoam();const smooth=!matchMedia("(prefers-reduced-motion: reduce)").matches;
    const card=$("#rcard"); if(card) card.scrollIntoView({behavior:smooth?"smooth":"auto",block:"start"}); return;}
  if(d.banpick){st.ban.add(d.banpick);st.pick=0;draw(false);return;}
  if(d.unban){st.ban.delete(d.unban);draw(false);return;}
  if(d.ban){st.ban.has(d.ban)?st.ban.delete(d.ban):st.ban.add(d.ban);st.pick=0;drawBans();return;}
  if(d.reset){st.ban.clear();st.pick=0;if($("#bq"))$("#bq").value="";drawBans();return;}
  if(d.tab){st.tab=d.tab;st.pick=0;draw(true);return;}
  // чат
  if(d.ct){st.chatTheme=d.ct;drawChat();return;}
  if(d.cr){st.chatRole=d.cr;drawChat();return;}
  if(d.copy!=null){chatCopy(a,d.copy);return;}
  // журнал
  const J=st.jr;
  if(d.rec){const lane=laneOf(); J.h=d.rec; J.e=lane?st.enemy[lane]:null; J.eSet=true; J.lane=st.tab==="roam"?"roam":lane; J.msg=""; J.undo=0;
    st.tab="my"; st.pick=0; $("#jq").value=""; draw(false); $("#pickMy").scrollIntoView({block:"start"}); return;}
  if(d.del){jrUndo(+d.del); J.msg=""; drawJr(); drawMyStats(); return;}
  if(d.export){exportMy().then(drawMyStats); return;}
  if(d.clear){J.confirmClear=true; drawMyStats(); return;}
  if(d.clearyes){my.games=[]; saveMy(); J.confirmClear=false; J.io="Журнал очищен."; J.msg=""; J.undo=0; drawJr(); drawMyStats(); return;}
  if(d.clearno){J.confirmClear=false; drawMyStats(); return;}
});
$("#pickMy").addEventListener("click",e=>{
  const b=e.target.closest("button"); if(!b) return; const d=b.dataset, J=st.jr;
  if(d.jh){J.h=d.jh; J.eSet=false; J.lane=null; J.msg=""; J.undo=0; $("#jq").value="";}
  else if(d.jl){J.lane=d.jl;}
  else if(d.noe){J.e=null; J.eSet=true;}
  else if(d.res!=null){if(!jrRecord(d.res==="1")) return; J.io=""; drawMyStats();}
  else if(d.undo){jrUndo(+d.undo); drawMyStats();}
  else return;
  drawJr();
});
$("#jq").addEventListener("input",drawJr);
$("#poolCard").addEventListener("click",e=>{
  const b=e.target.closest("button"); if(!b) return; const d=b.dataset;
  if(d.pl){st.poolLane=d.pl; $("#poolq").value="";}
  else if(d.pool){const id=d.pool;
    if(my.pool.has(id)){my.pool.delete(id); delete my.pl[id];}
    else{my.pool.add(id); my.pl[id]=inLane(id,st.poolLane)?st.poolLane:heroLane(id);}
    saveMy(); drawJr();}
  else return;
  drawPool();
});
$("#poolq").addEventListener("input",drawPool);
$("#jfile").addEventListener("change",e=>{
  const f=e.target.files&&e.target.files[0]; if(!f) return;
  const r=new FileReader();
  r.onload=()=>{st.jr.io=importMy(String(r.result)); e.target.value=""; drawJr(); drawMyStats(); drawPool();};
  r.onerror=()=>{st.jr.io="Не получилось прочитать файл."; drawMyStats();};
  r.readAsText(f);
});
$("#result").addEventListener("input",e=>{
  if(e.target.id!=="bq") return;
  const pos=e.target.selectionStart; drawBans();
  const q=$("#bq"); if(q){q.focus(); try{q.setSelectionRange(pos,pos);}catch(_){}}
});
$("#q").addEventListener("input",drawGrid);
addEventListener("hashchange",()=>{if(fromHash()){st.pick=0;draw(false);}});
loadMy(); fromHash(); draw(false);
