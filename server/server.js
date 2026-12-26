import "dotenv/config";
import cors from "cors";
import express from "express";
import { connectDB } from "./config/db.js";
import { seedDemoData } from "./utils/seedDemoData.js";
import authRoutes from "./routes/authRoutes.js";
import appointmentRoutes from "./routes/appointmentRoutes.js";
import profileRoutes from "./routes/profileRoutes.js";
import bloodDonationRoutes from "./routes/bloodDonationRoutes.js";
import healthRecordRoutes from "./routes/healthRecordRoutes.js";
import petRoutes from "./routes/petRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import patientHistoryRoutes from "./routes/patientHistoryRoutes.js";
import hospitalDoctorRoutes from "./routes/hospitalDoctorRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";

const app = express();
app.use(cors());
app.use(express.json({ limit: "25mb" }));
app.use(express.urlencoded({ extended: true, limit: "25mb" }));

app.get("/api/health", (_, res) => res.json({ status: "ok" }));
app.use("/api/auth", authRoutes);
app.use("/api/appointments", appointmentRoutes);
app.use("/api/patient-history", patientHistoryRoutes);
app.use("/api/hospital-doctors", hospitalDoctorRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/blood", bloodDonationRoutes);
app.use("/api/records", healthRecordRoutes);
app.use("/api/pets", petRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/ai", aiRoutes);

app.use((err, _, res, __) => res.status(500).json({ message: err.message || "Server error" }));

connectDB()
  .then(async () => {
    await seedDemoData();
    app.listen(process.env.PORT || 5000, () => console.log("API running"));
  })
  .catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
