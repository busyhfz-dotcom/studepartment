// Each title is a list of word IDs. A -1 breaks phrases at skipped words or punctuation.
export type KeywordIndex = { words: string[]; titles: number[][] };
const skip = new Set("the and that this for from with into within through under are their our your its all about any not per new open closing fixed term time part full temporary permanent application applications apply call calls seeking hiring opportunity opportunities job jobs positions position role roles based year years including only required available using also will date deadline ref project projects clinicaltrial optional allowed required permitted permitted trialsrequired och des der und die les von mit pour dans une sur aux del een het den och".split(" "));
const generic = new Set("research researcher researchers associate assistant fellow fellowship grant grants scholarships scholarship phd postdoctoral scientist senior".split(" "));
const short = new Set(["ai", "md"]);
const lower = (s: string) => s.toLowerCase();
export function buildKeywordIndex(titles: string[]): KeywordIndex {
  const words: string[] = [], ids = new Map<string, number>();
  const rows: number[][] = [];
  for (const title of titles) {
    const row: number[] = [];
    const tokens = title.replace(/clinical trial (?:not allowed|optional|required)/gi, " | ").match(/[\p{L}\p{N}]+|[^\p{L}\p{N}\s]+/gu) ?? [];
    for (const token of tokens) {
      const key = lower(token);
      if ((!short.has(key) && token.length < 3) || token.length > 44 || skip.has(key) ||
          !/^\p{L}/u.test(token) || /\d{3}/.test(token)) {
        if (row.length && row.at(-1) !== -1) row.push(-1);
        continue;
      }
      if (!ids.has(key)) { ids.set(key, words.length); words.push(token[0].toUpperCase() + token.slice(1)); }
      row.push(ids.get(key)!);
    }
    if (row.at(-1) === -1) row.pop();
    if (row.length) rows.push(row);
  }
  return { words, titles: rows };
}

// Allow a single substitution, insertion, deletion or adjacent transposition.
function nearPrefix(word: string, prefix: string) {
  if (prefix.length < 5 || word.length < prefix.length - 1) return false;
  let i = 0;
  while (i < prefix.length && word[i] === prefix[i]) i++;
  const rest = prefix.slice(i + 1);
  return word.slice(i + 1).startsWith(rest) || word.slice(i).startsWith(rest) ||
    word.slice(i + 1).startsWith(prefix.slice(i)) ||
    (word[i + 1] === prefix[i] && word[i] === prefix[i + 1] && word.slice(i + 2).startsWith(rest.slice(1)));
}

export function suggestKeywords(index: KeywordIndex, input: string, limit = 6): string[] {
  const last = input.match(/[\p{L}\p{N}]+$/u)?.[0] ?? "";
  const stem = input.slice(0, input.length - last.length);
  const context = (lower(stem).match(/[\p{L}\p{N}]+/gu) ?? []).filter(t => !skip.has(t) && (t.length >= 3 || short.has(t)));
  const prefix = lower(last);
  const labels = index.words.map(lower);
  const candidates = new Map<string, { value: string; score: number; count: number }>();
  const quality = labels.map(w => w === prefix && short.has(prefix) ? 4 : w.startsWith(prefix) ? 3 : prefix.length >= 3 && w.includes(prefix) ? 2 : nearPrefix(w, prefix) ? 1 : 0);
  for (const row of index.titles) {
    if (!context.every(c => row.some(id => labels[id]?.includes(c)))) continue;
    const seen = new Set<string>();
    for (let i = 0; i < row.length; i++) {
      const id = row[i], key = labels[id];
      if (!quality[id] || context.includes(key)) continue;
      const next = row[i + 1];
      for (const pair of [false, true]) {
        if (pair && (!labels[next] || context.includes(labels[next]) || labels[next] === key)) continue;
        const phrase = index.words[id] + (pair ? " " + index.words[next] : "");
        const normalized = lower(phrase);
        if (seen.has(normalized) || lower(input.trim()) === lower(stem + phrase) || stem.length + phrase.length > 240) continue;
        seen.add(normalized);
        const existing = candidates.get(normalized);
        const adjacent = context.length && labels[row[i - 1]] === context.at(-1);
        const score = quality[id] * 100 + (adjacent ? 15 : 0) + (pair ? 0.3 : 0) -
          (!prefix && generic.has(key) && (!pair || generic.has(labels[next])) ? 12 : 0);
        if (existing) { existing.count++; existing.score = Math.max(existing.score, score); }
        else candidates.set(normalized, { value: stem + phrase, score, count: 1 });
      }
    }
  }
  const rank = (v: { score: number; count: number }) => v.score + Math.log2(v.count);
  return [...candidates.values()].sort((a,b) => rank(b) - rank(a) || a.value.localeCompare(b.value, "en"))
    .slice(0, limit).map(v => v.value);
}
