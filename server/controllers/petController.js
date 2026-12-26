import Pet from "../models/Pet.js";
import PetVaccination from "../models/PetVaccination.js";
import PetRecord from "../models/PetRecord.js";
import PetAppointment from "../models/PetAppointment.js";
import { extractClinicalDateFromFileOrText, parseMultipartUpload } from "../utils/dateExtractor.js";

export const getPets = async (req, res) => {
  try {
    const pets = await Pet.find({ user: req.user.id });
    res.json(pets);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createPet = async (req, res) => {
  try {
    const pet = await Pet.create({ ...req.body, user: req.user.id });
    res.status(201).json(pet);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const deletePet = async (req, res) => {
  try {
    const result = await Pet.deleteOne({ _id: req.params.id, user: req.user.id });
    if (result.deletedCount === 0) {
      return res.status(404).json({ message: "Pet not found" });
    }
    await Promise.all([
      PetVaccination.deleteMany({ pet: req.params.id }),
      PetRecord.deleteMany({ pet: req.params.id, user: req.user.id }),
      PetAppointment.deleteMany({ pet: req.params.id, user: req.user.id }),
    ]);
    res.status(204).end();
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getVaccinations = async (req, res) => {
  try {
    const { petId } = req.query;
    const filter = {};
    if (petId) {
      const pet = await Pet.findOne({ _id: petId, user: req.user.id });
      if (!pet) return res.json([]);
      filter.pet = petId;
    } else {
      const pets = await Pet.find({ user: req.user.id }).select("_id");
      filter.pet = { $in: pets.map((p) => p._id) };
    }

    const vaccinations = await PetVaccination.find(filter).sort({ date: -1 });
    res.json(vaccinations);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const addVaccination = async (req, res) => {
  try {
    const petId = req.body.pet || req.body.petId;
    const pet = await Pet.findOne({ _id: petId, user: req.user.id });
    if (!pet) return res.status(404).json({ message: "Pet not found or unauthorized" });

    const vaccination = await PetVaccination.create({ ...req.body, pet: pet._id });
    res.status(201).json(vaccination);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const getPetRecords = async (req, res) => {
  try {
    const { petId, category, sort_order = "desc" } = req.query;
    const filter = { user: req.user.id };
    if (petId) filter.pet = petId;
    if (category) filter.category = category;

    const sortDir = sort_order === "asc" ? 1 : -1;
    const records = await PetRecord.find(filter).sort({ date: sortDir, createdAt: -1 });
    res.json(records);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createPetRecord = async (req, res) => {
  try {
    const petId = req.body.pet || req.body.petId;
    const pet = await Pet.findOne({ _id: petId, user: req.user.id });
    if (!pet) return res.status(404).json({ message: "Pet not found or unauthorized" });

    const payload = {
      ...req.body,
      user: req.user.id,
      pet: pet._id,
      date: req.body.date && String(req.body.date).trim() ? req.body.date : new Date().toISOString().slice(0, 10),
    };
    const record = await PetRecord.create(payload);
    res.status(201).json(record);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const deletePetRecord = async (req, res) => {
  try {
    const result = await PetRecord.deleteOne({ _id: req.params.id, user: req.user.id });
    if (result.deletedCount === 0) return res.status(404).json({ message: "Record not found" });
    res.status(204).end();
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getPetAppointments = async (req, res) => {
  try {
    const { petId } = req.query;
    const filter = { user: req.user.id };
    if (petId) filter.pet = petId;

    const appointments = await PetAppointment.find(filter).sort({ date: 1, createdAt: -1 });
    res.json(appointments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createPetAppointment = async (req, res) => {
  try {
    const petId = req.body.pet || req.body.petId;
    const pet = await Pet.findOne({ _id: petId, user: req.user.id });
    if (!pet) return res.status(404).json({ message: "Pet not found or unauthorized" });

    const appointment = await PetAppointment.create({
      ...req.body,
      user: req.user.id,
      pet: pet._id,
    });
    res.status(201).json(appointment);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const updatePetAppointment = async (req, res) => {
  try {
    const appointment = await PetAppointment.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      req.body,
      { new: true }
    );
    if (!appointment) return res.status(404).json({ message: "Appointment not found" });
    res.json(appointment);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const deletePetAppointment = async (req, res) => {
  try {
    const result = await PetAppointment.deleteOne({ _id: req.params.id, user: req.user.id });
    if (result.deletedCount === 0) return res.status(404).json({ message: "Appointment not found" });
    res.status(204).end();
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const extractDateFromPetReport = async (req, res) => {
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
      category: "Medical Documents",
      tags: ["Medical Document"],
      method: "fallback_today",
      confidence: "low",
      message: error.message,
    });
  }
};
