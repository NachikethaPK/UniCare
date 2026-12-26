import { Router } from "express";
import { getProviders, chatWithAI, testApiKey, analyzeReport } from "../controllers/aiController.js";

const router = Router();

router.get("/providers", getProviders);
router.post("/chat", chatWithAI);
router.post("/test-key", testApiKey);
router.post("/analyze-report", analyzeReport);

export default router;
