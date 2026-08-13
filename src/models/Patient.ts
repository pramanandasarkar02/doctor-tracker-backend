import { Schema, model } from "mongoose";

const PatientSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, index: true },
    age: { type: Number, required: true, min: 0, max: 130 },
    gender: { type: String, required: true, enum: ["Male", "Female", "Other"] },
    condition: { type: String, required: true, trim: true, index: true },
    phone: { type: String, required: true, trim: true },
    doctorId: { type: Schema.Types.ObjectId, ref: "Doctor", required: true, index: true },
  },
  { timestamps: true },
);

PatientSchema.index({ name: "text", condition: "text", phone: "text" });

export const Patient = model("Patient", PatientSchema);
