// Быстрая проверка логики страницы без браузера: node tools/test.js
const html=require("fs").readFileSync(__dirname+"/../index.html","utf8");
const s=html.match(/<script>([\s\S]*)<\/script>/)[1];
const els={};const mk=id=>els[id]||(els[id]={id,innerHTML:"",hidden:false,value:"",textContent:"",dataset:{},addEventListener(){},setAttribute(){},scrollIntoView(){},focus(){},setSelectionRange(){}});
global.document={querySelector:q=>mk(q),querySelectorAll:()=>[]};
global.location={hash:""};global.history={replaceState(_,__,h){location.hash=h}};global.addEventListener=()=>{};global.matchMedia=()=>({matches:true});
const api=new Function(s+";return {st,draw,LANES,BL,B,H,IT,SP,MH,PROF,ROAM_META,ROAM_CHIPS,countersOf,metaOf,roamRank,fromHash,MU,predTap,predict,PS,PRED_SETS,teamPh,itemTips,comp,setHash};")();
const {st,draw,LANES,B,H,IT,SP,MH,PROF,ROAM_META,ROAM_CHIPS}=api;const bad=[];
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
st.tab="roam";st.chips=new Set();draw(false);console.log("\nроум без ситуации:",api.roamRank().slice(0,4).map(x=>H[x.id][0]+" "+x.sc.toFixed(1)).join(", "));
for(const [k] of ROAM_CHIPS){st.chips=new Set([k]);draw(false);console.log(" "+k+":",api.roamRank().slice(0,3).map(x=>H[x.id][0]+" "+x.sc.toFixed(1)).join(", "));}
st.chips=new Set(["dive","notank"]);draw(false);console.log(" dive+notank:",api.roamRank().slice(0,3).map(x=>H[x.id][0]).join(", "));
st.ban=new Set(ROAM_META.map(m=>m.id));st.chips=new Set();draw(false);console.log(" все метовые в бане:",api.roamRank().slice(0,3).map(x=>H[x.id][0]).join(", "),/Бери:/.test(res()));
for(const m of ROAM_META){if(!B[m.id]&&!B[m.id+"@roam"])bad.push("noBuild roam "+m.id);}
// баны убирают героя из советов
st.ban=new Set(["masha","bruno"]);st.tab="exp";st.enemy.exp="freya";st.pick=0;draw(false);
if(api.countersOf("exp","freya").concat(api.metaOf("exp","freya")).some(x=>x.id==="masha"))bad.push("banned masha still listed");
st.tab="gold";st.enemy.gold=null;draw(false);if(api.metaOf("gold",null).some(x=>x.id==="bruno"))bad.push("banned bruno still listed");
st.tab="bans";draw(false);if(!/Следующий бан/.test(res()))bad.push("bans tab");
// прогноз
{
  const ids=Object.keys(H), P=()=>st.pred, card=()=>els["#teams"].innerHTML;
  for(const k in api.PRED_SETS)for(const id of api.PRED_SETS[k])if(!H[id])bad.push("pred set "+k+":"+id);
  for(const id of ids){if(!LANES.gold.E[id]&&!LANES.exp.E[id]&&!LANES.mid.E[id]&&!LANES.jungle.E[id]&&!LANES.roam.E[id])bad.push("pred noLane "+id);}
  st.tab="predict";st.pred={us:[],them:[],side:"us",f:"all",edit:false};st.ban=new Set();draw(false);
  if(!/Прогноз на победу/.test(res()))bad.push("pred empty");
  if(els["#pickPred"].hidden||!els["#pickKnown"].hidden||!els["#sitCard"].hidden)bad.push("pred visibility");
  const ten=["masha","marcel","argus","khufra","lolita","brody","lesley","kagura","ling","tigreal"];
  ten.forEach(id=>api.predTap(id));draw(false);
  if(P().us.join()!==ten.slice(0,5).join()||P().them.join()!==ten.slice(5).join())bad.push("pred fill "+P().us+" | "+P().them);
  if(!/Шанс на победу/.test(res())||!/Кого фокусить/.test(res())||!/По стадиям игры/.test(res()))bad.push("pred sections");
  if(!els["#ppick"].hidden)bad.push("pred grid should hide when full");
  if(location.hash!=="#predict-"+ten.slice(0,5).join(".")+"_"+ten.slice(5).join("."))bad.push("pred hash "+location.hash);
  console.log("\nпрогноз:",ten.slice(0,5).map(i=>H[i][0]).join(", "),"против",ten.slice(5).map(i=>H[i][0]).join(", "),"→",api.predict(P().us,P().them).p.toFixed(1)+"%");
  console.log(" ",res().replace(/<[^>]+>/g," ").replace(/\s+/g," ").slice(0,3000));
  // симметрия и границы
  for(let k=0;k<400;k++){
    const pool=ids.slice().sort(()=>Math.random()-.5), a=pool.slice(0,1+(k%5)), b=pool.slice(5,10-(k%3));
    const x=api.predict(a,b).p, y=api.predict(b,a).p;
    if(Math.abs(x+y-100)>1e-9)bad.push("pred sym");
    if(!(x>=25&&x<=75))bad.push("pred range "+x);
    st.pred={us:a,them:b,side:"us",f:"all",edit:false};draw(false);
    if(!/Шанс на победу/.test(res())||/undefined|NaN/.test(res()+card()))bad.push("pred render "+a+"|"+b);
  }
  // удаление, переключение стороны, обмен, очистка
  st.pred={us:ten.slice(0,5),them:ten.slice(5),side:"them",f:"all",edit:false};
  api.predTap("masha");if(P().us.includes("masha")||P().side!=="us")bad.push("pred remove");
  api.predTap("zilong");if(P().us[4]!=="zilong")bad.push("pred refill "+P().us+" "+P().side);
  api.predTap("zilong");api.predTap("brody");if(P().them.includes("brody")||P().side!=="them")bad.push("pred remove them");
  // адрес с драфтом
  location.hash="#predict-masha.marcel.nope.masha_brody.lesley";st.pred={us:[],them:[],side:"us",f:"all",edit:false};api.fromHash();draw(false);
  if(st.tab!=="predict"||P().us.join()!=="masha,marcel"||P().them.join()!=="brody,lesley")bad.push("pred hash parse "+P().us+"|"+P().them);
  location.hash="#predict";api.fromHash();if(st.tab!=="predict")bad.push("pred hash tab");
  // советы по предметам
  const t=api.comp(["estes","valir","kagura","xavier","tigreal"]), tips=api.itemTips(t,["estes","valir","kagura","xavier","tigreal"]).map(x=>x[0]);
  if(!tips.some(x=>/Лечение/.test(x))||!tips.some(x=>/урон магический/.test(x)))bad.push("pred items "+tips);
  for(const x of api.itemTips(api.comp(ids),ids))for(const [en] of x[1])if(!IT[en])bad.push("pred item "+en);
}
// адреса
for(const h of ["predict","gold","exp","roam","bans","draft","gold-brody","exp-masha","mid-valir","jungle-ling","roam-pick","brody"]){location.hash="#"+h;st.enemy={gold:null,exp:null};api.fromHash();draw(false);process.stdout.write(h+"→"+st.tab+(st.enemy[st.tab]?":"+st.enemy[st.tab]:"")+" ");}
console.log("\nbad",bad);
