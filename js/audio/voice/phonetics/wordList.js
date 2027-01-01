// @ словник наголосів: читання й відмінювання
/** Як закінчуються слова мови. Кожен зразок має збігтися з усім закінченням. */

const isVowel = (c) => 'аеєиіїоуюяыэё'.includes(c);
const count = (text) => Array.from(text).filter(isVowel).length;

/** Слова, написані вручну, з великою літерою на місці наголосу. Позначки пояснено в ukWords.js. */
export class WordList {
  words = new Map();
  stems = new Map();

  constructor(text, endings) { this.text = text; this.endings = endings; }

  /** Читає список, коли вимовляють перше слово. */
  load() {
    const text = this.text;
    this.text = '';
    for (const item of text.trim().split(/\s+/)) {
      const [, mark, letters, kind, first] = /^([sl]:)?([^-=~%!]+)([-=~%!])?(.*)$/.exec(item);
      const lower = letters.toLowerCase(), key = lower.replaceAll('ё', 'е'), at = Array.from(letters).findIndex((c, i) => c !== lower[i]);
      const yo = at < 0 ? lower.indexOf('ё') : -1, place = at < 0 ? yo : at, stressed = place < 0 ? -1 : count(lower.slice(0, place));
      const isYo = place >= 0 && lower[place] === 'ё';
      if (kind) this.stems.set(key, [...this.stems.get(key) ?? [], { kind: kind , stressed, vowels: count(lower), yo: isYo, first }]);
      else this.words.set((mark ?? '') + key, { index: stressed, yo: isYo });
    }
    // Книжо́к, but хмари́нок: the vowel that enters before the last letter.
    for (const [stem, entries] of [...this.stems]) for (const { kind, vowels, stressed, yo } of entries) {
      const word = stem.slice(0, -1) + 'ок';
      if (!/[^аеєиіїоуюяыэьй]к$/.test(stem) || this.words.has(word)) continue;
      if (kind === '~') this.words.set(word, { index: vowels, yo: false });
      else if (kind === '-' && stressed >= 0) this.words.set(word, { index: stressed, yo });
    }
  }

  /** `reading` розрізняє однакові написання: «s» після слів, що потребують родового, «l» після «на», «у». */
  find(word, reading = '') {
    if (this.text) this.load();
    const known = reading && this.words.get(`${reading}:${word}`) || this.words.get(word) || this.byStem(word, reading);
    if (known) return known;
    for (const [ending, letter] of this.endings.soften) {
      const softened = ending.exec(word), other = softened && this.byStem(word.slice(0, softened.index) + letter + word.slice(softened.index + 1), reading);
      if (other) return other;
    }
    const prefix = this.endings.prefix.exec(word)?.[0], rest = prefix && this.find(word.slice(prefix.length), reading);
    return rest ? { ...rest, index: rest.index + count(prefix) } : undefined;
  }

  byStem(word, reading) {
    for (let length = word.length; length > 1; length--) {
      const entries = this.stems.get(word.slice(0, length)), ending = word.slice(length);
      for (const entry of entries ?? []) {
        let onStem = this.onStem(entry, ending, reading, word[length - 1]);
        if (onStem === undefined) continue;
        const { stressed, vowels, yo, kind } = entry;
        if (onStem && this.endings.order.test(ending) && this.stems.get(word.slice(0, length) + 'и')?.some(e => e.kind === '=' && e.stressed === vowels)) onStem = false;
        if (onStem && stressed >= 0) return { index: stressed, yo };
        const last = vowels - 1 + (this.endings.early.test(ending) ? 0 : count(ending));
        return { index: Math.min(last, vowels + (this.endings.late.test(ending) ? 1 : 0)), yo: (kind === '-' ? /^е(шь|т|м|те)$/ : /^е[йюм]$/).test(ending) };
      }
    }
    return undefined;
  }

  /** Чи лишається наголос на основі перед цим закінченням, або нічого, якщо вони не пасують одне одному. */
  onStem({ kind, stressed, first }, ending, reading, last) {
    const { any, verb, plural } = this.endings;
    if (kind === '=') return verb.test(ending) || !ending && last === 'и' ? stressed >= 0 : undefined;
    if (!any.test(ending) || !ending && isVowel(last)) return undefined;
    if (kind === '-') return stressed >= 0;
    const several = ending === first ? reading !== 's' && !(reading === 'l' && /[іе]/.test(first)) : plural.test(ending);
    if (kind === '~') return !several;
    if (kind === '%') return several || !ending;
    return ending === first ? several : /^[ую]?$/.test(ending);
  }
}
