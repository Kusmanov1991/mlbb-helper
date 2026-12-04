import os
import json, re
d = json.load(open('gen3_out.json', encoding='utf8'))
s = open('template.html', encoding='utf8').read()

def rep(a, b, count=1):
    global s
    assert s.count(a) == count, (s.count(a), a[:80])
    s = s.replace(a, b)

for m in ('H_GEN', 'ORDER_GEN', 'B_GEN', 'E_GEN', 'BL_GEN'):
    rep('/*%s*/' % m, d[m])

# gold / mid additions
s = re.sub(r'(const ORDER_G=\[[^\]]*)\]', r'\1,"harith"]', s, count=1)
s = re.sub(r'(const ORDER_M=\[[^\]]*)\]', r'\1,"selena","change"]', s, count=1)
i = s.index('const EG={'); j = s.index('\n};', i)
s = s[:j] + ',\n' + d['EG_ADD'] + s[j:]
i = s.index('const EM={'); j = s.index('\n};', i)
s = s[:j] + ',\n' + d['EM_ADD'] + s[j:]
i = s.index('{id:"nana",wr:47.13'); j = s.index('\n', i)
s = s[:j] + ',\n' + d['BLM_ADD'] + s[j:]
rep('const LANES={', '// Мифическая честь (25–49 звёзд), 7 дней: [винрейт, бан-рейт]\n' + d['MH'] + '\nconst LANES={')

# runtime
i = s.index('const $=s=>document.querySelector(s);'); j = s.index('</script>')
import importlib.util as _iu
_sp=_iu.spec_from_file_location('matchups',os.path.join(os.path.dirname(os.path.abspath(__file__)),'matchups.py')); _m=_iu.module_from_spec(_sp); _sp.loader.exec_module(_m)
MU_JS = 'const MU=' + json.dumps(_m.MU, ensure_ascii=False) + ';\n'
_sp2=_iu.spec_from_file_location('profiles',os.path.join(os.path.dirname(os.path.abspath(__file__)),'profiles.py')); _p=_iu.module_from_spec(_sp2); _sp2.loader.exec_module(_p)
J=lambda o: json.dumps(o, ensure_ascii=False)
PROF_JS = ('const PATIENCE=new Set(%s);\nconst PROF=%s;\nconst COMBO=%s;\nconst ROAM_META=%s;\nObject.assign(IT,%s);\nObject.assign(SP,%s);\n'
           'for(const [k,v] of Object.entries(%s))B[k]={i:v[0],s:v[1],n:v[2]};\n') % (
    J(_p.PATIENCE), J(_p.PROF), J(_p.COMBO), J(_p.ROAM_META), J(_p.ITEM_ADD), J(_p.SPELL_ADD), J(_p.BUILD_FIX))
s = s[:i] + MU_JS + PROF_JS + open('chat.js', encoding='utf8').read() + open('runtime.js', encoding='utf8').read() + s[j:]

# markup
rep('<title>Контрпики по всем линиям</title>', '<title>Контрпики MLBB по всем линиям</title>')
rep('данные матчапов на 15–16 ноября 2026', 'матчапы на 15–17 ноября, винрейты и баны Мифической чести на 28 ноября 2026')
rep('''      <button type="button" data-mode="known">Знаю, кто на линии</button>
      <button type="button" data-mode="blind">Пикаю вслепую</button>''',
    '''      <button type="button" data-mode="known">Знаю врага</button>
      <button type="button" data-mode="blind">Вслепую</button>
      <button type="button" data-mode="draft">Баны</button>''')
rep('<div class="seg lane" role="group" aria-label="Линия">', '<div class="seg lane" id="laneSeg" role="group" aria-label="Линия">')
rep('<div class="empty" id="empty" hidden>Такого героя в списке нет. Попробуй другое написание.</div>',
    '<div class="empty" id="empty" hidden></div>')
rep('<p class="hint">Отметь открытых врагов с любых линий. Можно никого не отмечать: тогда порядок идёт по винрейту.</p>',
    '<p class="hint">Отметь открытых врагов с любых линий. Можно никого не отмечать: тогда порядок идёт по винрейту с учётом риска контрпика.</p>')
rep('''  <section class="card">
    <h2>Что менять в сборке по ситуации</h2>''', '''  <section class="card" id="sitCard">
    <h2>Что менять в сборке по ситуации</h2>''')
rep('Оценка = винрейт героя за 7 дней минус 50, плюс его преимущества и минус его слабости против отмеченных врагов. Учитываются только матчапы, по которым есть статистика, поэтому отметить можно не любого героя.',
    'Оценка = винрейт героя на Мифической чести за 7 дней минус 50, плюс его преимущества и минус его слабости против отмеченных врагов, минус самый сильный контрпик с его линии, который ещё не в бане (враг может взять его позже). Учитываются только матчапы, по которым есть статистика, поэтому отметить можно не любого героя.</div>\n    <div><b>Баны.</b> Винрейт и бан-рейт взяты по Мифической чести (25–49 звёзд) за 7 дней. Список отсортирован по угрозе = (винрейт − 50) + бан-рейт / 20. У героев, которых банят очень часто, винрейт посчитан по меньшему числу игр. Порядок драфта: пики идут змейкой 1-2-2-2-2-1, последний пик у команды, которая пикает второй.')
rep('для части героев последние данные от патча 2.2.16a)', 'для части героев последние данные от патча 2.2.16a; матчапы посчитаны по всем рангам)')
rep('<div>Источник: <a href="https://mlbbhub.com/counter">mlbbhub.com/counter</a>, <a href="https://mlbbhub.com/statistics">mlbbhub.com/statistics</a></div>',
    '<div>Источник: <a href="https://mlbbhub.com/counter">mlbbhub.com/counter</a>, <a href="https://mlbbhub.com/statistics">mlbbhub.com/statistics</a>, <a href="https://mlbbhub.com/draft">mlbbhub.com/draft</a></div>')

# ---- разделы: золото, опыт, роум, баны (мид и лес спрятаны) ----
_a = s.index('  <div class="switches">'); _b = s.index('  <section class="card" id="result"')
s = s[:_a] + """  <div class="switches">
    <div class="seg lane" id="laneSeg" role="group" aria-label="Раздел">
      <button type="button" data-tab="gold">Золото</button>
      <button type="button" data-tab="exp">Опыт</button>
      <button type="button" data-tab="roam">Роум</button>
      <button type="button" data-tab="bans">Баны</button>
      <button type="button" data-tab="my">Мои</button>
      <button type="button" data-tab="chat">Чат</button>
    </div>
  </div>

  <section class="picker" id="pickKnown" aria-label="Соперник по линии">
    <h2>Кто соперник по линии</h2>
    <div class="selrow" id="unknownRow"></div>
    <input id="q" type="search" placeholder="Поиск героя" autocomplete="off" aria-label="Поиск героя">
    <div class="grid" id="grid"></div>
    <div class="empty" id="empty" hidden></div>
  </section>

  <section class="picker" id="pickMy" aria-label="Записать матч" hidden>
    <h2>Записать матч</h2>
    <div class="grid" id="jrPool"></div>
    <input id="jq" type="search" placeholder="Другой герой" autocomplete="off" aria-label="Найти героя для записи">
    <div class="grid" id="jgrid"></div>
    <div class="jrsel" id="jrSel"></div>
    <div class="wl"><button type="button" class="win" id="jrWin" data-res="1" disabled>Победа</button><button type="button" class="loss" id="jrLoss" data-res="0" disabled>Поражение</button></div>
    <div class="jrmsg" id="jrMsg" role="status" hidden></div>
    <input type="file" id="jfile" accept=".json,application/json" hidden>
  </section>

""" + s[_b:]
# пул героев — отдельной карточкой под результатом на вкладке «Мои»
s = s.replace('''  <section class="card" id="result" aria-live="polite"></section>''', '''  <section class="card" id="result" aria-live="polite"></section>

  <section class="card" id="poolCard" aria-label="Мой пул героев" hidden>
    <div><h2 class="sp">Мой пул героев</h2><p class="note">Отметь героев, на которых уверенно играешь. На вкладках они будут первыми и со звёздочкой, а в банах появятся герои, опасные для них.</p></div>
    <div class="poolnow" id="poolNow"></div>
    <div class="seg" id="poolSeg" role="group" aria-label="Линия"></div>
    <input id="poolq" type="search" placeholder="Поиск героя" autocomplete="off" aria-label="Найти героя для пула">
    <div class="grid" id="poolGrid"></div>
  </section>

  <div id="toast" role="status" aria-live="polite"></div>''', 1)
assert 'id="poolCard"' in s
_a = s.index('  <footer>'); _b = s.index('  </footer>')
s = s[:_a] + """  <footer>
    <div><b>Откуда данные.</b> Винрейты и баны — Мифическая честь (25–49 звёзд) за 7 дней. Матчапы «+N п.п.» — насколько винрейт героя вырастает против конкретного врага по ранговым играм всех рангов. Источник — mlbbhub.</div>
    <div><b>Золото и опыт.</b> Если соперник выбран, показываются только прямые контрпики: герои, которые по статистике выигрывают этот матчап хотя бы на +1 п.п., или контрят его механикой умений. Варианты «переживи начало и перерасти» не считаются. Если прямого контрпика нет, показаны сильнейшие герои линии по винрейту, которых этот соперник не контрит. «≈X% побед» = винрейт героя + матчап. Если соперник не выбран — сильнейшие герои линии и кто их контрит.</div>
    <div><b>План на матчап.</b> Начало и середина игры взяты из разобранной вручную пары, а если её нет — из статистики винрейта по стадиям игры (до 10, 10–16 и после 16 минуты) у обоих героев.</div>
    <div><b>Роум.</b> Два списка: твои роумеры из пула (отмечаются во вкладке «Мои») и метовые роумеры патча, по винрейту на Мифической чести. Нажми на героя — покажу, как играть, комбо и сборку. Забаненный герой помечен «в бане», нажатие снимает бан.</div>
    <div><b>Чат.</b> Короткие готовые фразы: поддержать своих, подколоть соперников без оскорблений, позвать союзника или найти пати, GG в конце. Нажми на фразу — она скопируется, в игре вставь её в чат. Все фразы короче 40 знаков, с запасом под лимит длины сообщения в чате.</div>
    <div><b>Тиры.</b> Свои, по винрейту героя на Мифической чести за 7 дней (один на все линии): S — от 54%, A — от 52%, B — от 50%, C — от 48%, D — ниже 48%. Знак ? — героя берут реже чем в 0,2% игр, винрейт по малому числу матчей. Тир — сила героя в патче, а не контрпик: против конкретного соперника смотри прямые контрпики.</div>
    <div><b>Мой пул и журнал.</b> Хранятся только в этом браузере, на сервер ничего не уходит. Герои из пула идут первыми в советах, если подходят под правило вкладки, а в банах показаны герои, которые их контрят. Журнал считает твой личный винрейт по героям, ролям и соперникам на линии.</div>
    <div><b>Баны.</b> Список отсортирован по угрозе = (винрейт − 50) + бан-рейт / 20. У героев, которых банят очень часто, винрейт посчитан по меньшему числу игр.</div>
    <div><b>Сборки.</b> Базовый порядок закупки на всю игру, названия как в русской версии. Сборки части героев опыта шаблонные: сверяй с рекомендуемыми в игре.</div>
    <div><b>Значки.</b> Кружки с буквами и значки предметов нарисованы для этой страницы: красный — физический урон, фиолетовый — магия, зелёный — защита, золотой — ботинки. Это не игровые иконки.</div>
    <div>Источник: <a href="https://mlbbhub.com/counter">mlbbhub.com/counter</a>, <a href="https://mlbbhub.com/statistics">mlbbhub.com/statistics</a>, <a href="https://mlbbhub.com/heroes">mlbbhub.com/heroes</a></div>
""" + s[_b:]
rep('<title>Контрпики MLBB по всем линиям</title>', '<title>Контрпики MLBB: золото, опыт, роум</title>')

css = '''
.mu{margin:10px 0 4px}
#unknownRow{margin:0 0 8px}
.banrow.pk[aria-pressed="true"]{background:var(--gold-soft);border-color:var(--gold)}
.banrow.pk[aria-pressed="true"] b{text-decoration:none}
.banrow.pk[aria-pressed="true"] .mk{background:var(--gold);border-color:var(--gold);color:#fff}
.combo{margin:6px 0 0}.combo li{margin:4px 0}.combo b{font-weight:600}
#grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
#grid .chip>span:not(.ava):not(.avw){min-width:0;-webkit-hyphens:auto;hyphens:auto;overflow-wrap:break-word}
#grid .chip{padding:6px 5px;gap:5px;font-size:13px;min-height:40px}
#grid .chip .ava{width:24px;height:24px;font-size:10px}
@media (max-width:359px){#grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
#laneSeg button{padding-left:4px;padding-right:4px;font-size:14px}
#jrPool,#jgrid,#poolGrid{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
#jrPool .chip,#jgrid .chip,#poolGrid .chip{padding:6px 5px;gap:5px;font-size:13px;min-height:40px}
#jrPool .chip .ava,#jgrid .chip .ava,#poolGrid .chip .ava{width:24px;height:24px;font-size:10px}
#jrPool .chip>span:not(.ava):not(.avw),#jgrid .chip>span:not(.ava):not(.avw),#poolGrid .chip>span:not(.ava):not(.avw){min-width:0;-webkit-hyphens:auto;hyphens:auto;overflow-wrap:break-word}
#jrPool>p,#jgrid>p,#poolGrid>p{grid-column:1/-1}
@media (max-width:359px){#jrPool,#jgrid,#poolGrid{grid-template-columns:repeat(2,minmax(0,1fr))}}
#jgrid:empty{display:none}
.jrsel{font-size:15px}
.jrrole{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:8px}
.jrrole span{font-size:14px;color:var(--muted)}
.wl{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.wl button{appearance:none;border:0;border-radius:12px;min-height:54px;font:inherit;font-size:17px;font-weight:700;color:var(--bg);cursor:pointer}
.wl .win{background:var(--good)}.wl .loss{background:var(--bad)}
.wl button:disabled{opacity:.35;cursor:default}
.jrmsg{font-size:14px;background:var(--panel-2);border-radius:10px;padding:8px 12px}
.jrmsg .link{padding:0 0 0 6px}
.kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:2px}
.kpis div{background:var(--panel-2);border-radius:10px;padding:8px 6px;text-align:center;font-size:12px;color:var(--muted)}
.kpis b{display:block;font-size:20px;color:var(--ink);font-variant-numeric:tabular-nums}
ul.stat{list-style:none;margin:0;padding:0}
ul.stat li{display:flex;align-items:center;gap:10px;padding:7px 0;border-bottom:1px solid var(--line)}
ul.stat li:last-child{border-bottom:0}
.stat .sn{display:flex;flex-direction:column;min-width:0}
.stat .sn b{display:flex;align-items:center;gap:8px}
.stat .sn small{font-size:12px;color:var(--muted)}
.stat .wr{margin-left:auto;font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}
.stat .wr.up{color:var(--good)}.stat .wr.dn{color:var(--bad)}.stat .wr.few{color:var(--muted);font-weight:600}
.stat .x{padding:4px 8px;text-decoration:none;font-size:20px;line-height:1;color:var(--muted)}
.trow{display:flex;flex-wrap:wrap;gap:4px 18px;align-items:center}
label.link{display:inline-block}
.link.rec{align-self:flex-start;padding:2px 0;font-size:14px}
.poolnow{font-size:14px}
.avw{position:relative;display:inline-flex;flex:none}
.tr{display:inline-grid;place-items:center;min-width:15px;height:15px;padding:0 3px;border-radius:8px;font:700 10px/1 var(--body);font-style:normal;letter-spacing:0}
.avw .tr{position:absolute;right:-5px;bottom:-4px;box-shadow:0 0 0 1.5px var(--panel)}
.tr.tS{background:var(--gold);color:var(--bg)}.tr.tA{background:var(--good);color:var(--bg)}
.tr.tB{background:var(--panel-2);color:var(--ink)}.tr.tC{background:var(--panel-2);color:var(--muted)}.tr.tD{background:var(--bad-soft);color:var(--bad)}
#grid .chip,#jrPool .chip,#jgrid .chip,#poolGrid .chip{gap:8px}
.tag.r{background:var(--bad-soft);color:var(--bad)}
.tiers{display:flex;flex-direction:column;gap:8px}
.tierrow{display:flex;gap:10px;align-items:baseline;font-size:14px;line-height:1.45}
.tierrow .tr{flex:none;min-width:24px;height:22px;border-radius:6px;font-size:13px}
.tierrow sup{color:var(--muted);font-size:10px}
.link[data-banpick]{display:block;text-align:left;margin:2px 0 4px}
.order{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 8px;font-size:.95rem}
.order .mini{display:flex;gap:4px}.order .mini button{padding:6px 12px;border-radius:999px;border:1px solid var(--line,#ddd);background:transparent;font:inherit;color:inherit}
.order .mini button[aria-pressed=true]{background:var(--accent,#a86b00);color:#fff;border-color:transparent}
.step{position:sticky;top:0;z-index:5;background:var(--card,#fff);border:2px solid var(--accent,#a86b00);border-radius:14px;padding:10px 12px;margin:0 0 10px}
.step p{margin:0 0 8px;font-size:1.02rem}.stepbtns{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.step .go{padding:8px 14px;border-radius:999px;border:0;background:var(--accent,#a86b00);color:#fff;font:inherit;font-weight:600}
.strip{display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin:0 0 6px}.strip .sl{font-size:.85rem;min-width:74px;font-weight:600}
.strip.ban .sl,.strip.them .sl{color:var(--bad,#b42318)}.strip.us .sl{color:var(--good,#1a7f37)}
.strip .sa{padding:0;border:0;background:none;cursor:pointer}.strip .sa .ava{width:32px;height:32px;font-size:.7rem}
.top3{font-size:.95rem}.top3 .tp{padding:0;border:0;background:none;font:inherit;font-weight:700;color:var(--accent,#a86b00);text-decoration:underline;cursor:pointer}
.tthem{color:var(--bad,#b42318)}.tus{color:var(--good,#1a7f37)}.chip.inban{opacity:.55}.chip.inban small{color:var(--bad,#b42318)}.eyebrow{margin:0 0 4px;font-size:.8rem;letter-spacing:.06em;text-transform:uppercase;color:var(--muted,#777)}.mu li b{font-weight:600}
.seg.lane button{padding:10px 2px;font-size:14px}
.chip.banned{opacity:.45}
.empty .alts{margin-top:8px}
.banline{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center;font-size:13px;color:var(--muted);background:var(--bad-soft);border-radius:10px;padding:6px 10px}
.banline .link{padding:2px 0}
.seq{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}
.sq{border-radius:8px;padding:6px 4px;text-align:center;font-size:12px;background:var(--panel-2);color:var(--muted);border:1px solid transparent}
.sq b{display:block;font-family:var(--display);font-weight:400;font-size:14px;color:var(--ink)}
.sq.us{background:var(--gold-soft)}
.sq.me{border-color:var(--gold);box-shadow:inset 0 0 0 1px var(--gold);color:var(--ink)}
.go{appearance:none;border:0;background:var(--gold);color:#16130a;font:inherit;font-weight:700;font-size:15px;padding:12px 14px;border-radius:10px;cursor:pointer;min-height:44px;text-align:center}
.next{font-size:15px;background:var(--panel-2);border-radius:10px;padding:10px 12px}
.next span{color:var(--muted)}
ul.bans{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}
.banrow{appearance:none;width:100%;border:1px solid var(--line);background:var(--panel);color:var(--ink);font:inherit;border-radius:10px;padding:8px 10px;display:flex;align-items:center;gap:10px;cursor:pointer;text-align:left;flex-wrap:wrap}
.banrow .bn{flex:1 1 140px;min-width:0;line-height:1.25}
.banrow .bn small{display:block;color:var(--muted);font-size:12px;font-variant-numeric:tabular-nums}
.banrow .mk{font-size:12px;font-weight:700;color:var(--muted);border:1px solid var(--line);border-radius:999px;padding:3px 9px}
.banrow[aria-pressed="true"]{background:var(--bad-soft);border-color:var(--bad)}
.banrow[aria-pressed="true"] b{text-decoration:line-through}
.banrow[aria-pressed="true"] .mk{background:var(--bad);border-color:var(--bad);color:#fff}
#bq{margin-top:8px}
#bfound{margin-top:8px}
.grid.scroll{max-height:320px;overflow-y:auto;padding:2px}
#laneSeg{grid-auto-flow:row;grid-template-columns:repeat(6,minmax(0,1fr))}
@media (max-width:459px){#laneSeg{grid-template-columns:repeat(3,minmax(0,1fr))}}
#chatSeg button{font-size:14px;padding:10px 4px}
ul.msgs{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}
.msg{appearance:none;width:100%;border:1px solid var(--line);background:var(--panel);color:var(--ink);font:inherit;font-size:15px;font-weight:500;line-height:1.3;border-radius:10px;padding:10px 12px;min-height:44px;display:flex;align-items:center;gap:10px;cursor:pointer;text-align:left}
.msg .mt{flex:1 1 auto;min-width:0;overflow-wrap:anywhere}
.msg .mc{flex:none;font-size:12px;color:var(--muted);font-variant-numeric:tabular-nums}
.msg:active{background:var(--panel-2)}
.msg.ok{background:var(--good-soft);border-color:var(--good)}
.msg.ok .mc{font-size:0}
.msg.ok .mc::after{content:"✓";font-size:16px;font-weight:700;color:var(--good)}
.mfall{width:100%;margin-top:6px;padding:10px 12px;border-radius:10px;border:1px solid var(--gold);background:var(--panel);color:var(--ink);font:inherit}
#toast{position:fixed;left:50%;bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:20;width:max-content;max-width:calc(100% - 32px);background:var(--ink);color:var(--bg);font-size:14px;font-weight:600;line-height:1.3;padding:10px 14px;border-radius:12px;box-shadow:0 6px 20px rgba(0,0,0,.25);opacity:0;transform:translate(-50%,12px);pointer-events:none;transition:opacity .15s,transform .15s}
#toast.on{opacity:1;transform:translate(-50%,0)}
@media (prefers-reduced-motion:reduce){#toast{transition:none}}
'''
rep('@media (prefers-reduced-motion:no-preference)', css + '@media (prefers-reduced-motion:no-preference)')
# in-game Russian hero names (esports.ru / cyber.sports.ru lists)
RENAME = [("Фарсы","Фаши"),("Чжу Синь","Чжусинь"),("Луо И","Ло Йи"),("И Сун-Син","Ли Сун-Син"),("Юй Чжун","Чонг"),("Ю Чжун","Чонг"),("Чанъэ","Чан'Э"),
  ("Зетиан","Цзэтянь"),("Фарса","Фаша"),("Вейл","Вэйл"),("Аамон","Эймон"),("Бейн","Бэйн"),("Баратс","Бартс"),("Баксия","Баксий"),
  ("Дайрот","Дариус"),("Джавхед","Кусака"),("Калея","Калеа"),("Рафаэла","Рафаэль"),("Сильванна","Сильвана"),("Суё","Су Ё"),("Теризла","Тэризла")]
i = s.index('<script>'); j = s.index('</script>')
head, js, tail = s[:i], s[i:j], s[j:]
alias_start = js.index('const ALIAS='); alias_end = js.index('\n', alias_start)
alias = js[alias_start:alias_end]
js = js[:alias_start] + '@@ALIAS@@' + js[alias_end:]
for old, new in RENAME:
    js = re.sub(r'(?<![А-Яа-яЁё])' + re.escape(old) + r'(?![А-Яа-яЁё])', new, js)
js = js.replace('@@ALIAS@@', alias)
s = head + js + tail
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'index.html'), 'w', encoding='utf8').write(s)
print('ok', len(s))
