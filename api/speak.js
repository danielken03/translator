import { getConfig, checkPasscode, readJson, sendJson } from "../lib/config.js";
import { synthesize } from "../lib/tts.js";
import { LANGUAGES } from "../public/languages.js";
import { FEATURES } from "../public/features.js";

// Turns ONE paragraph into audio in your cloned voice.
// The app sends paragraphs one at a time so playback can start sooner
// and each response stays well under Vercel's size limit.

const MAX_CHUNK_CHARS = 3000;

export default async function handler(req, res) {
  if (req.method !== "POST") return sendJson(res, 405, { error: "Use POST." });

  if (!FEATURES.onePhone && !FEATURES.roomVoice) return sendJson(res, 403, { error: "Voice is turned off right now." });

  const config = getConfig(req);
  if (!checkPasscode(req, config)) return sendJson(res, 401, { error: "Wrong passcode." });
  if (!config.elevenKey) return sendJson(res, 500, { error: "Add your ElevenLabs API key in Settings (⚙)." });
  if (!config.elevenVoiceId) return sendJson(res, 500, { error: "Add your ElevenLabs Voice ID in Settings (⚙)." });

  let body;
  try {
    body = await readJson(req);
  } catch {
    return sendJson(res, 400, { error: "Bad request." });
  }

  const text = String(body.text || "").trim();
  if (!text) return sendJson(res, 400, { error: "No text to speak." });
  // With One phone mode off, this only makes the short "Test my voice" clips.
  if (!FEATURES.onePhone && !Object.values(LANGUAGES).some((l) => l.test === text)) {
    return sendJson(res, 403, { error: "One phone mode is turned off right now." });
  }
  if (text.length > MAX_CHUNK_CHARS) return sendJson(res, 400, { error: "Paragraph too long to speak at once." });

  try {
    const audio = await synthesize({
      text,
      apiKey: config.elevenKey,
      voiceId: config.elevenVoiceId,
      model: config.elevenModel,
      speed: body.speed,
      previousText: FEATURES.onePhone ? body.previous_text : "",
      nextText: FEATURES.onePhone ? body.next_text : "",
    });
    res.statusCode = 200;
    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Length", audio.length);
    res.end(audio);
  } catch (err) {
    return sendJson(res, 502, { error: err.message || "Voice generation failed." });
  }
}
