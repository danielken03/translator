// On/off switches for the whole app (used by the phone pages and the server).
// Right now the app is live rooms only, with no passcode.
// To bring something back, change false to true and push.
export const FEATURES = {
  // Ask for APP_PASSCODE before anyone can speak.
  passcode: false,
  // "One phone" mode: translate a whole preshift and play it from one phone.
  onePhone: false,
  // Live rooms: also play the translation out loud on each person's phone.
  // false = subtitles only (faster, and no ElevenLabs credits).
  roomVoice: false,
  // Live rooms: send phrases while you're still talking.
  // false = wait for each pause (slower, but translates whole sentences).
  sendWhileTalking: true,
};
