import { chatCompletion, extractDateFromImageVision } from "../services/aiService.js";

const NEGATIVE_PATTERNS = [
  /date\s*of\s*birth/i,
  /\bdob\b/i,
  /birth\s*date/i,
  /printed\s*on/i,
  /print\s*date/i,
  /report\s*printed/i,
  /billing\s*date/i,
  /invoice\s*date/i,
  /expiry\s*date/i,
  /valid\s*until/i,
  /generated\s*on/i,
];

const MONTHS = {
  jan: 1, january: 1,
  feb: 2, february: 2,
  mar: 3, march: 3,
  apr: 4, april: 4,
  may: 5,
  jun: 6, june: 6,
  jul: 7, july: 7,
  aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  oct: 10, october: 10,
  nov: 11, november: 11,
  dec: 12, december: 12,
};

function formatDateYMD(year, month, day) {
  const y = Number(year);
  const m = Number(month);
  const d = Number(day);
  const maxYear = new Date().getFullYear() + 1;
  if (y < 1990 || y > maxYear || m < 1 || m > 12 || d < 1 || d > 31) {
    return null;
  }
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
    return null;
  }
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function parseDateString(raw) {
  if (!raw) return null;
  const s = raw.trim().replace(/^[ :.,;-]+|[ :.,;-]+$/g, "");

  // ISO YYYY-MM-DD or YYYY/MM/DD
  let m = s.match(/\b((?:19|20)\d{2})[-/.](0?[1-9]|1[0-2])[-/.](0?[1-9]|[12]\d|3[01])\b/);
  if (m) return formatDateYMD(m[1], m[2], m[3]);

  // DD/MM/YYYY or DD-MM-YYYY or MM/DD/YYYY (dayfirst by default)
  m = s.match(/\b(0?[1-9]|[12]\d|3[01])[-/.](0?[1-9]|1[0-2])[-/.]((?:19|20)\d{2})\b/);
  if (m) return formatDateYMD(m[3], m[2], m[1]);

  // DD Mon YYYY (e.g. 14-Aug-2025, 14 August 2025)
  m = s.match(
    /\b(0?[1-9]|[12]\d|3[01])(?:st|nd|rd|th)?[\s\-/.]+(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*[\s\-/.,]+((?:19|20)\d{2})\b/i
  );
  if (m) return formatDateYMD(m[3], MONTHS[m[2].toLowerCase()], m[1]);

  // Mon DD, YYYY
  m = s.match(
    /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*[\s\-/.]+(0?[1-9]|[12]\d|3[01])(?:st|nd|rd|th)?[\s\-/.,]+((?:19|20)\d{2})\b/i
  );
  if (m) return formatDateYMD(m[3], MONTHS[m[1].toLowerCase()], m[2]);

  return null;
}

export function classifyMedicalCategoryAndTags(text) {
  const t = (text || "").toLowerCase();

  if (/\b(mri|x-?ray|xray|ct scan|computed tomography|ultrasound|sonography|mammogram|echocardiogram|echo|pet scan|radiology|imaging|radiograph)\b/.test(t)) {
    const tags = ["Imaging", "Radiology"];
    if (t.includes("mri")) tags.push("MRI");
    else if (t.includes("ct")) tags.push("CT Scan");
    else if (t.includes("x-ray") || t.includes("xray") || t.includes("radiograph")) tags.push("X-Ray");
    else if (t.includes("ultrasound") || t.includes("sonography") || t.includes("echo")) tags.push("Ultrasound");
    return { category: "Scan Reports", tags };
  }

  if (/\b(vaccin|immuniz|booster|dose 1|dose 2|rabies|dhpp|fvrcp|bordetella|distemper|parvo|leptospirosis|deworm|covid-?19|covaxin|covishield|polio|mmr|tetanus)\b/.test(t)) {
    const tags = ["Vaccination", "Immunization"];
    if (t.includes("rabies")) tags.push("Rabies");
    else if (t.includes("dhpp")) tags.push("DHPP");
    else if (t.includes("fvrcp")) tags.push("FVRCP");
    else if (t.includes("booster")) tags.push("Booster");
    else if (t.includes("covid")) tags.push("COVID-19");
    return { category: "Vaccination History", tags };
  }

  if (/\b(rx\b|prescription|prescribed|dosage|tablet|capsule|syrup|mg\b|mcg\b|take daily|antibiotic|ointment|bravecto|nexgard|frontline|amoxicillin|metronidazole)\b/.test(t)) {
    const tags = ["Prescriptions", "Medication"];
    if (t.includes("antibiotic") || t.includes("amoxicillin") || t.includes("metronidazole")) tags.push("Antibiotics");
    else if (t.includes("bravecto") || t.includes("nexgard") || t.includes("frontline")) tags.push("Antiparasitic");
    return { category: "Prescriptions", tags };
  }

  if (/\b(blood|cbc|hemoglobin|platelet|wbc|rbc|glucose|fasting|lipid|cholesterol|triglycerides|serum|creatinine|urea|lft|kft|urine|urinalysis|fecal|pathology|biopsy|haematology|biochemistry|idexx)\b/.test(t)) {
    const tags = ["Lab Reports", "Pathology"];
    if (t.includes("cbc") || t.includes("hemoglobin")) tags.push("Blood Panel");
    else if (t.includes("lipid") || t.includes("cholesterol")) tags.push("Lipid Panel");
    else if (t.includes("glucose")) tags.push("Diabetes");
    return { category: "Lab Reports", tags };
  }

  return { category: "Medical Documents", tags: ["Medical Document"] };
}

function extractDateRuleBased(text) {
  if (!text || !text.trim()) return null;
  const lines = text.split(/\r?\n/);
  const candidates = [];

  const keywordRegex =
    /(?:date\s*of\s*collection|collection\s*date|collected\s*on|sample\s*collected|specimen\s*date|sample\s*date|test\s*date|testing\s*date|exam\s*date|examination\s*date|date\s*of\s*service|visit\s*date|consultation\s*date|procedure\s*date|investigation\s*date|report\s*date|reported\s*on|study\s*date|dated|date)[:\s]+([^\n\r;]+)/i;

  for (const line of lines) {
    if (NEGATIVE_PATTERNS.some((neg) => neg.test(line))) continue;

    const kwMatch = line.match(keywordRegex);
    if (kwMatch) {
      const parsed = parseDateString(kwMatch[1]);
      if (parsed) {
        candidates.push({ date: parsed, line: line.trim(), priority: 10 });
        continue;
      }
    }

    const parsedAny = parseDateString(line);
    if (parsedAny) {
      candidates.push({ date: parsedAny, line: line.trim(), priority: 5 });
    }
  }

  const catInfo = classifyMedicalCategoryAndTags(text);
  if (candidates.length === 0) return null;

  candidates.sort((a, b) => b.priority - a.priority);
  const best = candidates[0];
  return {
    date: best.date,
    category: catInfo.category,
    tags: catInfo.tags,
    method: "regex",
    confidence: best.priority === 10 ? "high" : "medium",
    snippet: best.line,
  };
}

async function extractDateWithAINlp(text, filename) {
  const prompt = `You are an automated medical document date and category analyzer.
Analyze the following medical/veterinary report text from file '${filename}'.
Text:
${text.slice(0, 6000)}

Tasks:
1. Identify the EXACT date on which the medical test, sample collection, scan, or doctor consultation occurred (YYYY-MM-DD).
2. DO NOT return the patient's Date of Birth (DOB) or print timestamps.
3. Classify Category into ONE of: "Lab Reports", "Scan Reports", "Prescriptions", "Vaccination History", or "Medical Documents".
4. Generate 2-4 medical tags.
5. Extract title and doctor/clinic name if present.

Return ONLY raw JSON:
{
  "date": "YYYY-MM-DD",
  "category": "...",
  "tags": ["..."],
  "title": "...",
  "doctor": "..."
}`;

  try {
    const response = await chatCompletion({
      messages: [{ role: "user", content: prompt }],
      provider: "gemini",
      temperature: 0.1,
    });
    if (response.error || response.needs_key) return null;
    const content = response.content || "";
    const jsonMatch = content.match(/\{[\s\S]*?\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      if (
        parsed.date &&
        /^(?:19|20)\d{2}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/.test(parsed.date)
      ) {
        return {
          date: parsed.date,
          category: parsed.category || "Medical Documents",
          tags: Array.isArray(parsed.tags) ? parsed.tags : ["Medical Document"],
          title: parsed.title || undefined,
          doctor: parsed.doctor || undefined,
          method: "ai_nlp",
          confidence: "high",
          snippet: content.slice(0, 200),
        };
      }
    }
  } catch {
    // Fallback below
  }
  return null;
}

export async function extractClinicalDateFromFileOrText({
  fileBuffer = null,
  mimeType = null,
  filename = "document.pdf",
  text = null,
}) {
  const lowerName = (filename || "").toLowerCase();
  const isImage =
    (mimeType && mimeType.startsWith("image/")) ||
    [".jpg", ".jpeg", ".png", ".webp", ".bmp", ".tiff"].some((ext) =>
      lowerName.endsWith(ext)
    );
  const isPdf = mimeType === "application/pdf" || lowerName.endsWith(".pdf");

  if (isImage && fileBuffer) {
    return extractDateFromImageVision({
      fileBuffer,
      mimeType: mimeType || "image/jpeg",
      filename,
    });
  }

  if (isPdf && fileBuffer) {
    // Try Gemini Vision directly on PDF bytes (handles both scanned and text PDFs accurately)
    const visionResult = await extractDateFromImageVision({
      fileBuffer,
      mimeType: "application/pdf",
      filename,
    });
    if (visionResult && visionResult.method !== "fallback_today") {
      return visionResult;
    }
  }

  let extractedText = text || "";
  if (!extractedText && fileBuffer && !isPdf) {
    extractedText = fileBuffer.toString("utf8");
  }

  if (!extractedText.trim()) {
    return {
      date: new Date().toISOString().slice(0, 10),
      category: "Medical Documents",
      tags: ["Medical Document"],
      method: "fallback_today",
      confidence: "low",
      snippet: "No document text found.",
    };
  }

  const regexResult = extractDateRuleBased(extractedText);
  if (regexResult && regexResult.confidence === "high") {
    return regexResult;
  }

  const aiResult = await extractDateWithAINlp(extractedText, filename);
  if (aiResult && aiResult.date) {
    return aiResult;
  }

  if (regexResult && regexResult.date) {
    return regexResult;
  }

  const catInfo = classifyMedicalCategoryAndTags(extractedText);
  return {
    date: new Date().toISOString().slice(0, 10),
    category: catInfo.category,
    tags: catInfo.tags,
    method: "fallback_today",
    confidence: "low",
    snippet: "No clinical date detected; defaulted to current date.",
  };
}

function parseMultipartBufferFallback(rawBuffer, contentType) {
  const boundaryMatch = contentType.match(/boundary=(?:"([^"]+)"|([^;\s]+))/i);
  if (!boundaryMatch) {
    throw new Error("Missing multipart boundary");
  }
  const boundary = boundaryMatch[1] || boundaryMatch[2];
  const delimiter = Buffer.from(`--${boundary}`);
  const headerSep = Buffer.from("\r\n\r\n");

  let text = null;
  let fileBuffer = null;
  let mimeType = null;
  let filename = "document.pdf";

  let pos = rawBuffer.indexOf(delimiter);
  while (pos !== -1) {
    const start = pos + delimiter.length;
    if (rawBuffer.subarray(start, start + 2).equals(Buffer.from("--"))) break;
    const nextPos = rawBuffer.indexOf(delimiter, start);
    if (nextPos === -1) break;

    const part = rawBuffer.subarray(start + 2, nextPos - 2);
    const sepIdx = part.indexOf(headerSep);
    if (sepIdx !== -1) {
      const headersRaw = part.subarray(0, sepIdx).toString("utf8");
      const body = part.subarray(sepIdx + headerSep.length);
      const nameMatch = headersRaw.match(/name="([^"]+)"/i);
      const fileMatch = headersRaw.match(/filename="([^"]*)"/i);
      const typeMatch = headersRaw.match(/content-type:\s*([^\r\n;]+)/i);
      const fieldName = nameMatch?.[1];

      if (fileMatch || fieldName === "file") {
        fileBuffer = body;
        filename = fileMatch?.[1] || filename;
        mimeType = typeMatch?.[1]?.trim() || null;
      } else if (fieldName === "text") {
        text = body.toString("utf8");
      }
    }
    pos = nextPos;
  }

  return { text, fileBuffer, mimeType, filename };
}

export async function parseMultipartUpload(req) {
  if (!req.is("multipart/form-data")) {
    return {
      text: req.body?.text || null,
      fileBuffer: null,
      mimeType: null,
      filename: "document.txt",
    };
  }

  const contentType = req.headers["content-type"] || "";
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  }
  const rawBuffer = Buffer.concat(chunks);

  let text = null;
  let fileBuffer = null;
  let mimeType = null;
  let filename = "document.pdf";

  try {
    const formData = await new Response(rawBuffer, {
      headers: { "content-type": contentType },
    }).formData();
    const textField = formData.get("text");
    const fileField = formData.get("file");

    text = typeof textField === "string" ? textField : null;
    if (fileField && typeof fileField.arrayBuffer === "function") {
      fileBuffer = Buffer.from(await fileField.arrayBuffer());
      mimeType = fileField.type || null;
      filename = fileField.name || "document.pdf";
    }
  } catch {
    const fallback = parseMultipartBufferFallback(rawBuffer, contentType);
    text = fallback.text;
    fileBuffer = fallback.fileBuffer;
    mimeType = fallback.mimeType;
    filename = fallback.filename;
  }

  return {
    text,
    fileBuffer,
    mimeType,
    filename,
  };
}
