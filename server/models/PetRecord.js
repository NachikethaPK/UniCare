import mongoose from "mongoose";

const petRecordSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    pet: { type: mongoose.Schema.Types.ObjectId, ref: "Pet", required: true },
    title: { type: String, required: true },
    category: { type: String, default: "Medical Documents" },
    date: { type: String, required: true },
    veterinarian: { type: String, default: "" },
    tags: { type: [String], default: [] },
    fileName: { type: String, default: "" },
    fileUrl: { type: String, default: "#" },
    fileType: { type: String, default: "application/pdf" },
    summary: { type: String, default: "" },
  },
  { timestamps: true }
);

export default mongoose.model("PetRecord", petRecordSchema);
