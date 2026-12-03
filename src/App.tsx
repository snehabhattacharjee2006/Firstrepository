import { useRef, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Info,
  Loader2,
  Mic,
  Plus,
  RefreshCw,
  Volume2,
} from "lucide-react";
import {
  createRecognition,
  LANGUAGES,
  speak,
  stopSpeaking,
  type LanguageCode,
  type SpeechRecognitionLike,
} from "./lib/speech";

const EXAMPLE_QUESTIONS = [
  "What is UPI?",
  "What does OTP mean?",
  "What is KYC?",
  "How do I fill an online form?",
  "How do I book a doctor online?",
  "How do I know a call is a scam?",
];

const FONT_STEPS = [22, 24, 27, 30, 34];

function answerToSteps(answer: string): string[] {
  return answer
    .split(/\n+/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

export default function App() {
  const [language, setLanguage] = useState<LanguageCode>("en");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [fontStep, setFontStep] = useState(0);
  const [showAbout, setShowAbout] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const currentLanguage = LANGUAGES.find((l) => l.code === language) ?? LANGUAGES[0];
  const baseFontSize = FONT_STEPS[fontStep];

  const ask = async (rawQuestion: string) => {
    const trimmed = rawQuestion.trim();
    if (trimmed.length === 0 || loading) return;
    stopSpeaking();
    setSpeaking(false);
    setQuestion(trimmed);
    setAnswer(null);
    setError(null);
    setLoading(true);
    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ask-simplelearn`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ question: trimmed, language }),
        },
      );
      const data = await response.json().catch(() => null);
      if (!response.ok || !data || typeof data.answer !== "string") {
        setError(
          data && typeof data.error === "string"
            ? data.error
            : "Sorry, something went wrong. Please try again.",
        );
        return;
      }
      setAnswer(data.answer);
    } catch {
      setError("Sorry, we could not reach the helper. Please check the internet and try again.");
    } finally {
      setLoading(false);
    }
  };

  const startListening = () => {
    if (listening) {
      recognitionRef.current?.stop();
      return;
    }
    stopSpeaking();
    setSpeaking(false);
    setError(null);
    const recognition = createRecognition(currentLanguage.speechCode);
    if (!recognition) {
      setError(
        "Voice input is not available in this browser. Please type your question in the box.",
      );
      return;
    }
    recognitionRef.current = recognition;
    setListening(true);
    recognition.onresult = (event) => {
      let transcript = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      if (transcript.trim().length > 0) {
        setQuestion(transcript.trim());
      }
    };
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);
    recognition.start();
  };

  const handleListen = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    if (answer) {
      setSpeaking(true);
      speak(answer, currentLanguage.speechCode, () => setSpeaking(false));
    }
  };

  const explainAgain = async () => {
    if (question) {
      setAnswer(null);
      await ask(question);
    }
  };

  const askSomethingElse = () => {
    stopSpeaking();
    setSpeaking(false);
    setAnswer(null);
    setError(null);
    setQuestion("");
    recognitionRef.current = null;
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const increaseFont = () => {
    setFontStep((step) => Math.min(step + 1, FONT_STEPS.length - 1));
  };

  return (
    <div
      className="min-h-screen bg-white text-[#12224a]"
      style={{ fontSize: `${baseFontSize}px` }}
    >
      <div className="mx-auto w-full max-w-2xl px-4 pb-16">
        <header className="pt-10 pb-8 text-center">
          <h1
            className="font-bold tracking-tight text-[#12224a]"
            style={{ fontSize: `${baseFontSize * 1.7}px`, lineHeight: 1.2 }}
          >
            SimpleLearn AI
          </h1>
          <p
            className="mt-3 font-medium text-[#b45309]"
            style={{ fontSize: `${baseFontSize * 1.1}px` }}
          >
            Ask. Understand. Listen.
          </p>
        </header>

        <section aria-label="Choose your language" className="mb-8">
          <h2 className="font-semibold mb-4" style={{ fontSize: `${baseFontSize}px` }}>
            Choose your language
          </h2>
          <div className="flex flex-col gap-4">
            {LANGUAGES.map((lang) => {
              const selected = lang.code === language;
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => setLanguage(lang.code)}
                  aria-pressed={selected}
                  className={`min-h-[64px] w-full rounded-2xl border-4 font-semibold transition-colors ${
                    selected
                      ? "bg-[#12224a] text-white border-[#12224a]"
                      : "bg-white text-[#12224a] border-[#12224a] hover:bg-amber-50"
                  }`}
                  style={{ fontSize: `${baseFontSize}px` }}
                >
                  {lang.label}
                </button>
              );
            })}
          </div>
        </section>

        {!answer && !loading && (
          <section aria-label="Ask a question" className="mb-8">
            <label htmlFor="question" className="block font-semibold mb-3" style={{ fontSize: `${baseFontSize}px` }}>
              What would you like to know?
            </label>
            <textarea
              id="question"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="What would you like to know?"
              rows={4}
              className="w-full rounded-2xl border-4 border-[#12224a] bg-white px-5 py-4 text-[#12224a] placeholder:text-[#6b779c] focus:outline-none focus:ring-4 focus:ring-amber-400"
              style={{ fontSize: `${baseFontSize}px` }}
            />
            <button
              type="button"
              onClick={startListening}
              className={`mt-4 flex min-h-[72px] w-full items-center justify-center gap-3 rounded-2xl bg-[#f59e0b] px-6 font-bold text-[#12224a] transition-colors hover:bg-amber-400 focus:outline-none focus:ring-4 focus:ring-amber-300 ${
                listening ? "ring-4 ring-amber-500" : ""
              }`}
              style={{ fontSize: `${baseFontSize}px` }}
            >
              <Mic className="h-7 w-7 shrink-0" aria-hidden="true" />
              {listening ? "Listening... tap to stop" : "Tap and speak"}
            </button>
            <button
              type="button"
              onClick={() => ask(question)}
              disabled={question.trim().length === 0}
              className="mt-4 min-h-[72px] w-full rounded-2xl bg-[#12224a] px-6 font-bold text-white transition-colors hover:bg-[#1c3368] disabled:opacity-40"
              style={{ fontSize: `${baseFontSize}px` }}
            >
              Ask my question
            </button>

            <div className="mt-8">
              <h3 className="font-semibold mb-4" style={{ fontSize: `${baseFontSize * 0.9}px` }}>
                Try one of these questions
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {EXAMPLE_QUESTIONS.map((example) => (
                  <button
                    key={example}
                    type="button"
                    onClick={() => ask(example)}
                    className="min-h-[60px] rounded-xl border-4 border-[#12224a] bg-amber-50 px-4 py-2 font-semibold text-[#12224a] transition-colors hover:bg-amber-100"
                    style={{ fontSize: `${baseFontSize * 0.85}px` }}
                  >
                    {example}
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {loading && (
          <section
            aria-live="polite"
            className="rounded-2xl border-4 border-[#12224a] bg-amber-50 p-6 flex items-center justify-center gap-3 font-semibold"
            style={{ fontSize: `${baseFontSize}px` }}
          >
            <Loader2 className="h-8 w-8 shrink-0 animate-spin" aria-hidden="true" />
            Thinking of a simple answer for you...
          </section>
        )}

        {error && !loading && (
          <section
            aria-live="assertive"
            className="rounded-2xl border-4 border-red-700 bg-red-50 p-6 text-red-900"
            style={{ fontSize: `${baseFontSize * 0.9}px` }}
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-1 h-7 w-7 shrink-0" aria-hidden="true" />
              <p className="font-semibold">{error}</p>
            </div>
          </section>
        )}

        {answer && !loading && (
          <section aria-live="polite" className="mb-8">
            <p className="font-semibold text-[#6b779c] mb-2" style={{ fontSize: `${baseFontSize * 0.8}px` }}>
              You asked: {question}
            </p>
            <div className="rounded-2xl border-4 border-[#12224a] bg-white p-6 shadow-[0_4px_0_0_#12224a]">
              <div className="flex flex-col gap-4">
                {answerToSteps(answer).map((step, index) => (
                  <p
                    key={index}
                    className="leading-relaxed text-[#12224a]"
                    style={{ fontSize: `${baseFontSize * 1.05}px`, lineHeight: 1.7 }}
                  >
                    {step}
                  </p>
                ))}
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-4">
              <button
                type="button"
                onClick={handleListen}
                className={`flex min-h-[72px] w-full items-center justify-center gap-3 rounded-2xl bg-[#f59e0b] px-6 font-bold text-[#12224a] transition-colors hover:bg-amber-400 ${
                  speaking ? "ring-4 ring-amber-500" : ""
                }`}
                style={{ fontSize: `${baseFontSize}px` }}
              >
                <Volume2 className="h-7 w-7 shrink-0" aria-hidden="true" />
                {speaking ? "Stop reading" : "Listen"}
              </button>
              <button
                type="button"
                onClick={explainAgain}
                className="flex min-h-[72px] w-full items-center justify-center gap-3 rounded-2xl border-4 border-[#12224a] bg-white px-6 font-bold text-[#12224a] transition-colors hover:bg-amber-50"
                style={{ fontSize: `${baseFontSize}px` }}
              >
                <RefreshCw className="h-7 w-7 shrink-0" aria-hidden="true" />
                Explain again simply
              </button>
              <button
                type="button"
                onClick={askSomethingElse}
                className="min-h-[72px] w-full rounded-2xl bg-[#12224a] px-6 font-bold text-white transition-colors hover:bg-[#1c3368]"
                style={{ fontSize: `${baseFontSize}px` }}
              >
                Ask something else
              </button>
            </div>
          </section>
        )}

        <div className="mt-10 flex justify-center">
          <button
            type="button"
            onClick={increaseFont}
            className="flex min-h-[64px] items-center gap-2 rounded-2xl border-4 border-[#12224a] bg-white px-8 font-bold text-[#12224a] shadow-[0_3px_0_0_#12224a] transition-colors hover:bg-amber-50"
            style={{ fontSize: `${baseFontSize * 0.9}px` }}
          >
            <Plus className="h-6 w-6" aria-hidden="true" />
            A+ Make text bigger
          </button>
        </div>

        <section className="mt-10 rounded-2xl bg-[#12224a] p-6 text-white">
          <button
            type="button"
            onClick={() => setShowAbout((v) => !v)}
            aria-expanded={showAbout}
            className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-xl bg-white/10 font-semibold transition-colors hover:bg-white/20"
            style={{ fontSize: `${baseFontSize * 0.85}px` }}
          >
            <Info className="h-6 w-6" aria-hidden="true" />
            {showAbout ? "Hide about" : "About SimpleLearn AI"}
          </button>
          {showAbout && (
            <div
              className="mt-5 flex flex-col gap-3 leading-relaxed"
              style={{ fontSize: `${baseFontSize * 0.8}px` }}
            >
              <p>
                SimpleLearn AI is a free helper made for senior citizens in India. Many
                important things — banking, health, government services — now happen on a
                phone or a computer, and the words used there can feel confusing.
              </p>
              <p>
                This tool lets you ask a question in your own language and hear a simple
                answer with short sentences and everyday comparisons. You can also listen to
                the answer instead of reading it.
              </p>
              <p>
                Nothing you type or ask is stored. When a question involves money, health or
                personal information, the helper always adds a safety tip.
              </p>
            </div>
          )}
        </section>

        <footer className="mt-10 border-t-4 border-amber-400 pt-6 text-center text-[#12224a]">
          <p
            className="mx-auto flex max-w-xl items-start justify-center gap-2 font-semibold leading-relaxed"
            style={{ fontSize: `${baseFontSize * 0.75}px` }}
          >
            <BookOpen className="mt-1 h-5 w-5 shrink-0" aria-hidden="true" />
            <span>
              This tool explains concepts only. Never share your OTP, PIN or password.
              Confirm important decisions with your bank or doctor.
            </span>
          </p>
        </footer>
      </div>
    </div>
  );
}
