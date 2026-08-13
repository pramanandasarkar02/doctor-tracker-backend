import { Schema, model } from "mongoose";

const DoctorSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, index: true },
    specialization: { type: String, required: true, trim: true, index: true },
    hospital: { type: String, required: true, trim: true, index: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  },
  { timestamps: true },
);

DoctorSchema.index({ name: "text", specialization: "text", hospital: "text", email: "text" });

export const Doctor = model("Doctor", DoctorSchema);
