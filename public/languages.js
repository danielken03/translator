// Languages people can listen in.
// Used by both the phone app and the server, so this is the one list to edit.
//
// To add a language: copy an entry, change the fields, and redeploy.
//   name      – English name shown in menus
//   native    – the language's own name
//   speechTag – language tag for the phone's built-in voice (fallback voice)
//   dir       – "rtl" for right-to-left scripts (Arabic), otherwise "ltr"
//   guidance  – extra instructions for the translator for this language
//   test      – short sentence for "Test my voice"
//   ui        – words on the Listen screen, in that language
//
// Every language here is supported by ElevenLabs' multilingual voice model,
// so your cloned voice can speak it.

export const LANGUAGES = {
  es: {
    name: "Spanish",
    native: "Español",
    speechTag: "es-US",
    dir: "ltr",
    guidance:
      'Use neutral Latin American Spanish that works for people from Mexico, Colombia, Venezuela, Central America and elsewhere. Address the group as "ustedes" (never "vosotros"). Avoid slang or words specific to one country.',
    test: "Hola equipo. Esta es una prueba de mi voz.",
    ui: { start: "Empezar a escuchar", listening: "Escuchando…", waiting: "Esperando a que empiece la reunión…", ended: "La reunión terminó.", keepOpen: "Mantenga esta pantalla abierta.", tapSound: "Toque aquí para activar el sonido otra vez.", leave: "Salir", notFound: "No encontramos esa sala. Revise el código." },
  },
  ar: {
    name: "Arabic (Egyptian)",
    native: "عربي مصري",
    speechTag: "ar-EG",
    dir: "rtl",
    guidance: [
      "Write in everyday Egyptian Arabic (العامية المصرية), the way an Egyptian supervisor in Cairo talks to their team. Do NOT use Modern Standard Arabic (فصحى); it sounds stiff and formal to Egyptians.",
      "Use Egyptian words and grammar: ده/دي/دول (not هذا/هذه), اللي (not الذي), مش (not ليس/لا), عايز/عايزين, دلوقتي, النهارده, بكرة, كده, فين, إزاي, ليه, لازم (not يجب), عندنا (not لدينا), بـ for now (بنعمل) and هـ for future (هنبدأ, not سوف).",
      "Use common Egyptian expressions where natural: يا جماعة, يا شباب, خلّوا بالكم, من فضلكم, شوية, كويس, تمام, ربنا معاكم.",
      "Say أوضة/أوض for hotel rooms (not غرفة). Egyptian hotel staff use many English hotel words; keep them as they say them in Arabic letters (تشيك أوت, ستاي أوفر, VIP, سوبرفايزر, هاوس كيبينج).",
      "Write numbers, times and room numbers as Western digits (0-9).",
    ].join(" "),
    test: "أهلاً يا جماعة. ده اختبار لصوتي.",
    ui: { start: "ابدأ تسمع", listening: "بتسمع دلوقتي…", waiting: "مستنيين الاجتماع يبدأ…", ended: "الاجتماع خلص.", keepOpen: "سيب الشاشة دي مفتوحة.", tapSound: "دوس هنا عشان الصوت يرجع.", leave: "خروج", notFound: "مش لاقيين الكود ده. اتأكد منه تاني." },
  },
  en: {
    name: "English",
    native: "English",
    speechTag: "en-US",
    dir: "ltr",
    sameAsSpoken: true, // no translation: live rooms pass the speaker's words straight through
    guidance: "",
    test: "Hello team. This is a test of my voice.",
    ui: { start: "Start listening", listening: "Listening…", waiting: "Waiting for the meeting to start…", ended: "The meeting has ended.", keepOpen: "Keep this screen open.", tapSound: "Tap here to turn the sound back on.", leave: "Leave", notFound: "We can't find that room. Check the code." },
  },
};

export const DEFAULT_LANGUAGE = "es";

export function getLanguage(code) {
  return LANGUAGES[code] ? { code, ...LANGUAGES[code] } : { code: DEFAULT_LANGUAGE, ...LANGUAGES[DEFAULT_LANGUAGE] };
}
