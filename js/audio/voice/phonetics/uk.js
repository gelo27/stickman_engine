// @ українська фонетика: текст → звуки
import { registerAccentedWords, getUkNumeralWordsForStress, resolveNumberToken, splitAccentedWord } from './numbers.js';
import { PHONEMES } from './ukSounds.js';
import { INTERJECTIONS } from './ukCalls.js';
import { dictionaryStress, contextStress } from './ukStress.js';
const VOWELS = 'аоуеиіяюєї';
export const APOSTROPHES = ["'", '’', 'ʼ', '`'];

const FUNC_WORDS = new Set([
  'і', 'й', 'в', 'у', 'на', 'з', 'із', 'зі', 'до', 'та', 'що', 'не', 'ні', 'я', 'ти',
  'ми', 'ви', 'це', 'як', 'від', 'по', 'за', 'при', 'про', 'для', 'чи', 'бо', 'ж', 'б', 'би',
  'ще', 'а', 'о', 'к', 'без', 'над', 'під', 'між'
]);

export const WH_WORDS = new Set([
  'де', 'куди', 'звідки', 'коли', 'чому', 'хто', 'що', 'який', 'яка', 'яке', 'які', 'скільки', 'як', 'навіщо'
]);

const STRESS_DICT = {
  'привіт': 1, 'сьогодні': 1, 'чудовий': 1, 'чудово': 1, 'усі': 1, 'всі': 0, 'модулі': 0, 'мовлення': 0,
  'синтезатор': 2, 'працює': 1, 'система': 1, 'стабільно': 1, 'активовано': 2, 'дякую': 0, 'будь': 0,
  'ласка': 0, 'добрий': 0, 'добре': 0, 'справи': 0, 'твої': 1, 'мене': 1, 'тебе': 1, 'тобі': 1, 'мені': 1,
  'слова': 1, 'мова': 0, 'україна': 2, 'українською': 2, 'розумію': 2, 'багато': 1, 'завжди': 1, 'вмію': 0,
  'чітко': 0, 'вимовляти': 2, 'слово': 0, 'слів': 0, 'чуєш': 0, 'зараз': 0, 'питання': 1, 'інтонація': 2,
  'замок': 0, 'замку': 0, 'горіх': 1, 'горіхи': 1, 'знайшов': 1, 'знайшла': 1, 'відчинив': 2, 'відчинила': 2,
  'дверях': 0, 'бачу': 0, 'біля': 0, 'бурундук': 2, 'бурундуки': 3, 'люблю': 1, 'легкий': 1, 'джміль': 0,
  'дзвін': 0, 'життя': 1, 'знання': 1, 'квітки': 1, 'базі': 0, 'сімя': 1, 'один': 1, 'веб': 0,
  'аудіо': 0, 'день': 0, 'роботу': 1, 'готовий': 1, 'фразу': 0,
  'слухай': 0, 'можу': 0, 'повірити': 1, 'вийшло': 0, 'саме': 0,
  'доброго': 0, 'ранку': 0, 'вітаю': 1, 'вечір': 0, 'готово': 1, 'гаразд': 1, 'тобою': 1, 'зачекаю': 2, 'тут': 0
};
registerAccentedWords(STRESS_DICT, getUkNumeralWordsForStress());
// Наголос тримається на відміненій формі, а не на вгаданому суфіксі.
// Думки, історії, настрої й сварки.
registerAccentedWords(STRESS_DICT, `
  ніко́ли ніко́го ніко́му ніку́ди біжу́ му́шу відпочи́нок авже́ж аби́ або́ ану́ бага́ття бадьори́ть ба́чать ба́читися ба́чить ба́чиш бе́злад бережи́ бе́резі бере́ш бли́жче бойови́й боли́ть бо́ці
  бува́й бува́є бу́ду бурча́ти бурчи́ бурчи́ть бурчи́ш бурчу́ ва́жча ва́жче ва́рто ва́рті вго́лос вда́вся ве́село веселі́ші 
  вече́рю ве́чора взи́мку вибача́ю ви́гадаєш вига́дуєш ви́дно визнає́ш ви́йду ви́нен ви́правлюся ви́ручило ви́хована вихо́джу вихо́дить
  вка́зувати вла́сні влашто́вують вмі́ти вмі́ють вогню́ вого́нь вода́ воно́ вороги́ врожа́ю встава́ти встаю́ встає́ встига́єш втекла́
  втя́гуй ву́ха відверта́юся відкри́ті ві́дповідь відпочива́ти відпочива́єш відтя́гнеш ві́риться ві́ру ві́рю га́рний гаря́чий гарячку́ємо
  гарячку́єте ге́паєш гляди́ говори́ годи́ну го́ді голова́ головне́ головни́й голо́дний гра́ємо гризе́ гря́док грі́тися гуду́ть
  гуля́ти гу́морі гу́паєш гі́лці дава́йте Дари́ну да́хом даху́ дає́ш деда́лі деревини́ дзюрчи́ть диви́тися ди́виться ди́вишся
  дивлю́ся ди́вно диву́юся диву́є до́бра добро́ до́брі до́брим добува́ти до́вго довело́ся догори́ докона́є доко́ром допомага́є дорі́жка
  доще́м драту́є дриґо́м дрібни́ми дрібни́ці дрібні́ ду́же ду́мати ду́мають душа́ ді́ло ді́рка жа́ба жа́бам
  жа́бами жа́би жене́ живе́ животі́ жи́ти жме́ньку забува́ю забу́дьмо забу́ли зава́дило за́гадка за́здрю зазна́єшся займи́ся займу́
  за́йняті закида́ю закипи́ть закі́нчено зама́ниш зама́хуюся замо́вкли занудьгу́єш за́пах засина́ю засне́ш зате́ зати́шно зати́шніше
  затя́гуй захвали́ захо́дить за́єць збира́ти зва́тимуть зві́дси зганя́й здаю́ся здаю́ться здає́ться земле́ю земля́ Зла́ту злю́ся
  зляка́єш змага́ймося знахо́джу зна́є зно́ву зо́всім зра́нку зрива́тися зро́бить зроблю́ з’яви́вся зізна́йся зірве́ш зірви́
  ка́жеш кажи́ калю́жах ка́меню ка́ра карто́плі Катери́ну ка́чка ки́дай ки́мось кирка́ ки́слим кише́нях кладе́ш клади́ кло́поти
  кло́потів кло́піт ко́вдру ко́жен ко́жного ко́жному коли́сь кома́ндуй кома́ндує компа́нія компа́нії конце́рт корти́ть ко́шик ко́шиків
  кра́пка краса́ кра́щим кра́щого кри́ку кри́ків крича́ти куди́ купа́ється кінця́ ла́сочка ле́гко ле́гше ле́две лиша́ється ло́жкою
  ло́жку лопа́та лопа́ту лю́биш люде́й лю́ди люди́на люди́ною людськи́ лю́дям Лі́ду лі́йка лі́йку літа́єш лі́ту ма́йстра ма́йстром Ма́рту
  ма́ти ма́є мине́ться мири́тися мовча́нку мовча́ти мовчи́ мо́жеш мо́кну мо́кра мо́кро мо́крою мо́крі молодці́ моро́з мою́ моє́ моє́му мої́
  му́сить му́ха міня́ймося місця́х наби́та набри́дло навко́ло навпаки́ на́вчиш нагни́ся наді́йне Наді́ю наздоганя́й
  найбі́льше найбі́льший найкра́ща найкра́ще найкра́щий найцікаві́ше напи́сане наполяга́ю наре́шті на́стрій насту́пного насіни́нку
  нача́льство на́че на́шу невже́ нема́є ненавми́сно несе́ш неси́ несу́ несу́ть нога́х носи́ти но́чі ну́дно 
  ніхто́ обере́жно оберта́юся обли́ччям обо́є обража́юся обра́зилися обра́зу обі́ду обійма́ю обіця́ли обі́цяне обіця́нкам
  обіця́нки обіця́ти одна́кові одно́ одно́ю одра́зу озира́юся о́ко Окса́ну Оле́ну ота́к отаки́й охоло́неш охоло́нь оце́ о́чі
  пам’ята́ють па́хне переверта́ю перевіря́ти пе́ред пережива́є переказа́ти перемага́є перепроси́ти перепрошу́ пече́ної пирого́м пирі́г
  пита́в пита́й пита́ю пиша́юся пи́шеш пла́вають поба́чимо поба́чиш поба́чу поважа́ю поверта́ється по́вне по́вний пові́рю пові́тря
  пога́не поговори́ли погово́рите погово́риш подо́бається познайо́митися позіха́ю позіха́ють поле́гшало полива́ти полива́ю полива́ють
  полива́єш помири́лися помири́тися помирі́ться помовча́ти помовчимо́ помовчу́ помідо́р помідо́рів поміча́єш пообі́дати попливли́ пора́ди
  поро́жнє порозумі́ємося по́руч поря́док посвари́лися посидимо́ поси́дь поси́дьмо послу́хай поспіша́є по́тім почало́ся почека́ють
  почина́ти почне́ пра́вда пра́вильно працю́ю прибира́й прибра́ти приведи́ пригости́ли пригоща́є приду́мав прийшо́в при́кро принесли́
  принесу́ть прови́на прокида́юся пропада́є проси́ти про́сто про́сяться півсло́ва підспі́вую піду́ пі́зно піти́ ра́дість раді́ти раді́ю
  раді́ють разі́в ра́но ра́нок раху́й раху́єш ра́цію ри́бу рипи́ть роби́ розва́га розкажи́ розклада́ються розко́люється розмо́ва
  розмовля́ємо ро́змір розповіда́й розповіда́ю розповіда́єш розумі́є руба́ти рука́ рукави́ рукави́цю рука́х ру́ку руці́ рядо́чка
  рядо́чки рядо́чок рівне́нько сва́риться сва́рка сва́рку своє́ свої́ свої́м сві́жої світа́нок свічу́ся себе́ се́рджуся се́рдитися се́рдься
  серйо́зно се́рце се́рцем сиджу́ сиди́ть сиді́ти си́ро сказа́в ска́ржиться скорі́ше скі́льки скі́нчиться слі́дом слу́хаю смачно́ю сми́кає
  смія́тимуся сни́тися сни́ться сні́дає сні́жок собо́ю собі́ соки́ра соки́ри соки́рою Соломі́ю со́нна со́нце Софі́ю со́хнуть спа́ти спи́на
  спи́ною спо́кій спокі́йно споча́тку спра́вді спро́бувати спро́бую ста́лося ста́ну стари́й сти́глий стою́ страйку́ю стра́шно стриба́ти
  сту́кає сті́льки су́мно суму́ю суха́ су́хо схо́дить сіда́й сіда́ти сіда́ю сіда́є сі́пається сі́ро сі́ю таке́ таки́й таки́м тако́го такі́
  твого́ твоє́ твоє́му терпі́ння терпі́ти ти́хо ти́ші товсті́ того́ точні́сінько трима́йся трима́ти трима́ється трі́ски трі́сне
  трі́снув тріщи́ть туди́ тягни́ тягну́ тіка́ймо тіка́ю ті́льки уважні́ше ува́жно уве́сь улю́блена умі́ю упе́ртий упе́рше усе́ усміха́юся
  усміхну́тися усю́ди уся́ фе́рмер фе́рму хара́ктер хвали́ся хвили́ни хвили́ну хлю́пає хма́рах хова́ю ходжу́ хо́дить хо́лодно хо́чуть
  ціка́ве ці́лий ці́лу ціє́ї ча́йка ча́йки чека́ю че́сно чо́боти чо́біт човна́ чого́ чому́ чому́сь чіпа́й чіпа́йте чіпа́ти чу́ли шви́дше
  шви́дший шкарпе́тки шкере́берть шлу́нок шука́ти шука́ю ща́стя щове́чора щора́зу я́блука яки́й я́мки Яри́ну іди́ іду́ ім’я́ і́нше
  і́нший Іри́ну істо́рія 
`.trim().split(/\s+/));
// Слова з гри.
registerAccentedWords(STRESS_DICT, `
  але́ ба́чити бе́рега бу́демо бу́дете було́ ви́бачення ви́бачте ви́сновком вихідни́й ву́дками
  га́рного годи́н дава́й де́рево добува́в добува́ємо добува́єте домо́вились домо́вилися домо́влений
  закида́ємо заки́немо заки́нути зали́шимо залюбки́ замо́вить запам’ята́лося збира́в збира́ємо збира́єте
  згада́лося зустрі́немося зустріча́ємося зу́стрічі коли́ коро́ткого ма́єте меда́ль мо́жемо моя́ мої́х
  на́віть неподалі́к новина́ особли́вого оча́х пере́казу поба́чимося побіжу́ погово́римо
  пожартува́лося полива́ємо полива́єте попро́сять пориба́лимо почина́ється почнемо́ працюва́в
  працюва́тиму працю́ємо прийду́ прийти́ проба́ч пропущу́ підкажи́ підхо́дить ро́зповідь розпові́м
  руба́в руба́ємо руба́єте самі́ спокійні́шого спра́вами сюди́ сі́яла сі́яли сі́яти сі́ємо сі́єте
  така́ таки́х твої́х тепе́р тоді́ уточни́ хвили́н хоті́лося хо́четься цього́ цьому́ чужи́х
  я́блуко я́блуком якра́з якщо́
  Андрі́й Андрі́єві Богда́н Богда́нові Ві́ктора Ві́кторе Ві́кторові Ві́ктором Ві́рою Га́лею
  Дани́лові Дари́ною Зла́тою Катери́ною Ле́вові Ле́сею Лі́дою Макси́м Макси́мові Ма́ртою
  Наді́єю Наза́р Наза́рові Окса́ною Оле́ною Оста́п Оста́пові Павла́ Павло́ Павло́м Павло́ві
  Петра́ Петро́ Петро́м Рома́н Рома́нові Соломі́єю Софі́єю Степа́н Степа́нові Тара́с Тара́сові
  Яри́ною І́гореві І́горем І́горю І́горя Іри́ною
  бере́ться ва́ми ва́жко вдало́ся ви́бач відпочи́ти ву́дки ву́дку гада́єш гада́ю гово́рить
  говори́ти да́лі да́ти дістава́й доре́чне за́раз займу́ся закида́й закінчі́мо залишу́ся запа́с запита́й
  збира́тиму згада́ю зміни́ти знайо́млюся зна́ти зна́ю зна́єш зробі́мо його́ ма́ю ма́тимеш мо́же мо́жна можли́во
  навчи́тися напе́вно наса́мперед насі́ння невда́лий невда́ло невели́ку нічо́го нія́к нови́ни ново́го новину́
  о́бмаль одну́ пам’ята́ймо перепочи́нку перепочи́ну перепочи́ти перекуси́ти переказа́ли пере́рва пере́рву
  пита́єш пізні́ше поговори́ти поговорі́мо поза́ду по́ки помі́чу попо́внити пориба́лю
  поспіша́ймо поста́вити потрі́бна почува́юся приє́мно приєдна́юся принесу́ принеси́ продо́вжуй про́тягом профе́сію
  ра́зом риболо́вля риболо́влі роби́ти роби́ли робо́та робо́ті розберемо́ся розповісти́ рюкзака́
  своє́ю свої́й свої́ми свою́ скри́ні спра́ву спра́вах те́мпу тро́хи урожа́ю усіма́ фе́рма фе́рмі хвили́нка
  бракува́ло бу́де вдає́ться ви́йде води́ всти́гли відпочи́немо ві́зьмеш га́рно годи́нку го́лодно гря́дку добува́ла
  добува́ли до́сі ду́маю жа́ртів закі́нчити за́тінку зачепи́ло збира́ла збира́ли збира́тися зві́дки змо́жу знайти́
  зро́бимо зроби́ти зу́стріч ка́жуть ка́мінь конкре́тного коро́тку кра́ще культу́ри ладна́ємо малува́то ма́єш мина́є
  мно́ю мрі́ю мі́сце насіни́ни неда́вно нове́ нудьгува́ти ньо́го обіця́ю пам’ята́ю пам’ята́єш переку́сиш пла́нах плану́ю
  поклади́ полива́ли пото́чну потрі́бно прига́дую пригоща́йся підкажі́ть ра́зу рані́ше ре́чі робо́ти розмо́ву руба́ла
  руба́ли са́пці сказа́ти скри́ню слова́ми спе́ршу спро́буймо спро́буємо схо́же сі́яв таку́ твоя́ ти́хе ти́ху то́чно тре́ба
  уже́ упійма́ти фе́рми часті́ше ча́су че́рез шокола́дну що́до і́ншим і́нших ї́сти
  Андрі́ю Андрі́я Андрі́єм Богда́на Богда́не Богда́ном Ві́ктор Ві́ра Ві́ри Ві́ро Га́лю Га́ля Га́лі Дани́ла Дани́ле
  Дани́ло Дани́лом Дари́на Дари́ни Дари́но Зла́та Зла́ти Зла́то Катери́на Катери́ни Катери́но Ле́ва Ле́ве Ле́вом Ле́сю
  Ле́ся Ле́сі Лі́да Лі́ди Лі́до Макси́ма Макси́ме Макси́мом Марка́ Марко́ Марко́м Ма́рку Ма́рта Ма́рти Ма́рто Наді́я
  Наза́ра Наза́ре Наза́ром Окса́на Оле́на Оле́ни Оле́но Оста́па Оста́пе Оста́пом Па́вле Пе́тре Рома́на Рома́не Рома́ном
  Соломі́я Соломі́є Соломі́ї Софі́я Софі́є Софі́ї Степа́на Степа́не Степа́ном Тара́са Тара́се Тара́сом Яри́на Яри́ни
  Яри́но І́гор Іри́на Іри́ни Іри́но
  хвили́нку хви́льку хо́чеш хо́чу ході́мо ціка́во чого́сь
  вона́ вони́ не́ї не́ю ньо́му ни́ми йому́ во́ду гро́ші гроше́й горі́ по́лі селі́ доро́га доро́гу доро́гою коро́ва коро́ву си́ру хлі́ба ставку́ птахи́ горо́д горо́ду горо́ді горо́дом обі́д грядки́
  ку́ри гу́си го́ри ці́ни ду́шу кущі́ борщу́ си́ній була́ прийшла́ пішла́ зайшла́ ско́ро ніде́ я́кось ма́буть дя́кувати
  ді́вчина ді́вчини ді́вчині ді́вчину ді́вчиною копа́ти копа́ю копа́єш копа́є копа́ємо копа́ють копа́в копа́ла копа́ли копа́й чу́ти яка́ яке́ які́ яку́
`.trim().split(/\s+/));

function suffixStress(t, n) {
  if (n < 2) return -1;
  // The particle never carries the stress: запита́лася follows запита́ла.
  const reflexive = /^(.*[аеєиіїоуюяйвлтш])(ся|сь)$/.exec(t);
  if (reflexive && n >= 3 && /(в|л[аио]|[аяую]ю|[ая]є|[ая]єш|[ая]ємо|[аую]ють|ти)$/.test(reflexive[1])) {
    const k = suffixStress(reflexive[1], n - (reflexive[2] === 'ся' ? 1 : 0));
    if (k >= 0) return k;
  }
  // збира́тиму and збира́тимеш keep the stress of збира́ти.
  const future = /^(.+ти)м(у|еш|е|емо|ете|уть)$/.exec(t);
  if (future) {
    const base = n - (/^(емо|ете)$/.test(future[2]) ? 2 : 1);
    return Object.hasOwn(STRESS_DICT, future[1]) ? STRESS_DICT[future[1]] : suffixStress(future[1], base);
  }
  // Переко́чувати, розмальо́вую: a verb made longer with -ува- keeps the stress before it. Відчува́ти has чу in its root.
  const longer = /^((?:пере|ви|за|при|роз|під|на|по|об|від|до|про|з|с|у|в).*(?:[аеєиіїоуюя][^аеєиіїоуюя]*[чшщж]|ов))ува?(?:в|л[аио]|ти|нн[яюі]|ю|єш?|ємо|єте|ють)$/.exec(t);
  if (longer && !/(?:^|від|по|пере|роз|при|спів|за)чува?/.test(t)) return longer[1].match(/[аеєиіїоуюя]/g).length - 1;
  const rules = [
    [/(ція|ції|цію|сія|сії|сію)$/, n - 3],
    [/(ц|с)ією$/, n - 4],
    [/іш(ий|а|е|і|у)$/, n - 2],
    [/іш(ого|ому|ими|ою)$/, n - 3],
    [/(а|я)ймо$|(а|я)йте$/, n - 2],
    [/[аяую](ю|є|єш)$/, n - 2],
    [/[аяую](ємо|єте)$/, n - 3],
    [/(ать|ять|ить|іть|ишся|ешся)$/, n - 1],
    [/(ування|ювання)$/, n - 2],
    [/(ання|яння)$/, n - 2],
    [/ення$/, n >= 4 ? n - 2 : 0],
    [/(ості|остей)$/, n - 3],
    [/ість$/, n - 2],
    [/(ського|ському|ській|ська|ське|ські|ський|цький|зький)$/, n - 2],
    [/(увати|ювати|ивати|ати|яти)$/, n - 2],
    [/(ають|яють|ують|юють)$/, n - 2],
    [/(ала|ила|ула|ела|яла|іла|али|или|ули|ели|яли|іли|ало|ило|уло)$/, n - 2]
  ];
  for (const [re, k] of rules) if (re.test(t)) return Math.max(0, k);
  return -1;
}

export const REACTION_JOINER_SRC =
  /(?:м+(?:[-‑–]м+)+|а+(?:[-‑–]а+)+|о+(?:[-‑–]о+)+|у+(?:[-‑–]у+)+|е+(?:[-‑–]е+)+|і+(?:[-‑–]і+)+|о+-?г+о+(?:[-‑–]г+о+)*|е+-?г+е+(?:[-‑–]г+е+)*[-‑–]?й?|г+е+й[-‑–]г+е+й|о+й[-‑–]й+о+й(?:[-‑–]й+о+й)*|о+й(?:[-‑–]о+й)+|а+й[-‑–]я+й(?:[-‑–]я+й)*|а+й(?:[-‑–]а+й)+|н+у+[-‑–]н+у+|о+п+[-‑–]п+а+|о+в+[-‑–]в+а+|к+у+[-‑–]к+у+|т+у+к[-‑–]т+у+к|к+х+м+[-‑–]к+х+м+|к+х+е+(?:[-‑–]к+х+е+)*|г+[иі][-‑–]г+[иі](?:[-‑–]г+[иі])*|о+х[-‑–]о+х|а+х[-‑–]а+х|е+х[-‑–]е+х|у+х[-‑–]т[иы]+|т+с+[-‑–]с+|ш+[-‑–]ш+|п+ф+[-‑–]ф+|б+р+[-‑–]р+|а+(?:[-‑–][хг][аео])+|[іи]+(?:[-‑–][хг][іи])+|(?:м+у+а+|б+у+а+|у+а+)(?:[-‑–]?[хг]а+)+|(?:п+ф+|п+х+)[-‑–]?[хф]?[аео](?:[-‑–][хф]?[аео])*|(?:х[аіиеоє]|г[аіиео])(?:[-‑–](?:х[аіиеоє]|г[аіиео]))+)/u.source;

/** Секунди для літери, написаної `run` разів. Довгий вигук росте й за звичну межу, лише повільніше. */
export function drawnLength(duration, stretch, cap, run) {
  const wish = duration + stretch * (run - 1);
  return wish <= cap || cap < 0.3 ? Math.min(cap, wish) : Math.min(cap * 1.7, cap + (wish - cap) * 0.45);
}
/** Те саме для голосного всередині звичайного слова, як множник. */
export const drawnFactor = (run) => run <= 5 ? 1 + 0.58 * (run - 1) : Math.min(5, 3.32 + 0.22 * (run - 5));

export const EN_WORDS = {
  'hello': 'хелоу', 'world': 'ворлд', 'using': 'юзінґ', 'pure': 'пюр', 'web': 'веб', 'audio': 'одіо',
  'api': 'ейпіай', 'speaking': 'спікінґ', 'am': 'ем', 'the': 'зе', 'is': 'із', 'you': 'ю', 'how': 'хау',
  'are': 'ар', 'i': 'ай', 'test': 'тест', 'english': 'інґліш', 'speech': 'спіч', 'voice': 'войс'
};

export const EN_RULES = [
  [/tion/g, 'шн'], [/sh/g, 'ш'], [/ch/g, 'ч'], [/th/g, 'з'], [/ph/g, 'ф'], [/ck/g, 'к'], [/qu/g, 'кв'],
  [/oo/g, 'у'], [/ee/g, 'і'], [/ea/g, 'і'], [/c(?=[eiy])/g, 'с'],
  [/a/g, 'е'], [/b/g, 'б'], [/c/g, 'к'], [/d/g, 'д'], [/e/g, 'е'], [/f/g, 'ф'], [/g/g, 'ґ'], [/h/g, 'х'],
  [/i/g, 'і'], [/j/g, 'ж'], [/k/g, 'к'], [/l/g, 'л'], [/m/g, 'м'], [/n/g, 'н'], [/o/g, 'о'], [/p/g, 'п'],
  [/q/g, 'к'], [/r/g, 'р'], [/s/g, 'с'], [/t/g, 'т'], [/u/g, 'а'], [/v/g, 'в'], [/w/g, 'в'], [/x/g, 'кс'],
  [/y/g, 'і'], [/z/g, 'з']
];

const IOTATED_VOWELS = { 'я': 'а', 'ю': 'у', 'є': 'е', 'ї': 'і' };
export const FULL_SOFT = new Set(['т', 'д', 'н', 'с', 'з', 'ц', 'дз', 'л', 'р']);
export const IOT_GLIDE_MIN = 0.049;
const VOICEN = { 'п': 'б', 'т': 'д', 'х': 'г', 'к': 'ґ', 'ш': 'ж', 'с': 'з', 'ц': 'дз', 'ч': 'дж' };
const VOICED_OBS = new Set(['б', 'д', 'г', 'ґ', 'ж', 'з', 'дж', 'дз']);
export const MIN_DURATION = {
  'а': 0.052, 'о': 0.049, 'у': 0.045, 'е': 0.048, 'и': 0.043, 'і': 0.043,
  'м': 0.042, 'н': 0.040, 'л': 0.040, 'р': 0.033, 'й': 0.026, 'в': 0.037,
  'з': 0.047, 'ж': 0.067, 'г': 0.039, 'с': 0.054, 'ш': 0.058, 'ф': 0.050, 'х': 0.046,
  'б': 0.038, 'д': 0.039, 'ґ': 0.044, 'п': 0.042, 'т': 0.044, 'к': 0.049,
  'ц': 0.061, 'ч': 0.064, 'дз': 0.064, 'дж': 0.067
};

const STRESS_MARK = '\u0301';
export const isStressMark = (ch) => ch === STRESS_MARK || ch === '´';

const HUM_WORD = /м+(?:[-‑–]м+)+/u.source;
const FOCUS_WORD = HUM_WORD + '|' + /(?:\d+(?:[-‑–][\p{L}]+)?|[\p{L}\p{M}'’ʼ´]+)/u.source;
// **слово** from the editor, or *слово* written by hand.
const FOCUS_MARK = /(?<!\*)\*\*?/u.source + '(' + FOCUS_WORD + ')' + /\*\*?(?!\*)/u.source;
const focusMatches = (text) => text.matchAll(new RegExp(FOCUS_MARK, 'giu'));
/** Де в тексті починається кожне позначене слово. */
export const focusStarts = (text) => new Set(Array.from(focusMatches(text), m => (m.index ?? 0) + m[0].indexOf(m[1])));
// ~ці слова~ кажуть пошепки.
export const whisperedLetters = (text) => {
  const marked = new Set();
  let k = 0, open = -1;
  for (const ch of text) { if (ch === '~') open = open < 0 ? k : -1; else if (open >= 0) marked.add(k); k++; }
  // Незакритий ~ нічого не позначає.
  if (open >= 0) for (const i of [...marked]) if (i > open) marked.delete(i);
  return marked;
};

// Текст → звуки

export function rnd(i) {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function latinToCyrillic(word) {
  if (EN_WORDS[word]) return EN_WORDS[word];
  let w = word;
  for (const [pat, rep] of EN_RULES) w = w.replace(pat, rep);
  return w;
}

function mkPh(key, src, extra = {}) {
  const base = PHONEMES[key];
  return {
    ...base,
    type: 'ph',
    key,
    char: key,
    srcIdx: src,
    dur0: base.dur,
    dur: base.dur,
    isVowel: base.c === 'V',
    soft: false,
    durMul: 1,
    li: -1,
    t0: 0,
    t1: 0,
    areas: base.areas.slice(),
    ...extra
  };
}

function interjectionSegments(letters, tk, allowContextual = false) {
  const text = letters.join('');
  const tkSrc = tk.src ;
  for (const profile of INTERJECTIONS) {
    if (profile.contextualPunctOnly && !allowContextual) continue;
    const match = profile.pattern.exec(text);
    if (!match) continue;
    const w = { text, isFunc: false, isLatin: false, focus: tk.focus, reaction: profile };
    const sounds = [];
    let coreSoundIdx = -1;

    if (profile.syllablePattern) {
      const flags = profile.syllablePattern.flags.includes('g') ? profile.syllablePattern.flags : `${profile.syllablePattern.flags}g`;
      const sylls = Array.from(text.matchAll(new RegExp(profile.syllablePattern.source, flags)));
      if (!sylls.length) continue;
      const effectiveKind = (profile.laughKind === 'open' && sylls.length >= 5) ? 'maniacal' : (profile.laughKind ?? 'open');
      w.laughKind = effectiveKind;
      const nSyll = sylls.length;
      for (let sIdx = 0; sIdx < nSyll; sIdx++) {
        const m = sylls[sIdx];
        const isLast = sIdx === nSyll - 1;
        const isMid = sIdx > 0 && !isLast;
        const rateMul = effectiveKind === 'maniacal'
          ? (isLast ? 1.32 : isMid ? 0.84 : 0.96)
          : effectiveKind === 'deep'
            ? (isLast ? 1.28 : 1.08)
            : effectiveKind === 'giggle'
              ? (isLast ? 1.12 : 0.88)
              : (isLast ? 1.16 : 1.0);
        let localAt = m.index ?? 0;
        const groups = m.slice(1);
        for (let gi = 0; gi < groups.length; gi++) {
          const run = groups[gi];
          if (!run) continue;
          const first = localAt;
          localAt += run.length;
          if (run[0] === 'ь') {
            const prev = sounds[sounds.length - 1];
            if (prev && !prev.isVowel) prev.soft = true;
            continue;
          }
          const customKey = profile.syllablePhones?.[gi];
          const isIot = !customKey && Object.hasOwn(IOTATED_VOWELS, run[0]);
          if (isIot) {
            const prev = sounds[sounds.length - 1];
            if (run[0] !== 'ї' && prev && !prev.isVowel && prev.key !== 'й') {
              prev.soft = true;
            } else {
              const av = run[0] === 'ю' ? 0.41 : 0.35;
              const dur0 = run[0] === 'ю' ? 0.075 : 0.064;
              sounds.push(mkPh('й', tkSrc[first], { av, dur0, w, iotGlide: true }));
            }
          }
          const baseKey = customKey || (isIot ? IOTATED_VOWELS[run[0]] : run[0]);
          const durVal = profile.syllableDur?.[gi] ?? profile.duration[gi] ?? 0.08;
          const stretchVal = profile.syllableStretch?.[gi] ?? 0.015;
          const rawDur = Math.min(durVal + stretchVal * 4, durVal + stretchVal * (run.length - 1));
          const soundIdx = sounds.length;
          const seg = mkPh(baseKey, tkSrc[first], {
            w,
            char: run[0],
            dur0: rawDur * rateMul,
            repeatSrc: run.length > 1 ? tkSrc.slice(first, localAt) : undefined
          });
          if (coreSoundIdx < 0 && seg.isVowel) coreSoundIdx = soundIdx;
          sounds.push(seg);
        }
      }
      if (!sounds.length) continue;
      const clampedCore = Math.max(0, Math.min(sounds.length - 1, coreSoundIdx >= 0 ? coreSoundIdx : 0));
      sounds[0].wordInitial = true;
      sounds[sounds.length - 1].wordFinal = true;
      w.reactionCore = sounds[clampedCore];
      w.reactionCore.isReactionCore = true;
      w.reactionCore.isStressed = true;
      w.reactionEnd = sounds[sounds.length - 1];
      return sounds;
    }

    let at = 0;
    const groups = match.slice(1);
    for (let i = 0; i < groups.length; i++) {
      const run = groups[i];
      if (!run) continue;
      const first = at;
      at += run.length;
      if (run[0] === 'ь') {
        const prev = sounds[sounds.length - 1];
        if (prev && !prev.isVowel) prev.soft = true;
        continue;
      }
      const isIot = Object.hasOwn(IOTATED_VOWELS, run[0]);
      if (isIot) {
        const prev = sounds[sounds.length - 1];
        if (run[0] !== 'ї' && prev && !prev.isVowel && prev.key !== 'й') {
          prev.soft = true;
        } else {
          const av = run[0] === 'ю' ? 0.41 : 0.35;
          const dur0 = run[0] === 'ю' ? 0.075 : 0.064;
          sounds.push(mkPh('й', tkSrc[first], { av, dur0, w, iotGlide: true }));
        }
      }
      const baseKey = profile.phones?.[i] || (isIot ? IOTATED_VOWELS[run[0]] : run[0]);
      const durVal = profile.duration[i] ?? profile.duration[profile.duration.length - 1] ?? 0.1;
      const stretchVal = profile.stretch[i] ?? 0;
      const capVal = profile.cap[i] ?? durVal;
      const soundIdx = sounds.length;
      if (i === profile.vowel) coreSoundIdx = soundIdx;
      if ((tk.mark ?? -1) >= first && (tk.mark ?? -1) < at && VOWELS.includes(run[0])) coreSoundIdx = soundIdx;
      sounds.push(mkPh(baseKey, tkSrc[first], {
        w,
        char: run[0],
        dur0: drawnLength(durVal, stretchVal, capVal, run.length),
        repeatSrc: run.length > 1 ? tkSrc.slice(first, at) : undefined
      }));
    }
    if (!sounds.length) continue;
    const clampedCore = Math.max(0, Math.min(sounds.length - 1, coreSoundIdx >= 0 ? coreSoundIdx : profile.vowel));
    sounds[0].wordInitial = true;
    sounds[sounds.length - 1].wordFinal = true;
    w.reactionCore = sounds[clampedCore];
    w.reactionCore.isReactionCore = true;
    w.reactionCore.isStressed = true;
    w.reactionEnd = sounds[sounds.length - 1];
    return sounds;
  }
  return null;
}

function wordToSegments(tk, allowContextual = false, context = -1) {
  let orig = (tk.letters ?? []).slice();
  let letters = orig.map(c => Array.from(c.toLowerCase())[0] || c);
  let src = (tk.src ).slice();
  let mark = tk.mark ?? -1;

  const reaction = interjectionSegments(letters, tk, allowContextual);
  if (reaction) return reaction;

  const isLatin = letters.some(c => /[a-z]/.test(c));
  if (isLatin) {
    const ua = Array.from(latinToCyrillic(letters.join('')));
    const n = src.length;
    src = ua.map((_, k) => (tk.src )[Math.min(n - 1, Math.floor(k * n / ua.length))]);
    letters = ua;
    orig = ua;
    mark = -1;
  } else if (mark < 0) {
    const hasLower = orig.some(c => c !== c.toUpperCase());
    if (hasLower) {
      for (let i = 1; i < orig.length; i++) {
        if (VOWELS.includes(letters[i]) && orig[i] !== orig[i].toLowerCase()) { mark = i; break; }
      }
    }
  }

  const out = [];
  const spelling = letters.join('');
  let aposPending = false;
  for (let i = 0; i < letters.length; i++) {
    const ch = letters[i], s = src[i];
    if (APOSTROPHES.includes(ch)) { aposPending = true; continue; }
    if (ch === 'ь') {
      const prev = out[out.length - 1];
      if (prev && !prev.isVowel) { prev.soft = true; prev.durMul *= 1.08; }
      continue;
    }
    const prevL = letters[i - 1] || '', nextL = letters[i + 1] || '';
    if (!isLatin && ch === 'т' && prevL === 'с' && (nextL === 'н' || nextL === 'д')) {
      aposPending = false;
      continue;
    }
    const pair = ch + (letters[i + 1] || '');
    if (!isLatin && (pair === 'дж' || pair === 'дз')) {
      const before = spelling.slice(0, i + 1);
      const atPrefix = /^(?:під|від|над|перед|од)$/u.test(before);
      if (!atPrefix || spelling.startsWith('піджак')) {
        out.push(mkPh(pair, s, { li: i, repeatSrc: [s, src[i + 1]] }));
        i++;
        aposPending = false;
        continue;
      }
    }
    if (ch === 'щ') {
      out.push(mkPh('ш', s, { dur0: 0.075, li: i }), mkPh('ч', s, { dur0: 0.085, li: i }));
      aposPending = false;
      continue;
    }
    if (Object.hasOwn(IOTATED_VOWELS, ch)) {
      const prev = out[out.length - 1];
      const stretchSame = prev && prev.isVowel && prev.char === ch && ((letters[i + 1] === ch) || letters[i - 2] === ch);
      if (stretchSame) {
        out.push(mkPh(IOTATED_VOWELS[ch], s, { char: ch, li: i }));
        aposPending = false;
        continue;
      }
      const spelledSoft = ch !== 'ї' && prev && !prev.isVowel && prev.key !== 'й'
        && !aposPending && letters[i - 1] !== 'ь';
      if (spelledSoft) {
        prev.soft = true;
      } else {
        const av = ch === 'ю' ? 0.41 : 0.35;
        const dur0 = ch === 'ю' ? 0.082 : 0.072;
        out.push(mkPh('й', s, { av, dur0, li: i, iotGlide: true }));
      }
      out.push(mkPh(IOTATED_VOWELS[ch], s, {
        char: ch, li: i, iotation: spelledSoft ? 'soft' : 'glide'
      }));
      aposPending = false;
      continue;
    }
    if (PHONEMES[ch]) {
      out.push(mkPh(ch, s, { li: i }));
      aposPending = false;
    }
  }
  if (!out.length) return out;

  for (let k = 0; k < out.length - 1; k++) {
    const a = out[k], b = out[k + 1];
    if (!a.isVowel && a.key !== 'й' && b.isVowel && b.key === 'і' && !b.iotation) a.soft = true;
  }

  if (!isLatin) {
    let write = 0;
    for (const current of out) {
      const previous = out[write - 1];
      if (previous && !current.isVowel && previous.key === current.key
        && (previous.li ?? -1) + (previous.letterWidth || 1) === current.li) {
        previous.soft ||= current.soft;
        previous.durMul = Math.min(2.05, previous.durMul + 0.68);
        previous.repeatSrc ||= [previous.srcIdx];
        if (current.repeatSrc) previous.repeatSrc.push(...current.repeatSrc);
        else previous.repeatSrc.push(current.srcIdx);
        previous.letterWidth = (current.li ?? 0) - (previous.li ?? 0) + (current.letterWidth || 1);
      } else {
        if ((current.key?.length ?? 0) === 2) current.letterWidth = 2;
        out[write++] = current;
      }
    }
    out.length = write;

    // Протягнуті однакові голосні зливаються (у співі від 2, як «Ааа», у мовленні від 3, як «Таааак!»)
    const collapsed = [];
    for (let i = 0; i < out.length; ) {
      const cur = out[i];
      if (!cur.isVowel) {
        collapsed.push(cur);
        i++;
        continue;
      }
      let j = i + 1;
      while (j < out.length && out[j].isVowel && out[j].key === cur.key
        && (out[j - 1].li ?? -1) + (out[j - 1].letterWidth || 1) === out[j].li) {
        j++;
      }
      const runLen = j - i;
      if (runLen >= 3) {
        cur.durMul = cur.durMul * drawnFactor(runLen);
        cur.repeatSrc = out.slice(i, j).map(s => s.srcIdx);
        cur.letterWidth = ((out[j - 1].li ?? cur.li ?? 0) - (cur.li ?? 0)) + 1;
        if (runLen >= 3) cur.isStressed = true;
        collapsed.push(cur);
        i = j;
      } else {
        collapsed.push(cur);
        i++;
      }
    }
    out.length = 0;
    out.push(...collapsed);
  }

  for (let k = out.length - 2; k >= 0; k--) {
    const a = out[k], b = out[k + 1];
    let nk = null;
    if (a.key === 'г' && b.key === 'к') nk = 'х';
    else if (a.key && b.key && VOICEN[a.key] && VOICED_OBS.has(b.key)) nk = VOICEN[a.key];
    if (nk) out[k] = mkPh(nk, a.srcIdx, { soft: a.soft, durMul: a.durMul, li: a.li, repeatSrc: a.repeatSrc });
  }

  const text = letters.filter(c => !APOSTROPHES.includes(c)).join('');
  const vIdx = [];
  out.forEach((p, k) => { if (p.isVowel) vIdx.push(k); });
  const n = vIdx.length;
  const isFunc = ((mark < 0) && n <= 1 && FUNC_WORDS.has(text)) || n === 0;
  let stressK = -1;
  if (n > 0) {
    if (mark >= 0) {
      const k = vIdx.findIndex(idx => out[idx].li === mark || out[idx].repeatSrc?.includes(src[mark]));
      stressK = k >= 0 ? k : -1;
    }
    if (stressK < 0) {
      const forcedK = vIdx.findIndex(idx => out[idx].isStressed);
      if (forcedK >= 0) stressK = forcedK;
      else if (context >= 0 && !isLatin) stressK = Math.min(n - 1, context);
      else if (!isLatin && Object.hasOwn(STRESS_DICT, text)) stressK = Math.min(n - 1, STRESS_DICT[text]);
      else if (isFunc) stressK = -1;
      else {
        const known = isLatin ? -1 : dictionaryStress(text);
        const sk = isLatin || known >= 0 ? known : suffixStress(text, n);
        stressK = sk >= 0 ? Math.min(n - 1, sk) : (n <= 2 ? 0 : n - 2);
      }
    }
  }
  const w = { text, isFunc, isLatin, focus: tk.focus, nSyll: n };
  out.forEach(p => { p.w = w; });
  vIdx.forEach((idx, k) => { out[idx].isStressed = (k === stressK); });
  out[0].wordInitial = true;
  out[out.length - 1].wordFinal = true;
  return out;
}

export function textToSegments(rawText) {
  const raw = Array.from(rawText);
  const focused = focusStarts(rawText);
  const humJoiners = new Set();
  for (const match of rawText.matchAll(new RegExp(/(?<![\p{L}\p{M}])/u.source + REACTION_JOINER_SRC + /(?![\p{L}\p{M}])/u.source, 'giu'))) {
    for (let i = 0; i < match[0].length; i++) {
      if ('-‑–'.includes(match[0][i])) humJoiners.add((match.index ?? 0) + i);
    }
  }
  const isLetter = (c) => /\p{L}/u.test(c);
  const isApos = (c) => APOSTROPHES.includes(c);
  const tokens = [];
  let cur = null;
  const flush = () => { if (cur) { tokens.push(cur); cur = null; } };
  const HYPH_ORD_RE = /^(?:й|ий|ій|ого|ього|го|ому|ьому|му|им|ім|ої|ьої|ї|ою|ьою|их|іх|ими|іми|ти|ми|ма|тьма|ома|а|я|у|ю|е|є|і|м|х)$/iu;
  const BARE_ORD_RE = /^(?:й|ий|ій|ого|ього|го|ому|ьому|му|ої|ьої|ою|ьою|их|іх|ими|іми|ти|тьма)$/iu;

  for (let k = 0, offset = 0; k < raw.length; ) {
    const ch = raw[k];
    if (humJoiners.has(offset)) {
      offset += ch.length;
      k++;
      continue;
    }
    if (isApos(ch) && cur && k + 1 < raw.length && isLetter(raw[k + 1])) {
      cur.letters.push("'");
      (cur.src ).push(k);
      offset += ch.length;
      k++;
    } else if (isLetter(ch) && !isApos(ch)) {
      if (!cur) cur = { type: 'word', letters: [], src: [], mark: -1, focus: focused.has(offset) };
      cur.letters.push(ch);
      (cur.src ).push(k);
      offset += ch.length;
      k++;
    } else if (isStressMark(ch)) {
      const vowel = cur?.letters?.at(-1);
      if (vowel && VOWELS.includes(vowel.toLowerCase())) cur.mark = cur.letters.length - 1;
      offset += ch.length;
      k++;
    } else if (/\d/.test(ch)) {
      flush();
      const startK = k;
      const startOff = offset;
      let intPart = '';
      while (k < raw.length && /\d/.test(raw[k])) {
        intPart += raw[k];
        offset += raw[k].length;
        k++;
      }
      let decPart;
      if (k + 1 < raw.length && (raw[k] === '.' || raw[k] === ',') && /\d/.test(raw[k + 1])) {
        let peek = k + 1;
        while (peek < raw.length && /\d/.test(raw[peek])) peek++;
        if (!(peek + 1 < raw.length && raw[peek] === '.' && /\d/.test(raw[peek + 1]))) {
          offset += raw[k].length;
          k++;
          decPart = '';
          while (k < raw.length && /\d/.test(raw[k])) {
            decPart += raw[k];
            offset += raw[k].length;
            k++;
          }
        }
      }
      let suffix;
      if (decPart === undefined && k < raw.length) {
        const hasHyphen = raw[k] === '-' || raw[k] === '‑' || raw[k] === '–';
        let sk = hasHyphen ? k + 1 : k;
        let soff = hasHyphen ? offset + raw[k].length : offset;
        let sfx = '';
        while (sk < raw.length && (isLetter(raw[sk]) || isStressMark(raw[sk]))) {
          if (!isStressMark(raw[sk])) sfx += raw[sk];
          soff += raw[sk].length;
          sk++;
        }
        const re = hasHyphen ? HYPH_ORD_RE : BARE_ORD_RE;
        if (sfx && re.test(sfx) && (sk >= raw.length || !/\d/.test(raw[sk]))) {
          suffix = sfx;
          k = sk;
          offset = soff;
        }
      }
      tokens.push({
        type: 'num',
        intPart,
        decPart,
        suffix,
        srcFrom: startK,
        srcTo: k - 1,
        focus: focused.has(startOff)
      });
    } else if (ch === '-' || ch === '–' || ch === '—') {
      const joiner = cur && raw[k + 1] && isLetter(raw[k + 1]) && (cur.letters?.length ?? 0) > 0;
      flush();
      if (!joiner) tokens.push({ type: 'punct', ch: ',', src: k });
      offset += ch.length;
      k++;
    } else if (/\s/.test(ch)) {
      flush();
      if (ch === '\n') tokens.push({ type: 'punct', ch: '.', src: k });
      offset += ch.length;
      k++;
    } else if ('.,!?;:…'.includes(ch)) {
      flush();
      tokens.push({ type: 'punct', ch, src: k });
      offset += ch.length;
      k++;
    } else {
      flush();
      offset += ch.length;
      k++;
    }
  }
  flush();

  // Числа стають узгодженими наголошеними українськими словами
  const resolvedTokens = [];
  const UK_CONJ = new Set(['і', 'й', 'та', 'або', 'чи', 'до', 'по']);
  let prevWord;
  let prevWord2;
  let prevNumCase;

  for (let i = 0; i < tokens.length; i++) {
    const tk = tokens[i];
    if (tk.type === 'punct') {
      resolvedTokens.push(tk);
      prevWord = undefined;
      prevWord2 = undefined;
      prevNumCase = undefined;
      continue;
    }
    if (tk.type === 'word') {
      resolvedTokens.push(tk);
      const wStr = tk.letters.join('').toLowerCase();
      prevWord2 = prevWord;
      prevWord = wStr;
      if (!UK_CONJ.has(wStr)) prevNumCase = undefined;
      continue;
    }
    const nextTk = tokens[i + 1];
    const nextWord = nextTk?.type === 'word' ? nextTk.letters.join('').toLowerCase() : undefined;
    const prevIsConj = Boolean(prevWord && (prevWord === 'і' || prevWord === 'й' || prevWord === 'та' || prevWord === 'або' || prevWord === 'чи'));
    const res = resolveNumberToken({
      intPart: tk.intPart,
      decPart: tk.decPart,
      suffix: tk.suffix,
      prevWord,
      prevWord2,
      prevIsConjunction: prevIsConj,
      prevNumCase,
      nextWord,
      lang: 'uk'
    });
    const spanFrom = tk.srcFrom ?? 0;
    const spanLen = Math.max(1, (tk.srcTo ?? spanFrom) - spanFrom + 1);
    res.words.forEach((word, wIdx) => {
      const { letters, mark } = splitAccentedWord(word);
      const mappedSrcIdx = spanFrom + Math.min(spanLen - 1, Math.floor((wIdx * spanLen) / res.words.length));
      resolvedTokens.push({
        type: 'word',
        letters,
        src: letters.map(() => mappedSrcIdx),
        mark,
        focus: tk.focus && wIdx === 0
      });
    });
    prevWord2 = prevWord;
    prevWord = res.words[res.words.length - 1]?.toLowerCase() ?? tk.intPart;
    prevNumCase = res.resolvedCase;
  }

  const segs = [];
  let pending = null;
  let prevWasWord = false, prevFunc = false;

  const flushPunct = () => {
    if (!pending) return;
    const s = pending.chars;
    let kind = 'comma';
    if (s.includes('?') && s.includes('!')) kind = 'surprised_question';
    else if (s.includes('?')) kind = 'question';
    else if ((s.match(/!/g) || []).length >= 2) kind = 'excl_strong';
    else if (s.includes('!')) kind = 'excl';
    else if (s.includes('…') || (s.match(/\./g) || []).length >= 3) kind = 'ellipsis';
    else if (s.includes('.')) kind = 'period';
    if (segs.length && segs[segs.length - 1].type !== 'pause') {
      segs.push({ type: 'pause', kind, shout: (s.match(/!/g) || []).length >= 2, char: s[0], srcIdx: pending.src, dur: 0, durMul: 1, t0: 0, t1: 0 });
    }
    pending = null;
  };

  const plain = resolvedTokens.map(tk => tk.type === 'word' ? tk.letters.filter(c => !APOSTROPHES.includes(c)).join('').toLowerCase() : '');
  const sentenceAt = (idx) => {
    const ends = (i) => i < 0 || i >= plain.length || '.!?…'.includes(resolvedTokens[i].ch || ' ');
    let from = idx, to = idx;
    while (!ends(from - 1)) from--;
    while (!ends(to + 1)) to++;
    return plain.slice(from, to + 1).filter(Boolean);
  };
  for (let idx = 0; idx < resolvedTokens.length; idx++) {
    const tk = resolvedTokens[idx];
    if (tk.type === 'word') {
      const nextTk = resolvedTokens[idx + 1];
      const allowCtx = nextTk?.type === 'punct' && '!?…'.includes(nextTk.ch || '');
      const vowels = Array.from(plain[idx]).filter(c => VOWELS.includes(c)).length;
      const context = (vowels < 2) ? -1 : contextStress(plain[idx], vowels, plain[idx - 1], plain[idx + 1], sentenceAt(idx));
      const phs = wordToSegments(tk, allowCtx, context);
      if (!phs.length) continue;
      flushPunct();
      if (prevWasWord) segs.push({ type: 'gap', char: ' ', srcIdx: phs[0].srcIdx, func: prevFunc || phs[0].w?.isFunc, dur: 0, durMul: 1, t0: 0, t1: 0 });
      segs.push(...phs);
      prevWasWord = true;
      prevFunc = !!phs[0].w?.isFunc;
    } else {
      if (!pending) pending = { chars: '', src: tk.src };
      pending.chars += tk.ch;
      prevWasWord = false;
    }
  }
  flushPunct();
  if (segs.length && segs[segs.length - 1].type !== 'pause') {
    segs.push({ type: 'pause', kind: 'period', implicit: true, char: '.', srcIdx: raw.length - 1, dur: 0, durMul: 1, t0: 0, t1: 0 });
  }

  let start = 0;
  for (let i = 0; i < segs.length; i++) {
    if (segs[i].type !== 'pause') continue;
    const chunk = segs.slice(start, i).filter(s => s.type === 'ph');
    if (chunk.length && chunk.every(s => s.w?.isFunc)) {
      const w = chunk[chunk.length - 1].w;
      w.isFunc = false;
      const vs = chunk.filter(s => s.w === w && s.isVowel);
      if (vs.length && !vs.some(s => s.isStressed)) vs[vs.length - 1].isStressed = true;
    }
    start = i + 1;
  }
  return segs;
}
