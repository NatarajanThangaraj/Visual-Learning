"use client";

/** Browser speech: the Web Speech API for listening, speechSynthesis for Meena's voice. */

// The Web Speech API isn't in every TypeScript DOM lib yet; this is the part we use.
export interface Recognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}
type RecognitionCtor = new () => Recognition;

export function getRecognition(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export const SPEECH_ERRORS: Record<string, string> = {
  "not-allowed": "Microphone access is blocked. Allow it in the browser's address bar, then try again.",
  "service-not-allowed": "Microphone access is blocked. Allow it in the browser's address bar, then try again.",
  "no-speech": "I didn't hear anything. Tap the mic and say the medicine name.",
  "audio-capture": "No microphone found.",
  network: "The browser's speech service couldn't be reached. Check your connection or type the name instead.",
};

/**
 * Listens once and reports what was heard. `onText` gets the running transcript while the
 * person speaks; `onDone` gets the final text (empty if nothing was heard).
 */
export function listenOnce(
  lang: string,
  handlers: { onText: (text: string) => void; onDone: (text: string) => void; onError: (message: string) => void },
): (() => void) | null {
  const Ctor = getRecognition();
  if (!Ctor) return null;
  const r = new Ctor();
  r.lang = lang;
  r.interimResults = true;
  r.continuous = false;
  r.maxAlternatives = 1;
  let finalText = "";
  let failed = false;
  r.onresult = (e) => {
    let interim = "";
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const res = e.results[i];
      if (res.isFinal) finalText += res[0].transcript;
      else interim += res[0].transcript;
    }
    handlers.onText((finalText + interim).trim());
  };
  r.onerror = (e) => {
    if (e.error === "aborted") return;
    failed = true;
    handlers.onError(SPEECH_ERRORS[e.error] ?? "Something went wrong with voice input. Try again or type instead.");
  };
  r.onend = () => {
    if (!failed) handlers.onDone(finalText.trim());
  };
  r.start();
  return () => r.abort();
}

// ── Speaking ─────────────────────────────────────────────────────────────────

function voicesReady(): Promise<SpeechSynthesisVoice[]> {
  const synth = window.speechSynthesis;
  const now = synth.getVoices();
  if (now.length) return Promise.resolve(now);
  return new Promise((resolve) => {
    const done = () => resolve(synth.getVoices());
    synth.addEventListener("voiceschanged", done, { once: true });
    setTimeout(done, 700);
  });
}

// Meena is a woman, so she only ever speaks with a female voice. Browsers don't say which
// voices are female, so we go by name: known female voices in order of preference (Indian
// English first), and a list of known male / novelty voices that are never used.
const FEMALE_EN = [
  // Indian English: Apple, Microsoft (Edge / Windows), Google (Android)
  "veena", "isha", "neerja", "heera", "kalpana", "aashi", "ananya", "swara",
  // Other English, roughly by quality
  "google uk english female", "google us english", "samantha", "ava", "allison", "susan",
  "zoe", "serena", "kate", "stephanie", "karen", "moira", "tessa", "fiona", "victoria",
  "kathy", "aria", "jenny", "sonia", "libby", "natasha", "clara", "emma", "michelle",
  "zira", "hazel", "catherine", "linda", "female", "woman",
];
const FEMALE_TA = ["vani", "pallavi", "google தமிழ்", "female"];
const NOT_MEENA = [
  "male", "rishi", "ravi", "prabhat", "aarav", "kunal", "valluvar", "daniel", "alex", "fred",
  "albert", "ralph", "junior", "aaron", "arthur", "oliver", "gordon", "lee", "tom", "david",
  "mark", "guy", "george", "ryan", "thomas", "william", "christopher", "eric", "roger", "brian",
  // macOS novelty / character voices
  "eddy", "reed", "rocko", "grandpa", "grandma", "flo", "sandy", "shelley", "bad news", "good news",
  "bahh", "bells", "boing", "bubbles", "cellos", "jester", "organ", "superstar", "trinoids",
  "whisper", "wobble", "zarvox",
];

const named = (v: SpeechSynthesisVoice, n: string) => new RegExp(`(^|[^a-z])${n}([^a-z]|$)`, "i").test(v.name);
const isMale = (v: SpeechSynthesisVoice) => NOT_MEENA.some((n) => named(v, n));

/** The voice Meena speaks with, and whether it is a known female voice. */
function pickVoice(voices: SpeechSynthesisVoice[], lang: "en" | "ta"): { voice: SpeechSynthesisVoice; female: boolean } | null {
  const code = (v: SpeechSynthesisVoice) => v.lang.toLowerCase().replace("_", "-");
  const pool = voices.filter((v) => code(v).startsWith(lang) && !isMale(v));
  if (!pool.length) return null;
  const names = lang === "ta" ? FEMALE_TA : FEMALE_EN;
  // Indian English first, then any English, each in the order of the list above.
  const tiers = lang === "en" ? [pool.filter((v) => code(v) === "en-in"), pool] : [pool];
  for (const tier of tiers) {
    for (const n of names) {
      const v = tier.find((x) => named(x, n));
      if (v) return { voice: v, female: true };
    }
  }
  // An unknown voice that isn't on the male list: use it, pitched up a little.
  return { voice: pool.find((v) => code(v) === "en-in") ?? pool[0], female: false };
}

export function hasTamilVoice() {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  return window.speechSynthesis.getVoices().some((v) => v.lang.toLowerCase().startsWith("ta"));
}

/**
 * Says `text` aloud. When the browser has no voice for the language (or `silent` is set),
 * nothing is heard but `onStart`/`onEnd` still fire over a reading-length pause, so the
 * character's mouth moves with the words on screen. Returns a function that stops it.
 */
export function speak(
  text: string,
  lang: "en" | "ta",
  opts: { silent?: boolean; onStart?: () => void; onEnd?: () => void },
): () => void {
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const fake = () => {
    opts.onStart?.();
    timer = setTimeout(() => !stopped && opts.onEnd?.(), Math.min(9000, 900 + text.length * 55));
  };
  const synth = typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null;
  if (!synth || opts.silent) {
    fake();
    return () => {
      stopped = true;
      clearTimeout(timer);
      opts.onEnd?.();
    };
  }
  synth.cancel();
  voicesReady().then((voices) => {
    if (stopped) return;
    const pick = pickVoice(voices, lang);
    if (!pick) return fake();
    const { voice, female } = pick;
    const u = new SpeechSynthesisUtterance(text.replace(/₹\s?(\d+)/g, lang === "ta" ? "$1 ரூபாய்" : "$1 rupees"));
    u.voice = voice;
    u.lang = voice.lang;
    u.rate = lang === "ta" ? 0.95 : 1;
    u.pitch = female ? 1.08 : 1.25;
    u.onstart = () => opts.onStart?.();
    u.onend = () => !stopped && opts.onEnd?.();
    u.onerror = () => !stopped && opts.onEnd?.();
    synth.speak(u);
    // Some browsers never fire onstart for queued speech; start the mouth anyway.
    timer = setTimeout(() => !stopped && opts.onStart?.(), 400);
  });
  return () => {
    stopped = true;
    clearTimeout(timer);
    synth.cancel();
    opts.onEnd?.();
  };
}
