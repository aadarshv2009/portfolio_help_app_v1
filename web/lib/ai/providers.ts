/**
 * Registry of AI engines the app can consult. Each provider is "configured" purely by
 * the presence of its API key env var — add a key to .env.local and it's picked up
 * automatically, no code change needed. To add a new engine: add an entry here and a
 * matching case in clients.ts.
 */
export type ProviderId = "anthropic" | "openai" | "gemini" | "groq" | "openrouter";

export type ProviderConfig = {
  id: ProviderId;
  label: string;
  envKey: string;
  modelEnvKey: string;
  defaultModel: string;
};

export const PROVIDERS: ProviderConfig[] = [
  {
    id: "anthropic",
    label: "Anthropic (Claude)",
    envKey: "ANTHROPIC_API_KEY",
    modelEnvKey: "ANTHROPIC_MODEL",
    defaultModel: "claude-3-5-sonnet-latest",
  },
  {
    id: "openai",
    label: "OpenAI (GPT)",
    envKey: "OPENAI_API_KEY",
    modelEnvKey: "OPENAI_MODEL",
    defaultModel: "gpt-4o-mini",
  },
  {
    id: "gemini",
    label: "Google (Gemini)",
    envKey: "GEMINI_API_KEY",
    modelEnvKey: "GEMINI_MODEL",
    defaultModel: "gemini-3.8-flash",
  },
  {
    id: "groq",
    label: "Groq",
    envKey: "GROQ_API_KEY",
    modelEnvKey: "GROQ_MODEL",
    defaultModel: "openai/gpt-oss-120b",
  },
  {
    id: "openrouter",
    label: "OpenRouter",
    envKey: "OPENROUTER_API_KEY",
    modelEnvKey: "OPENROUTER_MODEL",
    defaultModel: "openai/gpt-4o-mini",
  },
];

export function isConfigured(provider: ProviderConfig): boolean {
  return Boolean(process.env[provider.envKey]);
}

export function modelFor(provider: ProviderConfig): string {
  return process.env[provider.modelEnvKey] || provider.defaultModel;
}

export function configuredProviders(): ProviderConfig[] {
  return PROVIDERS.filter(isConfigured);
}

export function getProvider(id: ProviderId): ProviderConfig {
  const provider = PROVIDERS.find((p) => p.id === id);
  if (!provider) throw new Error(`Unknown provider: ${id}`);
  return provider;
}
