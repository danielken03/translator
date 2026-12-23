// Decides when to send your words to the room while you're still talking.
//
// The phone's speech recognizer keeps revising its newest words. We wait until
// words settle, then cut at a natural spot (punctuation, or before words like
// "and" / "because"), so listeners stay a few seconds behind instead of
// waiting for a pause. If the recognizer later rewrites words that were already
// sent, align() finds our place again so nothing is skipped.

const MIN_WORDS = 6;   // don't send tiny scraps while talking
const MAX_WORDS = 12;  // this many settled words without a good spot: cut anyway
const FORCE_WORDS = 20;
const HOLD_WORDS = 2;  // the newest words are the most likely to change
const TAIL = 30;

const CONNECTORS = new Set("and but so because then also if when while after before unless until please remember next first second finally however which where who".split(" "));
const WEAK_END = new Set("a an the to of in on at for with from by as is are was were be been am will would can could should must may might do does did don't not no your our my his her their its this that these those and or but so because if when while i you we they he she it i'm we're you're they're i'll we'll need needs have has had going gonna want make very really room rooms floor floors number about than into first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth".split(" "));
const NUMBER = /^(\d.*|zero|oh|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\w+teen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred)$/;

const norm = (w) => w.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
const split = (s) => s.trim().split(/\s+/).filter(Boolean);
const endsSentence = (w) => /[.!?;,]$/.test(w);

// All words in this session, and how many of them are final.
export function flatten(results) {
  let words = [], finalCount = 0, lastStart = 0, last = [];
  for (const r of results) {
    const seg = split(r.text);
    if (!seg.length) continue;
    // Some Android phones repeat earlier words at the start of each new result.
    const repeats = last.length > 0 && last.length <= seg.length && last.every((w, i) => norm(w) === norm(seg[i]));
    const start = repeats ? lastStart : words.length;
    words = words.slice(0, start).concat(seg);
    if (r.isFinal) finalCount = words.length;
    lastStart = start;
    last = seg;
  }
  return { words, finalCount };
}

// Where does the already-sent text end inside the newest version of the words?
// (Smallest-edit match. On a tie, repeat a word rather than lose one.)
export function align(sent, words) {
  if (!sent.length) return 0;
  const same = sent.length <= words.length && sent.every((w, i) => norm(w) === norm(words[i]));
  if (same) return sent.length;
  const tail = sent.slice(-TAIL).map(norm);
  const from = Math.max(0, sent.length - TAIL - 15);
  const win = words.slice(from, sent.length + 10).map(norm);
  const anchored = sent.length <= TAIL;
  let row = [0, ...win.map((_, j) => (anchored ? j + 1 : 0))];
  tail.forEach((w, i) => {
    const next = [i + 1];
    for (let j = 1; j <= win.length; j++) {
      next[j] = Math.min(row[j - 1] + (w === win[j - 1] ? 0 : 1), row[j] + 1, next[j - 1] + 1);
    }
    row = next;
  });
  let best = 0;
  for (let j = 1; j < row.length; j++) if (row[j] < row[best]) best = j;
  return from + best;
}

function findCut(words, start, end) {
  // words[start..end) are settled. Returns where to cut, or 0 for "not yet".
  for (let c = end; c >= start + MIN_WORDS; c--) if (endsSentence(words[c - 1])) return c;
  for (let c = end; c >= start + MIN_WORDS; c--) {
    const prev = norm(words[c - 1]);
    if (c < words.length && CONNECTORS.has(norm(words[c])) && !WEAK_END.has(prev)
      && !(NUMBER.test(prev) && c + 1 < words.length && NUMBER.test(norm(words[c + 1])))) return c; // keep "912 and 915" together
  }
  if (end - start < MAX_WORDS) return 0;
  for (let c = end; c >= start + MIN_WORDS; c--) {
    const prev = norm(words[c - 1]), next = norm(words[c] || "");
    if (!WEAK_END.has(prev) && !NUMBER.test(prev) && !NUMBER.test(next)) return c;
  }
  return end - start >= FORCE_WORDS ? end : 0;
}

// One per recognition session.
export function createChunker({ whileTalking = true } = {}) {
  let sent = [], before = [], latest = [];

  function take(words, start, cut) {
    sent = words.slice(0, cut);
    return words.slice(start, cut).join(" ");
  }

  return {
    // results: [{ text, isFinal }] for the whole session so far.
    // Returns the piece to send now ("" if none) and the words still waiting.
    update(results) {
      const { words, finalCount } = flatten(results);
      latest = words;
      const start = align(sent, words);
      let cut = finalCount > start ? finalCount : 0;
      if (!cut && whileTalking) {
        let settled = start;
        while (settled < words.length && settled < before.length && norm(words[settled]) === norm(before[settled])) settled++;
        settled = Math.min(settled, words.length - HOLD_WORDS);
        if (settled > start) cut = findCut(words, start, settled);
      }
      before = words;
      const send = cut > start ? take(words, start, cut) : "";
      return { send, waiting: words.slice(Math.max(start, cut)).join(" ") };
    },
    // The session ended: send whatever is left.
    flush() {
      const start = align(sent, latest);
      return start < latest.length ? take(latest, start, latest.length) : "";
    },
  };
}
