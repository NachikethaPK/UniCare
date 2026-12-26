import { Router } from "express";
import {
  getPets,
  createPet,
  deletePet,
  getVaccinations,
  addVaccination,
  getPetRecords,
  createPetRecord,
  deletePetRecord,
  getPetAppointments,
  createPetAppointment,
  updatePetAppointment,
  deletePetAppointment,
  extractDateFromPetReport,
} from "../controllers/petController.js";
import { protect, optionalProtect } from "../middleware/auth.js";

const router = Router();

router.post("/extract-date", optionalProtect, extractDateFromPetReport);

router.use(protect);

router.route("/")
  .get(getPets)
  .post(createPet);

router.route("/vaccinations")
  .get(getVaccinations)
  .post(addVaccination);

router.route("/records")
  .get(getPetRecords)
  .post(createPetRecord);

router.route("/records/:id")
  .delete(deletePetRecord);

router.route("/appointments")
  .get(getPetAppointments)
  .post(createPetAppointment);

router.route("/appointments/:id")
  .put(updatePetAppointment)
  .delete(deletePetAppointment);

router.route("/:id")
  .delete(deletePet);

export default router;
