import { Router } from "express";
import { login, register, validateEmail, updatePassword } from "../controllers/authController.js";
import { protect } from "../middleware/auth.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.post("/validate-email", validateEmail);
router.put("/password", protect, updatePassword);

export default router;
