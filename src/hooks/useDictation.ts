import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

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

// The translation key of the message for each recognizer error.
const ERRORS: Record<string, string> = {
  "not-allowed": "studio.dictation.errors.notAllowed",
  "service-not-allowed": "studio.dictation.errors.serviceNotAllowed",
  "audio-capture": "studio.dictation.errors.audioCapture",
  "no-speech": "studio.dictation.errors.noSpeech",
  "language-not-supported": "studio.dictation.errors.languageNotSupported",
  network: "studio.dictation.errors.network",
};

// Browsers run one recognizer at a time, so starting one field stops the other.
let active: Recognizer | null = null;

/**
 * Speech to text by the browser, in the browser's language. `onText` gets each
 * finished phrase; `interim` is the phrase still being recognized.
 */
export function useDictation(onText: (text: string) => void) {
  const { t } = useTranslation();
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  // A translation key, so the message follows a change of UI language.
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
        setError(ERRORS[error] ?? "studio.dictation.errors.stopped");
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
      setError("studio.dictation.errors.couldNotStart");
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

  return { supported: Boolean(Recognition), listening, interim, error: error && t(error), start, stop };
}
