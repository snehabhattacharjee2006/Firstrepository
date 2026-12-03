# Project memory

## Product intent & audience

- **SimpleLearn AI**: single-page, no-login web app that answers senior citizens' questions in India, in plain everyday language.
- Core flow: pick one of five languages (English, Hindi, Bengali, Tamil, Kannada) → type or speak a question ("Tap and speak" via browser speech recognition) → AI answer card → Listen (browser TTS in chosen language), "Explain again simply", "Ask something else".
- Six example question buttons seeded on screen: UPI, OTP, KYC, filling an online form, booking a doctor online, spotting scam calls.
- Collapsible "About" section explains the project and the problem it solves.
- Strict AI persona embedded in every request: very short sentences, no jargon, one everyday comparison, max four steps, safety tip for money/health/personal info, never ask for personal details, admit uncertainty and point to bank/doctor/trusted family member.

## Brand personality & voice

- Patient, warm, reassuring helper — never condescending.
- UI copy is simple, large, and instructional ("Tap and speak", "Listen").
- Safety-first tone; trust is a core brand value.

## Visual design & UX direction

- Accessibility-driven: base font ≥ 22px; "A+" button cycles through five size steps app-wide.
- High contrast palette: navy + white, amber accent.
- Big rounded buttons, generous spacing, "one idea per screen" layout.
- Answers rendered in a larger, slower-to-read style with extra line spacing between steps.
- Mobile-first; all tap targets sized ≥ 64px tall.
- Footer disclaimer always visible: explains concepts only; never share OTP/PIN/password; confirm decisions with bank or doctor.

## Decisions, constraints & rationale

- Vite + React, JSX, Tailwind, lucide-react icons, `@/` path alias (per `.bolt/prompt`).
- AI request routed through a server-side function so the API key stays hidden; no user data stored anywhere.
- Browser-native APIs (SpeechRecognition, speechSynthesis) used for voice in/out — no extra packages.
- Friendly "not set up yet" fallback message if the AI secret (`OPENAI_API_KEY`) is missing; key is added via Secrets settings, no restart needed.

## Open questions & assumptions

- Speech recognition/TTS availability and quality varies by browser/language (especially for Bengali, Tamil, Kannada) — graceful fallbacks not yet confirmed.
- Assuming the OPENAI_API_KEY secret will be connected; currently answers fail gracefully until it's set.
- Response timing/latency of TTS and AI answers on low-end mobile devices is untested.
- No loading-state/error-copy specifics confirmed for slow networks.