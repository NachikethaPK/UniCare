import { Router } from "express";
import {
  getRecords,
  createRecord,
  deleteRecord,
  extractDateFromReport,
} from "../controllers/healthRecordController.js";
import { protect, optionalProtect } from "../middleware/auth.js";

const router = Router();

router.post("/extract-date", optionalProtect, extractDateFromReport);

router.use(protect);

router.route("/")
  .get(getRecords)
  .post(createRecord);

router.route("/:id")
  .delete(deleteRecord);

export default router;
