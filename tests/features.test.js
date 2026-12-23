import { test } from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { FEATURES } from "../public/features.js";
import { LANGUAGES } from "../public/languages.js";
import { _setRedisExecutor } from "../lib/redis.js";
import { createMemoryRedis } from "../lib/memredis.js";

// Live rooms only, no passcode, even if APP_PASSCODE is still set in Vercel.
Object.assign(FEATURES, { passcode: false, onePhone: false, roomVoice: false });
_setRedisExecutor(createMemoryRedis());
Object.assign(process.env, {
  APP_PASSCODE: "secret", ANTHROPIC_API_KEY: "a", ELEVENLABS_API_KEY: "e", ELEVENLABS_VOICE_ID: "VoiceAbc12345",
});
globalThis.fetch = async () => new Response(Buffer.from("MP3"), { status: 200 });

async function run(file, { url = "/", body } = {}) {
  const { default: handler } = await import(file);
  const req = Readable.from(body ? [Buffer.from(JSON.stringify(body))] : []);
  Object.assign(req, { method: "POST", headers: {}, url });
  const res = { statusCode: 200, setHeader() {}, end(b) { this.body = b; } };
  await handler(req, res);
  return res;
}

test("a room can be started without a passcode", async () => {
  const res = await run("../api/room.js", { url: "/api/room?action=create" });
  assert.equal(res.statusCode, 200);
  assert.match(JSON.parse(res.body).code, /^[A-Z0-9]{4}$/);
});

test("one-phone translation is off", async () => {
  assert.equal((await run("../api/translate.js", { body: { english: "hi" } })).statusCode, 403);
});

test("speak is off, or only makes the voice test clip when rooms have voice", async () => {
  assert.equal((await run("../api/speak.js", { body: { text: LANGUAGES.es.test } })).statusCode, 403);
  FEATURES.roomVoice = true;
  assert.equal((await run("../api/speak.js", { body: { text: "anything else" } })).statusCode, 403);
  assert.equal((await run("../api/speak.js", { body: { text: LANGUAGES.es.test } })).statusCode, 200);
});
