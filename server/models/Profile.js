import mongoose from "mongoose";

const profileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    phone: { type: String, default: "" },
    dob: { type: String, default: "" },
    gender: { type: String, default: "" },
    bloodGroup: { type: String, default: "O+" },
    address: { type: String, default: "" },
    city: { type: String, default: "" },
    allergies: { type: String, default: "" },
    emergencyNotes: { type: String, default: "" },
    family: { type: [mongoose.Schema.Types.Mixed], default: [] },
    contacts: { type: [mongoose.Schema.Types.Mixed], default: [] },
    notifications: {
      email: { type: Boolean, default: true },
      sms: { type: Boolean, default: false },
      push: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

export default mongoose.model("Profile", profileSchema);
