import { useEffect, useRef, useState } from "react";

// The parts of the Web Speech API used here; TypeScript's DOM types leave the
// recognizer out because browsers still differ in their support for it.
interface Recognizer {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { resultIndex: number; results: SpeechRecognitionResultList }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type RecognizerWindow = Window & {
  SpeechRecognition?: new () => Recognizer;
  webkitSpeechRecognition?: new () => Recognizer;
};

const ERRORS: Record<string, string> = {
  "not-allowed": "Microphone access is blocked. Allow it in your browser's site settings.",
  "service-not-allowed": "Speech recognition is turned off in this browser.",
  "audio-capture": "No microphone was found.",
  "no-speech": "No speech was heard. Try again.",
  "language-not-supported": "This browser cannot recognize speech in your language.",
  network: "This browser could not reach its speech service.",
};

// Browsers run one recognizer at a time, so starting one field stops the other.
let active: Recognizer | null = null;

/**
 * Speech to text by the browser, in the browser's language. `onText` gets each
 * finished phrase; `interim` is the phrase still being recognized.
 */
export function useDictation(onText: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);
  const recognizer = useRef<Recognizer | null>(null);
  const deliver = useRef(onText);
  useEffect(() => {
    deliver.current = onText;
  });

  const { SpeechRecognition, webkitSpeechRecognition } = window as RecognizerWindow;
  const Recognition = SpeechRecognition ?? webkitSpeechRecognition;

  const start = () => {
    if (!Recognition || recognizer.current) return;
    active?.stop();
    const current = new Recognition();
    let pending = "";
    current.lang = navigator.language;
    // Chrome on Android repeats earlier phrases in continuous mode.
    current.continuous = !/Android/i.test(navigator.userAgent);
    current.interimResults = true;
    current.onresult = ({ resultIndex, results }) => {
      pending = "";
      for (let i = resultIndex; i < results.length; i++) {
        const text = results[i][0].transcript;
        if (results[i].isFinal) deliver.current(text);
        else pending += text;
      }
      setInterim(pending);
    };
    current.onerror = ({ error }) => {
      if (error !== "aborted")
        setError(ERRORS[error] ?? "Speech recognition stopped. Try again.");
    };
    current.onend = () => {
      // Keep words the browser heard but never marked as final.
      if (pending) deliver.current(pending);
      if (active === current) active = null;
      recognizer.current = null;
      setInterim("");
      setListening(false);
    };
    setError(null);
    try {
      current.start();
    } catch {
      setError("Speech recognition could not start. Try again.");
      return;
    }
    active = recognizer.current = current;
    setListening(true);
  };
  const stop = () => recognizer.current?.stop();

  useEffect(
    () => () => {
      const current = recognizer.current;
      if (!current) return;
      current.onresult = current.onerror = current.onend = null;
      current.abort();
      if (active === current) active = null;
      recognizer.current = null;
    },
    [],
  );

  return { supported: Boolean(Recognition), listening, interim, error, start, stop };
}
