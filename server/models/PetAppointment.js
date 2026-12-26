import mongoose from "mongoose";

const petAppointmentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    pet: { type: mongoose.Schema.Types.ObjectId, ref: "Pet", required: true },
    veterinarian: { type: String, required: true },
    date: { type: String, required: true },
    time: { type: String, required: true },
    reason: { type: String, default: "Routine Checkup" },
    reminderEnabled: { type: Boolean, default: true },
    reminderTime: { type: String, default: "1 day before" },
  },
  { timestamps: true }
);

export default mongoose.model("PetAppointment", petAppointmentSchema);
