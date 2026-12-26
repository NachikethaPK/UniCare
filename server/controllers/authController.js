import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { validateEmailLegitimacy } from "../utils/emailValidator.js";

const token = (id, role = "patient") =>
  jwt.sign({ id, role }, process.env.JWT_SECRET || "default_secret", { expiresIn: "7d" });

export const validateEmail = async (req, res) => {
  const { email } = req.body;
  const result = await validateEmailLegitimacy(email);
  res.json(result);
};

export const register = async (req, res) => {
  const { name, email, password, role = "patient", hospitalDetails, doctorDetails } = req.body;
  const cleanEmail = email?.trim().toLowerCase();

  if (!name || !cleanEmail || !password) {
    return res.status(400).json({ message: "Name, email, and password are required." });
  }

  // Validate email legitimacy (syntax, disposable filter, and DNS MX record)
  const emailValidation = await validateEmailLegitimacy(cleanEmail);
  if (!emailValidation.valid) {
    return res.status(400).json({
      message: emailValidation.reason,
      details: emailValidation.details,
    });
  }

  if (await User.findOne({ email: cleanEmail })) {
    return res.status(409).json({ message: "Email already registered" });
  }

  const hashedPassword = await bcrypt.hash(password, 12);
  const user = await User.create({
    name,
    email: cleanEmail,
    password: hashedPassword,
    role: role || "patient",
    hospitalDetails: role === "hospital" ? hospitalDetails : undefined,
    doctorDetails: role === "doctor" ? doctorDetails : undefined,
  });

  res.status(201).json({
    token: token(user.id, user.role),
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      hospitalDetails: user.hospitalDetails,
      doctorDetails: user.doctorDetails,
    },
  });
};

export const login = async (req, res) => {
  const cleanEmail = req.body.email?.trim().toLowerCase();
  if (!cleanEmail || !req.body.password) {
    return res.status(400).json({ message: "Email and password are required." });
  }

  const user = await User.findOne({ email: cleanEmail });
  if (!user || !(await bcrypt.compare(req.body.password, user.password))) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  res.json({
    token: token(user.id, user.role),
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role || "patient",
      hospitalDetails: user.hospitalDetails,
      doctorDetails: user.doctorDetails,
    },
  });
};

export const updatePassword = async (req, res) => {
  try {
    const { newPassword } = req.body;
    if (!newPassword || typeof newPassword !== "string" || newPassword.trim().length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters long." });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    user.password = await bcrypt.hash(newPassword.trim(), 12);
    await user.save();

    res.json({ success: true, message: "Password updated successfully!" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
