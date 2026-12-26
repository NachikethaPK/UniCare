import { createContext, useContext, useState, useEffect } from "react";
import api from "../services/api";

const AIContext = createContext();

const LEGACY_REVOKED_KEY = "AIzaSyCW5V8QqFc_xWMRG-30qBr6nmHBSZvFrlA";
const DEPRECATED_MODELS = new Set([
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
  "gemini-2.5-pro",
  "gemini-1.5-flash",
]);

const DEFAULT_CONFIG = {
  provider: "gemini",
  model: "gemini-3.5-flash-lite",
  apiKey: "",
  baseUrl: "https://generativelanguage.googleapis.com/v1beta",
  temperature: 0.7,
};

const DEFAULT_SYSTEM_PROMPT = `You are UniCare AI, an advanced, empathetic, and knowledgeable clinical & veterinary health companion.
Provide helpful, medically accurate, and easy-to-understand guidance for whole families (humans of all ages) and their companion pets (dogs, cats, and other animals).
Format your answers clearly with bullet points, bold text, and safety triage alerts when appropriate.`;

const initialMessages = [
  {
    role: "assistant",
    content:
      "👋 Hello! I am your **UniCare AI Health & Veterinary Companion**.\n\nYou can ask me anything about:\n- 🩺 **Symptoms & Triage** (Fever, pain, blood pressure, pediatric care)\n- 🐾 **Pet Healthcare** (Dog/cat nutrition, safe medications, toxic substance checks)\n- 💊 **Medications & Safety** (Dosages, drug interactions, precautions)\n- 📋 **Lab Reports & Vitals** (Blood panels, cholesterol, diagnostic interpretation)\n\n*How can I help you or your family/pets today?*",
  },
];

const STATIC_PROVIDERS = {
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
    is_free: true,
    get_key_url: "https://aistudio.google.com/app/apikey",
  },
  groq: {
    name: "Groq Cloud",
    default_model: "llama-3.3-70b-versatile",
    models: [
      "llama-3.3-70b-versatile",
      "llama-3.1-8b-instant",
      "deepseek-r1-distill-llama-70b",
    ],
    is_free: true,
    get_key_url: "https://console.groq.com/keys",
  },
  openrouter: {
    name: "OpenRouter",
    default_model: "meta-llama/llama-3.3-70b-instruct:free",
    models: [
      "meta-llama/llama-3.3-70b-instruct:free",
      "deepseek/deepseek-r1:free",
      "mistralai/mistral-7b-instruct:free",
    ],
    is_free: true,
    get_key_url: "https://openrouter.ai/keys",
  },
  custom: {
    name: "Custom OpenAI-Compatible API",
    default_model: "default",
    models: ["default", "llama3", "mistral", "custom"],
    base_url: "http://localhost:11434/v1",
    is_free: true,
    get_key_url: "https://ollama.com",
  },
};

function sanitizeSavedConfig(raw) {
  const merged = { ...DEFAULT_CONFIG, ...raw };
  if (merged.apiKey === LEGACY_REVOKED_KEY) {
    merged.apiKey = "";
  }
  if (merged.provider === "gemini" && DEPRECATED_MODELS.has(merged.model)) {
    merged.model = "gemini-3.5-flash-lite";
  }
  return merged;
}

export function AIProvider({ children }) {
  const [config, setConfig] = useState(() => {
    try {
      const saved = localStorage.getItem("unicare_ai_config");
      if (saved) {
        const sanitized = sanitizeSavedConfig(JSON.parse(saved));
        localStorage.setItem("unicare_ai_config", JSON.stringify(sanitized));
        return sanitized;
      }
      return DEFAULT_CONFIG;
    } catch {
      return DEFAULT_CONFIG;
    }
  });

  const [messages, setMessages] = useState(() => {
    try {
      const saved = localStorage.getItem("unicare_ai_messages");
      return saved ? JSON.parse(saved) : initialMessages;
    } catch {
      return initialMessages;
    }
  });

  const [isThinking, setIsThinking] = useState(false);
  const [providers, setProviders] = useState(STATIC_PROVIDERS);

  useEffect(() => {
    api
      .get("/ai/providers")
      .then((res) => {
        if (res.data?.providers) {
          setProviders(res.data.providers);
        }
      })
      .catch(() => {
        setProviders(STATIC_PROVIDERS);
      });
  }, []);

  const updateConfig = (newSettings) => {
    setConfig((prev) => {
      const updated = sanitizeSavedConfig({ ...prev, ...newSettings });
      localStorage.setItem("unicare_ai_config", JSON.stringify(updated));
      return updated;
    });
  };

  // Direct client-side fallback calling (used only if backend server is offline and user provided a key)
  const callDirectClientAI = async (conversationMessages, activeConfig) => {
    const provider = activeConfig.provider || "gemini";
    const apiKey = activeConfig.apiKey?.trim();
    const model = activeConfig.model || "gemini-3.5-flash";

    if (!apiKey) {
      throw new Error(
        "UniCare backend server is unreachable and no personal API key is configured in AI Settings."
      );
    }

    if (provider === "gemini") {
      const cleanModel = model.replace("models/", "");
      const modelsToTry = [
        cleanModel,
        "gemini-3.5-flash",
        "gemini-3.6-flash",
        "gemini-3.5-flash-lite",
        "gemini-flash-lite-latest",
      ];

      const contents = conversationMessages.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      }));

      const payload = {
        system_instruction: { parts: [{ text: DEFAULT_SYSTEM_PROMPT }] },
        contents,
        generationConfig: {
          temperature: activeConfig.temperature || 0.7,
          maxOutputTokens: 2048,
        },
      };

      for (const m of modelsToTry) {
        try {
          const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${apiKey}`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payload),
            }
          );

          if (res.ok) {
            const data = await res.json();
            const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
            if (text) {
              return { content: text, provider: "gemini", model: m };
            }
          }
        } catch {
          // Continue to next fallback model
        }
      }
      throw new Error("Unable to reach Google Gemini directly. Please verify your API key in AI Settings.");
    } else if (provider === "groq") {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: model || "llama-3.3-70b-versatile",
          messages: [
            { role: "system", content: DEFAULT_SYSTEM_PROMPT },
            ...conversationMessages,
          ],
          temperature: activeConfig.temperature || 0.7,
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`Groq error (${res.status}): ${errText}`);
      }
      const data = await res.json();
      return {
        content: data.choices?.[0]?.message?.content || "No response generated.",
        provider: "groq",
        model,
      };
    }

    throw new Error("Direct client connection not supported for this provider without backend.");
  };

  const sendMessage = async (userContent) => {
    if (!userContent || !userContent.trim()) return;

    const userMessage = { role: "user", content: userContent.trim() };
    const newHistory = [...messages, userMessage];
    setMessages(newHistory);
    localStorage.setItem("unicare_ai_messages", JSON.stringify(newHistory));

    setIsThinking(true);

    try {
      let aiContent = "";
      let providerName = config.provider;
      let modelName = config.model;
      let isErrorReply = false;

      try {
        const payload = {
          messages: newHistory.map((m) => ({ role: m.role, content: m.content })),
          provider: config.provider,
          apiKey: config.apiKey || undefined,
          model: config.model || "gemini-3.5-flash",
          baseUrl: config.baseUrl || undefined,
          temperature: config.temperature || 0.7,
        };

        const response = await api.post("/ai/chat", payload);
        const data = response.data;
        aiContent = data.content || "No response generated.";
        providerName = data.provider || config.provider;
        modelName = data.model || config.model;
        isErrorReply = Boolean(data.error || data.needs_key);
      } catch (backendError) {
        console.warn("Backend API unreachable, activating direct client fallback:", backendError.message);
        const directResult = await callDirectClientAI(newHistory, config);
        aiContent = directResult.content;
        providerName = directResult.provider;
        modelName = directResult.model;
      }

      const aiReply = {
        role: "assistant",
        content: aiContent,
        provider: providerName,
        model: modelName,
        ...(isErrorReply ? { isError: true } : {}),
      };

      setMessages((prev) => {
        const finalMessages = [...prev, aiReply];
        localStorage.setItem("unicare_ai_messages", JSON.stringify(finalMessages));
        return finalMessages;
      });
    } catch (err) {
      console.error("AI Request Failed completely:", err);
      const errorMessage = {
        role: "assistant",
        content: `⚠️ **Connection Notice**: ${err.message || "Unable to reach AI service."}\n\nPlease check your internet connection or verify your API key in **AI Settings**.`,
        isError: true,
      };
      setMessages((prev) => {
        const finalMessages = [...prev, errorMessage];
        localStorage.setItem("unicare_ai_messages", JSON.stringify(finalMessages));
        return finalMessages;
      });
    } finally {
      setIsThinking(false);
    }
  };

  const testApiKey = async (provider, apiKey, model) => {
    try {
      const res = await api.post("/ai/test-key", { provider, apiKey, model });
      return res.data;
    } catch {
      try {
        const testRes = await callDirectClientAI(
          [{ role: "user", content: "Reply with 'API key is verified and connected!' in one short sentence." }],
          { provider, apiKey, model, temperature: 0.1 }
        );
        return {
          success: true,
          message: `Successfully connected to ${provider.toUpperCase()} (${testRes.model})!`,
          response: testRes.content,
        };
      } catch (directErr) {
        return { success: false, message: directErr.message || "Failed to validate API key." };
      }
    }
  };

  const clearMessages = () => {
    setMessages(initialMessages);
    localStorage.setItem("unicare_ai_messages", JSON.stringify(initialMessages));
  };

  return (
    <AIContext.Provider
      value={{
        messages,
        sendMessage,
        clearMessages,
        isThinking,
        config,
        updateConfig,
        providers,
        testApiKey,
      }}
    >
      {children}
    </AIContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAI = () => useContext(AIContext);
