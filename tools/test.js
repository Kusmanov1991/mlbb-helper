// Быстрая проверка логики страницы без браузера: node tools/test.js
const html=require("fs").readFileSync(__dirname+"/../index.html","utf8");
const s=html.match(/<script>([\s\S]*)<\/script>/)[1];
const els={};const mk=id=>els[id]||(els[id]={id,innerHTML:"",hidden:false,value:"",textContent:"",dataset:{},addEventListener(){},setAttribute(){},scrollIntoView(){},focus(){},setSelectionRange(){},
  classList:{s:new Set(),add(c){this.s.add(c)},remove(c){this.s.delete(c)},contains(c){return this.s.has(c)}}});
global.document={querySelector:q=>mk(q),querySelectorAll:()=>[]};
global.localStorage={d:{},getItem(k){return k in this.d?this.d[k]:null},setItem(k,v){this.d[k]=String(v)},removeItem(k){delete this.d[k]}};
global.location={hash:""};global.history={replaceState(_,__,h){location.hash=h}};global.addEventListener=()=>{};global.matchMedia=()=>({matches:true});
const api=new Function(s+";return {st,draw,LANES,BL,B,H,IT,SP,MH,PROF,ROAM_META,countersOf,metaOf,fromHash,MU,my,saveMy,loadMy,jrRecord,jrUndo,importMy,poolThreats,autoEnemy,nGames,STORE_KEY,tierOf,fewGames,CHAT,CHAT_ROLE,CHAT_MAX,chatText,chatRole,chatCopy};")();
const {st,draw,LANES,B,H,IT,SP,MH,PROF,ROAM_META}=api;const bad=[];
const res=()=>els["#result"].innerHTML;
// сборки: 6 предметов, все предметы и заклинания известны
for(const k in B){const base=k.split("@")[0];if(!H[base])bad.push("noH "+k);if(B[k].i.length!==6)bad.push("len "+k);for(const i of B[k].i)if(!IT[i])bad.push("item "+k+":"+i);if(!SP[B[k].s])bad.push("sp "+k+":"+B[k].s);}
for(const lane of ["gold","exp"]){
  const pool=LANES[lane].order;
  for(const id of pool){
    if(!PROF[id])bad.push("noProf "+id);
    if(!B[id]&&!B[id+"@"+lane])bad.push("noBuild "+id);
    st.tab=lane;st.enemy[lane]=id;
    for(let i=0;i<6;i++){st.pick=i;draw(false);if(!/Бери:/.test(res()))bad.push("noPick "+lane+" "+id+" "+i);}
  }
  const lines=pool.map(e=>{const c=api.countersOf(lane,e);return H[e][0]+": "+(c.length?c.slice(0,4).map(x=>H[x.id][0]+(x.mech?"(мех)":"(+"+x.meas.toFixed(1)+")")).join(", "):"нет → мета: "+api.metaOf(lane,e).map(x=>H[x.id][0]).join(", "));});
  console.log("\n"+lane+": прямые контрпики\n "+lines.join("\n "));
  st.enemy[lane]=null;for(let i=0;i<5;i++){st.pick=i;draw(false);}
  console.log(" без соперника:",api.metaOf(lane,null).map(x=>H[x.id][0]).join(", "));
}
// роум
// роум: два списка и карточка выбранного героя
st.tab="roam";st.ban=new Set();st.roamSel=null;draw(false);
{const t=res();
 if(!/Мои роумеры/.test(t)||!/Метовые роумеры патча/.test(t)||!/Открыть «Мои»/.test(t)) bad.push("roam lists");
 if(/Что видно|Почему он|Тир-лист роума|Порядок:/.test(t)) bad.push("roam old blocks left");
 const top=ROAM_META.map(m=>m.id).sort((a,b)=>MH[b][0]-MH[a][0])[0];
 const card=(t.match(/id="rcard">[\s\S]*?<span class="name">([^<]+)</)||[])[1];
 if(card!==H[top][0]||!t.includes('id="rcard"')||!/Как играть/.test(t)||!/Закуп на всю игру/.test(t)) bad.push("roam default card "+st.roamSel);
 console.log("\nроум по умолчанию:",card,"| метовые:",ROAM_META.map(m=>m.id).sort((a,b)=>MH[b][0]-MH[a][0]).map(i=>H[i][0]).join(", "));}
st.ban=new Set(ROAM_META.map(m=>m.id));st.roamSel=null;draw(false);
if(/id="rcard"/.test(res())||!/Все эти роумеры в бане/.test(res())||(res().match(/data-unban=/g)||[]).length!==ROAM_META.length) bad.push("roam all banned");
st.ban=new Set();
api.my.pool=new Set(); st.roamSel=null; draw(false); api.my.pool=new Set(["khufra"]); draw(false);
if(!res().includes('<span class="name">Хуфра<')) bad.push("roam default follows pool");
st.roamSel="floryn"; draw(false); if(!res().includes('<span class="name">Флорин<')) bad.push("roam manual pick kept");
api.my.pool=new Set(); st.roamSel=null;
for(const m of ROAM_META){if(!B[m.id]&&!B[m.id+"@roam"])bad.push("noBuild roam "+m.id);}
// баны убирают героя из советов
st.ban=new Set(["masha","bruno"]);st.tab="exp";st.enemy.exp="freya";st.pick=0;draw(false);
if(api.countersOf("exp","freya").concat(api.metaOf("exp","freya")).some(x=>x.id==="masha"))bad.push("banned masha still listed");
st.tab="gold";st.enemy.gold=null;draw(false);if(api.metaOf("gold",null).some(x=>x.id==="bruno"))bad.push("banned bruno still listed");
st.tab="bans";draw(false);if(!/Следующий бан/.test(res()))bad.push("bans tab");
// пул героев и журнал
{
  const my=api.my, R=()=>res(), clean=x=>/undefined|NaN|\[object/.test(x);
  // золото: герой из пула встаёт первым среди прямых контрпиков
  const E=LANES.gold.order.find(e=>api.countersOf("gold",e).length>=3);
  const c2=api.countersOf("gold",E)[2].id;
  my.pool=new Set([c2]); st.tab="gold"; st.enemy.gold=E; st.pick=0; st.ban=new Set(); draw(false);
  if(api.countersOf("gold",E)[0].id!==c2) bad.push("pool first in counters");
  if(!R().includes("★ "+H[c2][0])||!/твой пул/.test(R())) bad.push("pool star in list");
  if(!/data-rec="/.test(R())) bad.push("rec link gold");
  // герой из пула, который этому сопернику проигрывает, — в блоке «Остальные твои»
  const loser=LANES.gold.order.find(c=>c!==E&&api.countersOf("gold",E).every(x=>x.id!==c)&&!api.metaOf("gold",E).some(x=>x.id===c));
  my.pool.add(loser); draw(false);
  if(!/Остальные твои герои/.test(R())||!R().includes(H[loser][0])) bad.push("others block "+loser);
  // вслепую: свои первыми
  st.enemy.gold=null; my.pool=new Set([LANES.gold.order[LANES.gold.order.length-1]]); draw(false);
  if(api.metaOf("gold",null)[0].id!==[...my.pool][0]||!/Твои герои и сильные герои патча/.test(R())) bad.push("blind pool first");
  // роум: свой не-метовый роумер первым
  const metaIds=new Set(ROAM_META.map(m=>m.id)), extra=LANES.roam.order.find(id=>!metaIds.has(id));
  my.pool=new Set([extra]); st.tab="roam"; st.roamSel=null; draw(false);
  if(!R().includes('<span class="name">'+H[extra][0]+'<')||!/Мои роумеры/.test(R())||!/твой пул/.test(R())||/Открыть «Мои»/.test(R())) bad.push("roam pool "+extra);
  // баны: опасные для пула
  my.pool=new Set(LANES.gold.order.slice(0,4)); st.tab="bans"; draw(false);
  if(!api.poolThreats().length||!/Опасны для твоих героев/.test(R())) bad.push("pool threats");
  console.log("\nопасны для пула",[...my.pool].map(i=>H[i][0]).join(", "),"→",api.poolThreats().map(t=>H[t.id][0]+" ("+t.vs.map(([p,v])=>H[p][0]+" "+v.toFixed(1)).join(", ")+")").join("; "));
  // журнал
  my.games=[]; my.last=null; my.pool=new Set(["clint","khufra"]); st.tab="my"; st.jr={h:null,e:null,eSet:false,msg:"",undo:0,io:"",confirmClear:false}; draw(false);
  if(!/Пока нет записей/.test(R())||!/Мой пул/.test(els["#poolCard"]&&"Мой пул"||"")) bad.push("my empty");
  if(els["#pickMy"].hidden||els["#poolCard"].hidden||!els["#pickKnown"].hidden||!els["#sitCard"].hidden) bad.push("my visibility");
  if(!els["#jrPool"].innerHTML.includes("Клинт")||!els["#poolGrid"].innerHTML.includes("★ ")) bad.push("my pool chips");
  // соперник из драфта подставляется только для героя той же линии и только 45 минут
  my.last={id:"brody",lane:"gold",t:Date.now()};
  st.jr.h="clint"; const g1=api.jrRecord(true);
  if(!g1||g1.e!=="brody"||my.last!==null) bad.push("auto enemy gold "+JSON.stringify(g1));
  my.last={id:"brody",lane:"gold",t:Date.now()}; st.jr.h="khufra"; const g2=api.jrRecord(false);
  if(g2.e!==null) bad.push("roam must not get gold enemy");
  my.last={id:"brody",lane:"gold",t:Date.now()-2*3600e3}; if(api.autoEnemy("clint")!==null) bad.push("enemy ttl");
  // отмена
  st.jr.h="clint"; const g3=api.jrRecord(true); api.jrUndo(g3.t); if(my.games.some(g=>g.t===g3.t)) bad.push("undo");
  // выводы: лучший, худший, тяжёлый соперник
  const add=(h,w,e)=>{st.jr.h=h; st.jr.e=e||null; st.jr.eSet=true; api.jrRecord(w);};
  for(let k=0;k<6;k++) add("clint",k<5,k<3?null:"layla");
  for(let k=0;k<6;k++) add("khufra",k<1);
  for(let k=0;k<2;k++) add("miya",false,"brody");
  draw(false);
  const txt=R().replace(/<[^>]+>/g," ").replace(/\s+/g," ");
  for(const want of ["Моя статистика","По героям","По ролям","Лучше всего у тебя идёт Клинт","Хуже всего идёт Хуфра","Тяжёлый соперник — Броуди","Последние игры","Скачать копию"])
    if(!txt.includes(want)) bad.push("stats: "+want);
  if(clean(R()+els["#jrPool"].innerHTML+els["#jrSel"].innerHTML+els["#poolNow"].innerHTML)) bad.push("my render junk");
  console.log("\nжурнал:",txt.slice(0,700));
  // хранение: всё переживает перезагрузку
  const n=my.games.length, pool=[...my.pool].join(); api.saveMy(); my.games=[]; my.pool=new Set(); api.loadMy();
  if(my.games.length!==n||[...my.pool].join()!==pool) bad.push("persist "+my.games.length+"/"+n);
  // копия: повторная загрузка не дублирует, новая запись добавляется
  const copy=JSON.stringify({games:my.games,pool:[...my.pool]});
  if(!/Загружено: 0 новых записей/.test(api.importMy(copy))) bad.push("import dup");
  const extraG=JSON.stringify({games:[{t:1,h:"tigreal",w:1,e:null},{t:2,h:"nope",w:1}],pool:["tigreal"]});
  if(!/Загружено: 1 новая запись, героев в пул: 1/.test(api.importMy(extraG))) bad.push("import new "+api.importMy(extraG));
  if(!/не похоже/.test(api.importMy("{bad"))) bad.push("import junk");
  if([1,2,5,11,21,22].map(api.nGames).join()!=="1 игра,2 игры,5 игр,11 игр,21 игра,22 игры") bad.push("plural");
  location.hash="#my"; st.tab="gold"; api.fromHash(); if(st.tab!=="my") bad.push("hash my");
  my.pool=new Set(); my.games=[]; my.last=null; api.saveMy();
}
// вторые линии: Бартс, Глу, Альфа на опыте, Хелкарт на роуме
{
  const my=api.my, R=()=>res(), {B,IT,SP}=api;
  for(const id of ["barats","gloo","alpha"]) if(!LANES.exp.order.includes(id)) bad.push("exp lane "+id);
  if(!LANES.roam.order.includes("helcurt")) bad.push("roam lane helcurt");
  const hr=B["helcurt@roam"];
  if(!hr||hr.r!=="Острый удар"||hr.s!=="Flicker"||!hr.i.includes("Sky Piercer")||!IT["Sky Piercer"]||!IT["Rapid Boots"]) bad.push("helcurt roam build");
  for(const k of ["barats@exp","gloo@exp","alpha@exp"]) if(!B[k]||B[k].s==="Retribution"||B[k].r) bad.push("exp build "+k);
  // Бартс — прямой контрпик Аргусу на опыте, сборка без «Кары»
  my.pool=new Set(); st.ban=new Set(); st.tab="exp"; st.enemy.exp="argus";
  const ca=api.countersOf("exp","argus"), bi=ca.findIndex(x=>x.id==="barats");
  if(bi<0) bad.push("barats counters argus"); else { st.pick=bi; draw(false);
    if(!/Бери: Бартс/.test(R())||!/Возмездие/.test(R())||/Кара/.test(R().split("Закуп на всю игру")[1]||"")) bad.push("barats exp render"); }
  // против Глу на опыте
  const cg=api.countersOf("exp","gloo").map(x=>x.id);
  if(!["alice","ruby","aulus"].some(x=>cg.includes(x))) bad.push("gloo counters "+cg);
  st.enemy.exp="gloo"; st.pick=0; draw(false); if(!/Бери:/.test(R())) bad.push("gloo enemy render");
  console.log("\nпротив Глу на опыте:",api.countersOf("exp","gloo").slice(0,4).map(x=>H[x.id][0]+" "+x.meas.toFixed(1)).join(", "),
    "| против Бартса:",api.countersOf("exp","barats").slice(0,4).map(x=>H[x.id][0]+(x.mech?"(мех)":" "+x.meas.toFixed(1))).join(", ")||"мета: "+api.metaOf("exp","barats").map(x=>H[x.id][0]).join(", "),
    "| против Альфы:",api.countersOf("exp","alpha").slice(0,4).map(x=>H[x.id][0]+" "+x.meas.toFixed(1)).join(", ")||"мета");
  // Хелкарт в пуле — первый на роуме, со своей сборкой и комбо
  my.pool=new Set(["helcurt"]); my.pl={helcurt:"roam"}; st.tab="roam"; st.roamSel=null; draw(false);
  if(!R().includes('<span class="name">Хелкарт<')||!/Острый удар/.test(R())||!/Как играть/.test(R())||!/Комбо в драке/.test(R())||/Кара/.test(R())) bad.push("helcurt roam render");
  // журнал: роль для героя двух линий
  my.games=[]; my.last=null; my.pool=new Set(["gloo"]); my.pl={gloo:"roam"};
  st.tab="my"; st.jr={h:"gloo",e:null,eSet:false,lane:null,msg:"",undo:0,io:"",confirmClear:false}; draw(false);
  if(!/Роль:/.test(els["#jrSel"].innerHTML)||!/data-jl="roam" aria-pressed="true"/.test(els["#jrSel"].innerHTML)) bad.push("role toggle "+els["#jrSel"].innerHTML);
  const r1=api.jrRecord(true); if(r1.l!=="roam") bad.push("lane from pool "+r1.l);
  st.jr.h="gloo"; st.jr.lane="exp"; const r2=api.jrRecord(false); if(r2.l!=="exp") bad.push("lane chosen "+r2.l);
  my.last={id:"argus",lane:"exp",t:Date.now()}; st.jr.h="gloo"; const r3=api.jrRecord(true); if(r3.l!=="exp"||r3.e!=="argus") bad.push("lane from enemy "+JSON.stringify(r3));
  draw(false); const t=R().replace(/<[^>]+>/g," ").replace(/\s+/g," ");
  if(!/По ролям Опыт 2 игры/.test(t)||!/Роум 1 игра/.test(t)) bad.push("role stats "+t.slice(0,300));
  api.saveMy(); my.pl={}; api.loadMy(); if(my.pl.gloo!=="roam"||my.games[0].l!=="roam") bad.push("persist lanes");
  my.pool=new Set(); my.pl={}; my.games=[]; my.last=null; api.saveMy();
}
// тиры
{
  const R=()=>res(), T=api.tierOf;
  const want={masha:"S",irithel:"S",obsidia:"A",melissa:"B",beatrix:"C",franco:"D"};
  for(const k in want) if(T(k)!==want[k]) bad.push("tier "+k+" "+T(k)+" wr "+MH[k][0]);
  if(!api.fewGames("lolita")||api.fewGames("masha")) bad.push("fewGames");
  api.my.pool=new Set(); st.ban=new Set(); st.tab="gold"; st.enemy.gold=null; st.pick=0; draw(false);
  if(!/Тир-лист линии золота/.test(R())||!/<i class="tr tS">S<\/i><span>Иритель/.test(R())) bad.push("gold tier list");
  if(!/class="tr t[SABCD]"/.test(els["#grid"].innerHTML)) bad.push("grid tier badge");
  st.tab="exp"; st.enemy.exp="masha"; draw(false); if(!/-тир/.test(R())) bad.push("verdict tier tag");
  st.tab="roam"; st.roamSel=null; draw(false);
  if(!/class="tr t[SABCD]"/.test(R())) bad.push("roam tier badges");
  for(const lane of ["gold","exp","roam"]){const c={};LANES[lane].order.forEach(id=>c[T(id)]=(c[T(id)]||0)+1);console.log("тиры",lane,JSON.stringify(c));}
}
// чат: фразы короткие, роль подставляется, вкладка рисуется
{
  const {CHAT,CHAT_ROLE,CHAT_MAX,chatText}=api, my=api.my;
  if(CHAT.map(x=>x.k).join()!=="team,foe,party,gg") bad.push("chat themes");
  const base=CHAT.flatMap(th=>th.groups.flatMap(g=>g.m)); if(new Set(base).size!==base.length) bad.push("chat dup");
  let longest="";
  for(const m of base)for(const r in CHAT_ROLE){const t=chatText(m,r); if(t.length>longest.length) longest=t;
    if(t.length>CHAT_MAX) bad.push("chat long "+t.length+" "+t);
    if(/[{}]|\s{2}|^\s|\s$/.test(t)||!/^[А-Яа-яЁёA-Za-z0-9 ,.!?:-]+$/.test(t)) bad.push("chat chars "+t);}
  console.log("\nчат:",base.length,"фраз, самая длинная",longest.length,"знаков:",longest);
  my.pool=new Set(); my.pl={}; st.chatRole=null; st.chatTheme="team"; st.tab="chat"; draw(false);
  if(!/data-ct="team" aria-pressed="true"/.test(res())||!res().includes("Не сдаёмся, камбэк реален!")||/Моя роль/.test(res())) bad.push("chat team render");
  if(!els["#pickKnown"].hidden||!els["#pickMy"].hidden||!els["#poolCard"].hidden||!els["#sitCard"].hidden) bad.push("chat visibility");
  if(els["#laneTitle"].textContent!=="и фразы для чата"||location.hash!=="#chat") bad.push("chat title/hash "+location.hash);
  st.chatTheme="party"; draw(false);
  if(!/Моя роль/.test(res())||!/data-cr="roam" aria-pressed="true"/.test(res())||!res().includes("Ищу пати в ранг. Я на роуме")) bad.push("chat party default roam");
  my.pool=new Set(["masha","freya","khufra"]); draw(false);
  if(api.chatRole()!=="exp"||!res().includes("Ищу пати в ранг. Я на опыте")) bad.push("chat role from pool "+api.chatRole());
  st.chatRole="gold"; draw(false);
  if(!res().includes("Ищу роумера в дуо, я на золоте")||!res().includes("Мифик, золото. Ищу стак на вечер")) bad.push("chat role gold");
  st.chatTheme="foe"; draw(false); if(!/без оскорблений/.test(res())||!res().includes("Спасибо за черепаху!")) bad.push("chat foe");
  st.chatTheme="nope"; draw(false); if(!/data-ct="team" aria-pressed="true"/.test(res())) bad.push("chat bad theme fallback");
  if(/undefined|NaN|\[object/.test(res())) bad.push("chat render junk");
  my.pool=new Set(); my.pl={}; st.chatRole=null; st.chatTheme="team";
}
// адреса
st.tab="bans";location.hash="#predict-masha_brody";api.fromHash();if(st.tab!=="gold")bad.push("old predict link "+st.tab);
if(els["#pickPred"]&&els["#pickPred"].hidden===false&&/Прогноз/.test(els["#pickPred"].innerHTML))bad.push("predict section left");
for(const h of ["gold","exp","roam","bans","draft","gold-brody","exp-masha","mid-valir","jungle-ling","roam-pick","brody","predict-masha.marcel_brody","my","chat"]){location.hash="#"+h;st.enemy={gold:null,exp:null};api.fromHash();draw(false);process.stdout.write(h+"→"+st.tab+(st.enemy[st.tab]?":"+st.enemy[st.tab]:"")+" ");}
// копирование фразы: буфер обмена, а если не дали — поле с выделенной фразой
(async()=>{
  let clip=null;
  const setNav=v=>Object.defineProperty(globalThis,"navigator",{value:v,configurable:true,writable:true});
  const fakeBtn=()=>{const c=new Set(), li={kid:null,querySelector:()=>null,appendChild(x){this.kid=x;}};
    return {c,li,classList:{add:k=>c.add(k),remove:k=>c.delete(k),contains:k=>c.has(k)},closest:()=>li};};
  setNav({clipboard:{writeText:async t=>{clip=t;}}});
  const b1=fakeBtn(); const ok=await api.chatCopy(b1,"GG! Спасибо команде");
  if(!ok||clip!=="GG! Спасибо команде"||!b1.c.has("ok")||!/Скопировано: GG! Спасибо команде/.test(els["#toast"].textContent)||!els["#toast"].classList.contains("on")) bad.push("copy ok");
  setNav({clipboard:{writeText:async()=>{throw new Error("denied");}}});
  Object.assign(document,{createElement:tag=>({tag,style:{},value:"",setAttribute(){},select(){},setSelectionRange(){},focus(){},remove(){}}),body:{appendChild(){}},execCommand:()=>false});
  const b2=fakeBtn(); const ok2=await api.chatCopy(b2,"Хорошая попытка!");
  if(ok2||!b2.li.kid||b2.li.kid.value!=="Хорошая попытка!"||b2.li.kid.className!=="mfall"||!/Не скопировалось/.test(els["#toast"].textContent)) bad.push("copy fallback");
  console.log("\nbad",bad);
})();
