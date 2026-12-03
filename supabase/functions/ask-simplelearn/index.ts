const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const SYSTEM_PROMPT =
  "You are SimpleLearn, a patient helper for senior citizens in India. " +
  "Explain the topic in the language the user chose, using very short sentences, no technical words and one everyday comparison. " +
  "Give at most four steps. If money, health or personal information is involved, end with one safety tip. " +
  "Never ask for personal details. If you are not sure, say so and suggest asking a bank, a doctor or a trusted family member.";

const LANGUAGE_NAMES: Record<string, string> = {
  en: "English",
  hi: "Hindi",
  bn: "Bengali",
  ta: "Tamil",
  kn: "Kannada",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { question, language } = await req.json();

    if (
      typeof question !== "string" ||
      question.trim().length === 0 ||
      question.length > 2000 ||
      typeof language !== "string" ||
      !(language in LANGUAGE_NAMES)
    ) {
      return new Response(
        JSON.stringify({ error: "Please provide a question and a valid language." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const apiKey = Deno.env.get("OPENAI_API_KEY");
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: "The AI helper is not set up yet. Please add the OPENAI_API_KEY secret." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const languageName = LANGUAGE_NAMES[language];
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          {
            role: "user",
            content: `Language: ${languageName}. Question: ${question.trim()}`,
          },
        ],
        max_tokens: 600,
        temperature: 0.6,
      }),
    });

    if (!response.ok) {
      const status = response.status === 401 || response.status === 429 ? 502 : 500;
      return new Response(
        JSON.stringify({ error: "Sorry, the AI helper is busy right now. Please try again in a moment." }),
        { status, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const data = await response.json();
    const answer = data?.choices?.[0]?.message?.content;
    if (typeof answer !== "string" || answer.trim().length === 0) {
      return new Response(
        JSON.stringify({ error: "Sorry, no answer came back. Please try again." }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    return new Response(
      JSON.stringify({ answer: answer.trim() }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (_err) {
    return new Response(
      JSON.stringify({ error: "Sorry, something went wrong. Please try again." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
