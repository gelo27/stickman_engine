# Стікман: як влаштований проєкт

Гра в браузері: 3D-полігон на three.js, де людина — активний регдол (м'язи, рівновага, бійка, транспорт). Збірки немає: браузер вантажить `index.html` → `js/main.js` як звичайні ES-модулі. Коментарі й тексти в грі — українською.

## Команди

- `npm start` — сервер на http://localhost:8123 (з `file://` модулі не працюють)
- `npm run map` — що в якому файлі: перший рядок кожного файлу, `// @ …`. **Починай звідси, а не з читання всього коду**
- `npm run check` — забуті імпорти, зіпсовані шари, методи-двійники, завеликі файли. Запускай після кожної правки
- `npm run unchanged` — чи рушій поводиться точнісінько так, як у HEAD. Для перебудови коду результат має бути «однаково»; після зміни поведінки «ІНАКШЕ» очікуване
- `npm test` — `check` і кілька швидких тестів. Решта — `tests/*.mjs` по одному, перший рядок файлу каже, як запускати
- Тести в браузері потребують `THREE=node_modules/three` (`tests/worker.mjs`, `tests/ui.mjs`, …)

## Шари

Стрілка — «може імпортувати». Рушій іде в Web Worker, тому в ньому немає ні three.js, ні `document`.

```
game/ ──► view/, audio/ ──► рушій: sim/ ► npc/ ► combat/, vehicles/, level/ ► human/ ► physics/ ► core/
```

- `core/` математика, `physics/` тверді тіла, `human/` людина, `combat/` бійка й зброя, `npc/` мозок перехожих
- `level/` рівень і випробування, `vehicles/` транспорт, `sim/` зводить усе разом
- `view/` моделі й сітки, `audio/` синтез звуку, `game/` кадр, керування, інтерфейс

Порядок усередині рушія — орієнтир, а не заборона: файли можуть посилатись один на одного й колом, якщо це відбувається у функціях, а не під час завантаження.

## Правила

- **Один клас — один файл** з іменем класу. Великі класи `Human`, `Walker`, `Sim`, `Veh`, `Brawler` мають ядро у своєму файлі, а решту методів дописують файли `Object.assign(Human.prototype, { … })`: `human/core/`, `human/actions/`, `combat/actions/`, `npc/walker/`, `sim/sim*.js`. Де метод: `grep -rn "  назва(" js`
- Такі файли-доповнення нічого не експортують. Те, що потрібне іншим, клади в `config.js` поруч
- **Числа для налаштування** — у таблицях `*/config.js`, `combat/weapons.js`, `combat/moves.js`, `human/rig.js`; пояснення кожного числа — у коментарі над таблицею
- Новий файл: перший рядок `// @ що тут`, рядок у `js/engine.js` (або `js/game/index.js`). Порядок там важливий: клас раніше за свої доповнення
- Імпортовану змінну не можна змінити. Спільний стан екрана — об'єкт `gs` (`game/state.js`), стан керування — `pl` (`game/controls.js`)
- Екран не чіпає симуляцію напряму: він надсилає команду `send('назва', …)` (`game/remote.js`), її виконує `Sim.on_назва`. Назад приходять знімок і події, їх обробляє `EV` у `game/events.js`
- `V()` і `Q()` з `core/math.js` дають тимчасовий вектор із кільцевого буфера. Зберігаєш надовго — копіюй через `set3`/`set4` або `.slice()`
- Не читай цілком `js/physics/wasm.js` і `js/human/gaitClip.js`: там довгі рядки даних. Ядро WebAssembly збирає й вшиває `node tests/wasm/build.mjs`; цикл ходи пише `tests/clipgen.mjs` у `tests/patch/clip.json`, у `gaitClip.js` його переносять руками

## Куди йти зі зміною

| Треба | Файли |
| --- | --- |
| Нова реакція тіла (куля, струм, вогонь) | `human/STICKMAN_MOTION.js`: таблиця `MOTION_BEHAVIORS` і клас `STICKMAN_MOTION`; виклик `human.nm.send('назва', {…})` |
| Нова зброя | `combat/weapons.js` (`ARMS`) → `view/weaponArt.js` → постріл у `sim/simPlayer.js` → звук у `game/events.js` |
| Новий удар | `combat/moves.js` (`MV`) → `combat/actions/strikes.js` |
| Новий транспорт | `vehicles/config.js` (`VEH`, `VKIND`, `SEATS`) → `vehicles/garage.js` → `view/vehicleArt.js` → `audio/Motor.js` |
| Поведінка перехожих | `npc/config.js` → `npc/Walker.js`, `npc/walker/` |
| Репліки й діалоги | правило: без приводу мовчать, як у GTA. Коли, хто й про що: `npc/topics.js` (`TALK`, `CHAT`, `TOPICS`, `NEWS`) і `sim/simTalk.js` (`HEARD`, `meet` — гравець поруч); що люди пам'ятають і як ставляться одне до одного: `npc/Memory.js`, `sim/simMind.js`; з чого починають розмову: `npc/converse.js`; слова в `game/talk/`: репліки на події — `uk.js`, розмови деревами, де кожен рядок відповідає на попередній, — `ukTales.js`, імена й події — `ukWords.js` (так само `ru…`, `en…`; усі три мови мають однакову кількість реплік і однакові дерева); складає речення `Script.js`, читає дерева `Tales.js`, відмінює `Grammar.js`, стежить за повторами `Heard.js`; гучність: `SAY` у `game/talk.js`; вимова нового слова: `audio/voice/phonetics/gameWords.js`, англійські слова з двома вимовами (read, close): `TWO_WAYS` у `phonetics/en.js`; перевірка: `tests/talk.mjs` (частини `words`, `mind`, `life`, `scene`, `crowd`, `gta`; приклади розмов — `SHOW=5 node tests/talk.mjs words uk`), `tests/voice.mjs` |
| Нове випробування | `level/tests.js` (`TESTS`) |
| Кнопка чи напис | `index.html` → `game/input.js` або `game/hud.js` |

## Тести

`tests/load.mjs` складає рушій в один модуль і дістає внутрішнє; `tests/source.mjs` віддає код тестам і сторінкам. `tests/baseline.html` і `tests/before_gait.html` — старі знімки гри для порівняння, їх не правити. `tests/patch/` — історія: одноразові правки старого єдиного `index.html`, до нинішнього коду не застосовуються.
