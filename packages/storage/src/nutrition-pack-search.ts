export type NutritionPackSearchQueries = {
  /** Every word must appear, as a prefix, in the names or aliases. */
  match: string;
  /** A display name begins with the words in the order typed. */
  nameStart: string;
  /** A display name contains the words in the order typed. */
  namePhrase: string;
};

export function foodSearchWords(value: string): string[] {
  return value.normalize("NFC").match(/[\p{L}\p{N}_]+/gu) ?? [];
}

export function foldFoodSearchWord(value: string): string {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/đ/g, "d");
}

export function exactFoodNameRank(name: string, query: string): number {
  const words = foodSearchWords(name).map((word) => word.toLowerCase());
  const tokens = foodSearchWords(query).slice(0, 8).map((word) => word.toLowerCase());
  const matches = (word: string, token: string) => token === foldFoodSearchWord(token)
    ? foldFoodSearchWord(word).startsWith(token)
    : word.startsWith(token);
  const start = words.findIndex((_word, index) => tokens.every((token, offset) => matches(words[index + offset] ?? "", token)));
  if (start >= 0) return start === 0 ? 0 : 1;
  return tokens.every((token) => words.some((word) => matches(word, token))) ? 2 : 3;
}

export function wholeFoodNameRank(name: string, query: string): number {
  const words = foodSearchWords(name).map(foldFoodSearchWord);
  const tokens = foodSearchWords(query).slice(0, 8).map(foldFoodSearchWord);
  const start = words.findIndex((_word, index) => tokens.every((token, offset) => words[index + offset] === token));
  if (start < 0) return 3;
  if (start !== 0) return 2;
  return words.length === tokens.length ? 0 : 1;
}

/**
 * Builds the FTS5 expressions for one food search. Results are ranked by how
 * closely a display name follows what was typed, so "thit ga" lists foods
 * named "Thịt gà…" before foods that only mention both words somewhere.
 */
export function nutritionPackSearchQueries(query: string): NutritionPackSearchQueries | null {
  const tokens = foodSearchWords(query).slice(0, 8);
  if (!tokens.length) return null;
  const phrases = dStrokeSpellings(tokens).map((spelling) => `${spelling.map((token) => `"${token}"`).join(" + ")} *`);
  return {
    match: tokens.map((token) => {
      const alternate = alternateDStroke(token);
      return alternate ? `("${token}"* OR "${alternate}"*)` : `"${token}"*`;
    }).join(tokens.some(alternateDStroke) ? " AND " : " "),
    // The outer brackets keep the column filter on every spelling, not only the first.
    nameStart: `{name_vi name_en} : (${phrases.map((phrase) => `(^ ${phrase})`).join(" OR ")})`,
    namePhrase: `{name_vi name_en} : (${phrases.map((phrase) => `(${phrase})`).join(" OR ")})`
  };
}

const MAX_D_STROKE_WORDS = 3;

function alternateDStroke(token: string): string | undefined {
  if (/^d/i.test(token)) return `đ${token.slice(1)}`;
  if (/^đ/i.test(token)) return `d${token.slice(1)}`;
}

/**
 * The tokenizer folds Vietnamese tone and vowel marks but not "đ", so a name
 * column never matches "dau" against "đậu". Try both spellings for the name
 * phrase, capping combinations for unusually long queries.
 */
function dStrokeSpellings(tokens: string[]): string[][] {
  const positions = tokens.flatMap((token, index) => (alternateDStroke(token) ? [index] : [])).slice(0, MAX_D_STROKE_WORDS);
  return Array.from({ length: 2 ** positions.length }, (_, mask) =>
    tokens.map((token, index) => {
      const bit = positions.indexOf(index);
      return bit >= 0 && mask & (1 << bit) ? alternateDStroke(token)! : token;
    })
  );
}
