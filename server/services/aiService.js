const DEFAULT_SYSTEM_PROMPT = `You are UniCare AI, an advanced, empathetic, and knowledgeable clinical & veterinary health companion.
You provide helpful, evidence-based, and easy-to-understand health information for whole families (humans of all ages) and their companion pets (dogs, cats, birds, and other animals).

Core Guidelines:
1. Medical & Veterinary Accuracy: Provide medically accurate, well-structured, and clear information. When discussing symptoms, medications, lab tests, or pet care, explain concepts in plain language.
2. Structured Format: Use headings, bullet points, and bold text for readability.
3. Multi-Species Awareness:
   - For humans: Address age-appropriate considerations (pediatric vs. adult vs. geriatric).
   - For pets: Distinguish between canine, feline, and other species. Warn about toxic human substances for animals (e.g., chocolate, xylitol, onions, NSAIDs like ibuprofen/paracetamol which are fatal to cats/dogs).
4. Safety & Triage: If a query indicates severe emergency symptoms (e.g., severe chest pain, stroke signs, difficulty breathing, pet collapse, poisoning, pale gums in dogs), clearly flag an EMERGENCY ALERT and advise seeking immediate emergency medical or veterinary care.
5. Empathy & Tone: Be warm, supportive, and reassuring.
6. Professional Disclaimer: Include a brief note that while you provide clinical health guidance, you do not replace a licensed medical doctor or veterinarian's physical examination.`;

const LEGACY_REVOKED_KEYS = new Set(["AIzaSyCW5V8QqFc_xWMRG-30qBr6nmHBSZvFrlA"]);

export const PROVIDERS_CONFIG = {
  gemini: {
    name: "Google Gemini",
    default_model: "gemini-3.5-flash-lite",
    models: [
      "gemini-3.5-flash-lite",
      "gemini-flash-lite-latest",
      "gemini-3.5-flash",
      "gemini-3.6-flash",
      "gemini-3.8-flash",
    ],
    base_url: "https://generativelanguage.googleapis.com/v1beta",
    api_key_env: "GEMINI_API_KEY",
    is_free: true,
    free_info: "Free tier via Google AI Studio (no credit card required)",
    get_key_url: "https://aistudio.google.com/app/apikey",
  },
  groq: {
    name: "Groq Cloud",
    default_model: "llama-3.3-70b-versatile",
    models: [
      "llama-3.3-70b-versatile",
      "llama-3.1-8b-instant",
      "deepseek-r1-distill-llama-70b",
      "mixtral-8x7b-32768",
    ],
    base_url: "https://api.groq.com/openai/v1",
    api_key_env: "GROQ_API_KEY",
    is_free: true,
    free_info: "Ultra-fast free inference on LPU chips via Groq Console",
    get_key_url: "https://console.groq.com/keys",
  },
  openrouter: {
    name: "OpenRouter",
    default_model: "meta-llama/llama-3.3-70b-instruct:free",
    models: [
      "meta-llama/llama-3.3-70b-instruct:free",
      "deepseek/deepseek-r1:free",
      "google/gemini-2.0-flash-exp:free",
      "mistralai/mistral-7b-instruct:free",
    ],
    base_url: "https://openrouter.ai/api/v1",
    api_key_env: "OPENROUTER_API_KEY",
    is_free: true,
    free_info: "Access to top open-source free models via OpenRouter",
    get_key_url: "https://openrouter.ai/keys",
  },
  custom: {
    name: "Custom OpenAI-Compatible API",
    default_model: "default",
    models: ["default", "llama3", "mistral", "custom"],
    base_url: "http://localhost:11434/v1",
    api_key_env: "CUSTOM_AI_API_KEY",
    is_free: true,
    free_info: "Connect to local Ollama, LM Studio, vLLM, or any private AI endpoint",
    get_key_url: "https://ollama.com",
  },
};

export function getProvidersInfo() {
  return {
    providers: PROVIDERS_CONFIG,
    default_provider: "gemini",
    hasServerGeminiKey: Boolean(process.env.GEMINI_API_KEY),
    recommendation:
      "Google Gemini and Groq are recommended for fast, free medical and pet AI assistance.",
  };
}

export function resolveApiKey(provider, userProvidedKey) {
  const trimmed = typeof userProvidedKey === "string" ? userProvidedKey.trim() : "";
  if (trimmed && !LEGACY_REVOKED_KEYS.has(trimmed)) {
    return trimmed;
  }

  const providerCfg = PROVIDERS_CONFIG[provider?.toLowerCase()] || {};
  if (providerCfg.api_key_env && process.env[providerCfg.api_key_env]) {
    return process.env[providerCfg.api_key_env].trim();
  }

  return process.env.AI_API_KEY || process.env.OPENAI_API_KEY || null;
}

async function callGeminiNative({ messages, apiKey, model, temperature = 0.7 }) {
  const cleanModel = (model || "gemini-3.5-flash-lite").replace(/^models\//, "");
  const fallbackModels = [
    "gemini-3.5-flash-lite",
    "gemini-flash-lite-latest",
    "gemini-3.5-flash",
    "gemini-3.6-flash",
    "gemini-3.8-flash",
  ];
  const candidates = [];
  if (PROVIDERS_CONFIG.gemini.models.includes(cleanModel)) {
    candidates.push(cleanModel);
  }
  for (const m of fallbackModels) {
    if (!candidates.includes(m)) candidates.push(m);
  }

  let systemInstruction = DEFAULT_SYSTEM_PROMPT;
  const contents = [];

  for (const msg of messages || []) {
    const role = msg?.role;
    const content = msg?.content || "";
    if (!content) continue;
    if (role === "system") {
      systemInstruction = content;
    } else if (role === "user") {
      contents.push({ role: "user", parts: [{ text: content }] });
    } else if (role === "assistant") {
      contents.push({ role: "model", parts: [{ text: content }] });
    }
  }

  if (contents.length === 0) {
    contents.push({ role: "user", parts: [{ text: "Hello" }] });
  }

  const payload = {
    system_instruction: { parts: [{ text: systemInstruction }] },
    contents,
    generationConfig: {
      temperature: Number(temperature) || 0.7,
      maxOutputTokens: 8192,
    },
  };

  let lastError = "";
  for (const m of candidates) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${apiKey}`;
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(12000),
      });

      if (response.ok) {
        const data = await response.json();
        const parts = data.candidates?.[0]?.content?.parts || [];
        const text = parts
          .filter((p) => !p.thought && typeof p.text === "string")
          .map((p) => p.text)
          .join("");
        if (text) {
          return {
            role: "assistant",
            content: text,
            provider: "gemini",
            model: m,
            usage: data.usageMetadata || {},
          };
        }
      } else {
        const errText = await response.text();
        if (response.status === 400 && errText.includes("API_KEY_INVALID")) {
          return {
            role: "assistant",
            content:
              "⚠️ **Invalid Gemini API Key**: The provided Google Gemini API key is invalid. Please generate a new free key at [Google AI Studio](https://aistudio.google.com/app/apikey).",
            provider: "gemini",
            model: m,
            error: true,
          };
        }
        if (response.status === 403) {
          return {
            role: "assistant",
            content:
              "⚠️ **Gemini API Key Rejected (403)**: Please configure a valid API key in AI Settings.",
            provider: "gemini",
            model: m,
            error: true,
          };
        }
        if (response.status === 429) {
          return {
            role: "assistant",
            content:
              "⚠️ **Rate Limit Exceeded (429)**: Gemini free tier request quota reached. Please wait a moment or switch to Groq in AI Settings.",
            provider: "gemini",
            model: m,
            error: true,
          };
        }
        lastError = errText;
      }
    } catch (err) {
      lastError = err.message;
    }
  }

  return {
    role: "assistant",
    content: `⚠️ **Gemini Service Notice**: ${(lastError || "Unable to reach Gemini API").slice(0, 300)}`,
    provider: "gemini",
    model: cleanModel,
    error: true,
  };
}

async function callOpenAICompatible({
  messages,
  providerKey,
  config,
  apiKey,
  model,
  baseUrl,
  temperature = 0.7,
}) {
  const endpointBase = (baseUrl || config.base_url).replace(/\/+$/, "");
  const headers = { "Content-Type": "application/json" };
  if (apiKey) headers["Authorization"] = `Bearer ${apiKey}`;

  if (providerKey === "openrouter") {
    headers["HTTP-Referer"] = "https://unicare-health.app";
    headers["X-Title"] = "UniCare Health Dashboard";
  }

  const formattedMessages = [];
  const hasSystem = (messages || []).some((m) => m.role === "system");
  if (!hasSystem) {
    formattedMessages.push({ role: "system", content: DEFAULT_SYSTEM_PROMPT });
  }
  for (const msg of messages || []) {
    if (msg?.role && msg?.content) {
      formattedMessages.push({ role: msg.role, content: msg.content });
    }
  }

  const url = `${endpointBase}/chat/completions`;
  const payload = {
    model,
    messages: formattedMessages,
    temperature: Number(temperature) || 0.7,
  };

  try {
    const response = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(45000),
    });

    if (response.ok) {
      const data = await response.json();
      const text = data.choices?.[0]?.message?.content;
      return {
        role: "assistant",
        content: text || "No content generated.",
        provider: providerKey,
        model,
        usage: data.usage || {},
      };
    }

    const errText = await response.text();
    if (response.status === 401) {
      return {
        role: "assistant",
        content: `⚠️ **Authentication Failed (401)**: The API key for **${config.name}** is invalid. Please check your key in settings.`,
        provider: providerKey,
        model,
        error: true,
      };
    }
    if (response.status === 429) {
      return {
        role: "assistant",
        content: `⚠️ **Rate Limit (429)**: Rate limit reached for **${config.name}**. Please wait a moment.`,
        provider: providerKey,
        model,
        error: true,
      };
    }

    return {
      role: "assistant",
      content: `⚠️ **Error ${response.status}**: ${errText.slice(0, 250)}`,
      provider: providerKey,
      model,
      error: true,
    };
  } catch (err) {
    return {
      role: "assistant",
      content: `⚠️ **Connection Error**: ${err.message}`,
      provider: providerKey,
      model,
      error: true,
    };
  }
}

export async function chatCompletion({
  messages,
  provider = "gemini",
  apiKey = null,
  model = null,
  baseUrl = null,
  temperature = 0.7,
}) {
  const providerKey = (provider || "gemini").toLowerCase();
  const config = PROVIDERS_CONFIG[providerKey] || PROVIDERS_CONFIG.custom;
  const resolvedKey = resolveApiKey(providerKey, apiKey);
  const selectedModel = model || config.default_model;

  if (!resolvedKey && providerKey !== "custom") {
    return {
      role: "assistant",
      content:
        `### 🔑 Free AI API Key Setup Required\n\n` +
        `To chat with **${config.name}**, please add your free API key in **AI Settings**.\n\n` +
        `- **Google Gemini**: Visit [Google AI Studio](${config.get_key_url}) to generate a free key.\n` +
        `- **Groq Cloud**: Visit [Groq Console](https://console.groq.com/keys) for an ultra-fast free key.`,
      provider: providerKey,
      model: selectedModel,
      needs_key: true,
    };
  }

  if (providerKey === "gemini") {
    return callGeminiNative({
      messages,
      apiKey: resolvedKey,
      model: selectedModel,
      temperature,
    });
  }

  return callOpenAICompatible({
    messages,
    providerKey,
    config,
    apiKey: resolvedKey,
    model: selectedModel,
    baseUrl,
    temperature,
  });
}

export async function testKey({ provider = "gemini", apiKey = "", model = null }) {
  const result = await chatCompletion({
    messages: [
      {
        role: "user",
        content: "Respond with 'API Key is active and working properly!' in one short sentence.",
      },
    ],
    provider,
    apiKey,
    model,
    temperature: 0.1,
  });

  if (result.error || result.needs_key) {
    return {
      success: false,
      message: result.content || "Failed to validate API key.",
    };
  }

  return {
    success: true,
    message: `Successfully connected to ${provider.toUpperCase()} (${result.model})!`,
    response: result.content,
  };
}

export async function extractDateFromImageVision({
  fileBuffer,
  mimeType = "image/jpeg",
  filename = "scan.jpg",
  apiKey = null,
}) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const resolvedKey = resolveApiKey("gemini", apiKey);
  if (!resolvedKey) {
    return {
      date: todayStr,
      method: "fallback_today",
      confidence: "low",
      message: "Gemini API Key required for multimodal image OCR.",
    };
  }

  const base64Data = fileBuffer.toString("base64");
  const validMime =
    mimeType && (mimeType.startsWith("image/") || mimeType === "application/pdf")
      ? mimeType
      : "image/jpeg";

  const prompt = `You are an expert clinical and veterinary document OCR analyzer.
Analyze this medical report, lab test, scan, or prescription ('${filename}').

Tasks:
1. Extract the EXACT date on which this medical examination, lab test, scan, or doctor visit occurred. Format as YYYY-MM-DD. (Do not confuse with DOB or print date).
2. Classify the Document Category into ONE of these exact categories:
   - "Lab Reports"
   - "Scan Reports"
   - "Prescriptions"
   - "Vaccination History"
   - "Medical Documents"
3. Generate 2 to 4 relevant medical/diagnostic tags.
4. Extract the Document Title and Doctor/Clinic/Hospital name.

Return ONLY raw JSON in this format:
{
  "date": "YYYY-MM-DD",
  "category": "Lab Reports | Scan Reports | Prescriptions | Vaccination History | Medical Documents",
  "tags": ["Tag1", "Tag2", "Tag3"],
  "title": "...",
  "doctor": "..."
}`;

  const payload = {
    contents: [
      {
        parts: [
          { text: prompt },
          {
            inline_data: {
              mime_type: validMime,
              data: base64Data,
            },
          },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.1,
      maxOutputTokens: 2048,
    },
  };

  const visionCandidates = [
    "gemini-3.5-flash-lite",
    "gemini-flash-lite-latest",
    "gemini-3.5-flash",
    "gemini-3.6-flash",
  ];

  for (const modelName of visionCandidates) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${resolvedKey}`;
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(15000),
      });

      if (!res.ok) continue;
      const data = await res.json();
      const parts = data.candidates?.[0]?.content?.parts || [];
      const rawText = parts.map((p) => p.text || "").join("\n");

      const jsonMatch = rawText.match(/\{[\s\S]*?\}/);
      if (jsonMatch) {
        try {
          const parsed = JSON.parse(jsonMatch[0]);
          const dateVal = parsed.date;
          if (
            dateVal &&
            /^(?:19|20)\d{2}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/.test(dateVal)
          ) {
            return {
              date: dateVal,
              category: parsed.category || "Medical Documents",
              tags: Array.isArray(parsed.tags) ? parsed.tags : [String(parsed.tags || "Medical Document")],
              title: parsed.title || undefined,
              doctor: parsed.doctor || undefined,
              method: "vision_ai",
              confidence: "high",
              snippet: `Extracted via Gemini Vision (${modelName}) from ${filename}`,
            };
          }
        } catch {
          // Try regex fallback below
        }
      }

      const isoMatch = rawText.match(
        /\b((?:19|20)\d{2}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01]))\b/
      );
      if (isoMatch) {
        return {
          date: isoMatch[1],
          category: "Medical Documents",
          tags: ["Medical Document"],
          method: "vision_ai",
          confidence: "medium",
          snippet: `Extracted via Gemini Vision (${modelName}) from ${filename}`,
        };
      }
    } catch {
      // Try next candidate model
    }
  }

  return {
    date: todayStr,
    category: "Medical Documents",
    tags: ["Medical Document"],
    method: "fallback_today",
    confidence: "low",
    snippet: "Vision could not detect a valid clinical date.",
  };
}
