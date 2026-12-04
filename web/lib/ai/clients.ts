import { modelFor, type ProviderConfig } from "./providers";

export type GenerateResult = { text: string } | { error: string };

async function generateAnthropic(provider: ProviderConfig, prompt: string, system?: string): Promise<GenerateResult> {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": process.env[provider.envKey]!,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: modelFor(provider),
      max_tokens: 1024,
      system,
      messages: [{ role: "user", content: prompt }],
    }),
  });
  if (!res.ok) return { error: `Anthropic request failed (${res.status}): ${await res.text()}` };
  const data = await res.json();
  const text = data.content?.map((b: { text?: string }) => b.text ?? "").join("") ?? "";
  return { text };
}

/** Shared client for any OpenAI-compatible chat-completions API (OpenAI itself, Groq, OpenRouter, ...). */
async function generateOpenAICompatible(
  baseUrl: string,
  provider: ProviderConfig,
  prompt: string,
  system?: string,
  extraHeaders?: Record<string, string>
): Promise<GenerateResult> {
  const messages = [
    ...(system ? [{ role: "system", content: system }] : []),
    { role: "user", content: prompt },
  ];
  const res = await fetch(baseUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env[provider.envKey]}`,
      "content-type": "application/json",
      ...extraHeaders,
    },
    body: JSON.stringify({ model: modelFor(provider), messages }),
  });
  if (!res.ok) return { error: `${provider.label} request failed (${res.status}): ${await res.text()}` };
  const data = await res.json();
  const text = data.choices?.[0]?.message?.content ?? "";
  return { text };
}

const generateOpenAI = (provider: ProviderConfig, prompt: string, system?: string) =>
  generateOpenAICompatible("https://api.openai.com/v1/chat/completions", provider, prompt, system);

const generateGroq = (provider: ProviderConfig, prompt: string, system?: string) =>
  generateOpenAICompatible("https://api.groq.com/openai/v1/chat/completions", provider, prompt, system);

const generateOpenRouter = (provider: ProviderConfig, prompt: string, system?: string) =>
  generateOpenAICompatible("https://openrouter.ai/api/v1/chat/completions", provider, prompt, system, {
    "HTTP-Referer": "https://portfolio-coach.local",
    "X-Title": "Portfolio Coach",
  });

async function generateGemini(provider: ProviderConfig, prompt: string, system?: string): Promise<GenerateResult> {
  const model = modelFor(provider);
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env[provider.envKey]}`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        systemInstruction: system ? { parts: [{ text: system }] } : undefined,
        contents: [{ parts: [{ text: prompt }] }],
      }),
    }
  );
  if (!res.ok) return { error: `Gemini request failed (${res.status}): ${await res.text()}` };
  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("") ?? "";
  return { text };
}

const GENERATORS: Record<ProviderConfig["id"], typeof generateAnthropic> = {
  anthropic: generateAnthropic,
  openai: generateOpenAI,
  gemini: generateGemini,
  groq: generateGroq,
  openrouter: generateOpenRouter,
};

export async function generate(provider: ProviderConfig, prompt: string, system?: string): Promise<GenerateResult> {
  try {
    return await GENERATORS[provider.id](provider, prompt, system);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unknown error" };
  }
}
