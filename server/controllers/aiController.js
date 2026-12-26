import { chatCompletion, getProvidersInfo, testKey } from "../services/aiService.js";

export const getProviders = (_req, res) => {
  res.json(getProvidersInfo());
};

export const chatWithAI = async (req, res) => {
  try {
    const { messages = [], provider = "gemini", apiKey, model, baseUrl, temperature = 0.7 } = req.body;
    const result = await chatCompletion({
      messages,
      provider,
      apiKey,
      model,
      baseUrl,
      temperature,
    });
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: error.message || "AI service error" });
  }
};

export const testApiKey = async (req, res) => {
  try {
    const { provider = "gemini", apiKey = "", model } = req.body;
    const result = await testKey({ provider, apiKey, model });
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || "API test failed" });
  }
};

export const analyzeReport = async (req, res) => {
  try {
    const {
      reportText,
      patientName = "Patient",
      patientType = "human",
      species,
      provider = "gemini",
      apiKey,
      model,
    } = req.body;

    const systemInstruction = `You are UniCare's Lead Clinical & Diagnostic AI Analyst.
Analyze the following medical report for a ${patientType.toUpperCase()} subject named ${patientName}${species ? ` (${species})` : ""}.

Provide a structured, detailed clinical report analysis containing:
1. 📋 Summary of Findings (In clear plain language)
2. 🔬 Biomarker & Test Values Breakdown (Flag Normal vs. Elevated/Abnormal values with reference ranges)
3. 🩺 Health Implications & Potential Diagnoses to discuss with a doctor/vet
4. 💊 Actionable Recommendations & Questions for the Healthcare Provider / Veterinarian`;

    const result = await chatCompletion({
      messages: [
        { role: "system", content: systemInstruction },
        { role: "user", content: `Please analyze this health report:\n\n${reportText}` },
      ],
      provider,
      apiKey,
      model,
    });
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: error.message || "Report analysis failed" });
  }
};
