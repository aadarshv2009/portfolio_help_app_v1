import { configuredProviders, type ProviderConfig } from "./providers";
import { generate } from "./clients";

export type ProviderAnswer = {
  provider: ProviderConfig["id"];
  label: string;
  text: string | null;
  error: string | null;
};

export type ConsultResult = {
  prompt: string;
  answers: ProviderAnswer[];
  best: { text: string; synthesizedBy: string } | null;
  error: string | null;
};

const JUDGE_PROMPT = (prompt: string, candidates: { label: string; text: string }[]) => `
You are an impartial judge. A user asked the following question:

"""
${prompt}
"""

Here are candidate answers from different AI models, labeled anonymously:

${candidates.map((c, i) => `Answer ${String.fromCharCode(65 + i)}:\n${c.text}`).join("\n\n")}

Pick whichever single answer is most accurate, complete, and helpful, OR synthesize a better
answer by combining their strengths if none is clearly best. Respond with ONLY the final
answer text — no preamble, no mention of "Answer A/B", no commentary on the judging process.
`.trim();

/**
 * Consults every AI engine that has an API key configured, in parallel, then uses one of
 * the engines as a judge to pick (or synthesize) the single best answer across all of them.
 * Returns per-provider answers/errors too, so a caller can show what each engine said.
 */
export async function consultAll(prompt: string, system?: string): Promise<ConsultResult> {
  const providers = configuredProviders();

  if (providers.length === 0) {
    return {
      prompt,
      answers: [],
      best: null,
      error: "No AI engines are configured. Add an API key (e.g. ANTHROPIC_API_KEY, OPENAI_API_KEY, GEMINI_API_KEY) to .env.local.",
    };
  }

  const results = await Promise.all(
    providers.map(async (p) => {
      const result = await generate(p, prompt, system);
      return {
        provider: p.id,
        label: p.label,
        text: "text" in result ? result.text : null,
        error: "error" in result ? result.error : null,
      } satisfies ProviderAnswer;
    })
  );

  const successes = results.filter((r) => r.text);

  if (successes.length === 0) {
    return { prompt, answers: results, best: null, error: "Every configured AI engine failed to respond." };
  }

  if (successes.length === 1) {
    return { prompt, answers: results, best: { text: successes[0].text!, synthesizedBy: successes[0].label }, error: null };
  }

  const judgeProvider = providers.find((p) => successes.some((s) => s.provider === p.id))!;
  const judgeResult = await generate(
    judgeProvider,
    JUDGE_PROMPT(prompt, successes.map((s) => ({ label: s.label, text: s.text! }))),
    "You are a careful, impartial judge comparing AI-generated answers."
  );

  if ("text" in judgeResult && judgeResult.text) {
    return {
      prompt,
      answers: results,
      best: { text: judgeResult.text, synthesizedBy: `${judgeProvider.label} (judging ${successes.length} answers)` },
      error: null,
    };
  }

  // Judging step itself failed — fall back to the first successful raw answer rather than erroring out.
  return { prompt, answers: results, best: { text: successes[0].text!, synthesizedBy: successes[0].label }, error: null };
}
