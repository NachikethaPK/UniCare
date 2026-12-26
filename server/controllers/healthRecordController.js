import HealthRecord from "../models/HealthRecord.js";
import { extractClinicalDateFromFileOrText, parseMultipartUpload } from "../utils/dateExtractor.js";

export const getRecords = async (req, res) => {
  try {
    const { category, sort_order = "desc" } = req.query;
    const filter = { user: req.user.id };
    if (category) filter.category = category;

    const sortDir = sort_order === "asc" ? 1 : -1;
    const records = await HealthRecord.find(filter).sort({ date: sortDir, createdAt: -1 });
    res.json(records);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const extractDateFromReport = async (req, res) => {
  try {
    const { text, fileBuffer, mimeType, filename } = await parseMultipartUpload(req);
    const result = await extractClinicalDateFromFileOrText({
      fileBuffer,
      mimeType,
      filename,
      text,
    });
    res.json(result);
  } catch (error) {
    res.status(500).json({
      date: new Date().toISOString().slice(0, 10),
      method: "fallback_today",
      confidence: "low",
      message: error.message,
    });
  }
};

export const createRecord = async (req, res) => {
  try {
    const payload = { ...req.body, user: req.user.id };
    if (!payload.date || !String(payload.date).trim()) {
      payload.date = new Date().toISOString().slice(0, 10);
    }
    const record = await HealthRecord.create(payload);
    res.status(201).json(record);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const deleteRecord = async (req, res) => {
  try {
    const result = await HealthRecord.deleteOne({ _id: req.params.id, user: req.user.id });
    if (result.deletedCount === 0) return res.status(404).json({ message: "Record not found" });
    res.status(204).end();
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
