import { test } from "node:test";
import assert from "node:assert/strict";
import { createChunker, align } from "../public/chunker.js";

// Feed a speech one word at a time, like a phone does with no pauses.
function talk(text, c = createChunker()) {
  const words = text.split(" "), sent = [];
  for (let i = 1; i <= words.length; i++) {
    const { send } = c.update([{ text: words.slice(0, i).join(" "), isFinal: false }]);
    if (send) sent.push({ at: i, send });
  }
  const live = sent.length;
  const { send } = c.update([{ text, isFinal: true }]);
  if (send) sent.push({ at: words.length, send });
  return { sent, live, all: sent.map((s) => s.send).join(" ") };
}
const SPEECH = "good morning everybody thank you for being here today we have a very busy day with ninety two checkouts and forty stayovers so please start with the checkouts on the ninth floor because we have a big group arriving at three o'clock rooms 912 and 915 are VIP so make sure the amenities are inside before two";

test("sends while talking, with every word exactly once", () => {
  const { sent, live, all } = talk(SPEECH);
  assert.equal(all, SPEECH);
  assert.ok(live >= 5, `only ${live} pieces before the pause`);
  let prev = 0;
  for (const s of sent) { assert.ok(s.at - prev <= 23); prev = s.at; }
  if (process.env.SHOW) console.log(sent);
});

test("does not split room lists or numbers", () => {
  const { sent } = talk(SPEECH);
  assert.ok(sent.some((s) => /912 and 915/.test(s.send)));
  assert.ok(sent.some((s) => /ninety two checkouts/.test(s.send)));
});

test("a rewrite of already-sent words doesn't skip or replay the speech", () => {
  assert.equal(align("please check rooms nine twelve".split(" "), "please check rooms 912 and call me".split(" ")), 3); // says "912" again rather than losing it
  const c = createChunker();
  const first = "we have to finish the ninth floor before lunch and then";
  c.update([{ text: first, isFinal: false }]);
  assert.ok(c.update([{ text: first + " we", isFinal: false }]).send);
  const { send } = c.update([{ text: "We have to finish the 9th floor before lunch and then we help Maria.", isFinal: true }]);
  assert.match(send, /^and then we help Maria\.$/);
});

test("words that briefly disappear are not sent twice", () => {
  const c = createChunker();
  const t = "we have to finish the ninth floor before lunch and then";
  c.update([{ text: t, isFinal: false }]);
  const { send } = c.update([{ text: t + " we", isFinal: false }]);
  assert.equal(c.update([{ text: "we have to", isFinal: false }]).send, "");
  assert.equal(c.update([{ text: t + " we go", isFinal: true }]).send, (t + " we go").slice(send.length + 1));
});

test("Android phones that repeat earlier words in each result", () => {
  const c = createChunker(), out = [];
  const r = [];
  for (const text of ["good morning", "good morning team", "good morning team let's begin"]) {
    r.push({ text, isFinal: true });
    out.push(c.update(r).send);
  }
  assert.deepEqual(out, ["good morning", "team", "let's begin"]);
});

test("several separate results, and leftovers at the end", () => {
  const c = createChunker();
  assert.equal(c.update([{ text: "Hello team.", isFinal: true }]).send, "Hello team.");
  assert.equal(c.update([{ text: "Hello team.", isFinal: true }, { text: " thank you", isFinal: false }]).send, "");
  assert.equal(c.flush(), "thank you");
  assert.equal(c.flush(), "");
});

test("pause-only mode waits for the final result", () => {
  assert.equal(talk(SPEECH, createChunker({ whileTalking: false })).live, 0);
});
