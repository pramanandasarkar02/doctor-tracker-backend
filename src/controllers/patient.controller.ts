import type { Request, Response } from "express";
import { Doctor } from "../models/Doctor.js";
import { Patient } from "../models/Patient.js";
import { pageMeta, pagination } from "../utils/pagination.js";

const filters = (query: any) => {
  const filter: any = {};
  if (query.search) filter.$text = { $search: query.search };
  if (query.condition) filter.condition = query.condition;
  if (query.doctorId) filter.doctorId = query.doctorId;
  if (query.gender) filter.gender = query.gender;
  if (query.from || query.to) filter.createdAt = { ...(query.from && { $gte: new Date(query.from) }), ...(query.to && { $lte: new Date(`${query.to}T23:59:59.999Z`) }) };
  return filter;
};

export async function listPatients(req: Request, res: Response) {
  const { page, limit, skip } = pagination(req.query);
  const filter = filters(req.query);
  const [data, total] = await Promise.all([
    Patient.find(filter).populate("doctorId", "name specialization").sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Patient.countDocuments(filter),
  ]);
  res.json({ success: true, data, meta: pageMeta(total, page, limit) });
}

export async function createPatient(req: Request, res: Response) {
  if (!(await Doctor.exists({ _id: req.body.doctorId }))) return res.status(404).json({ success: false, message: "Doctor not found" });
  const patient = await Patient.create({ ...req.body, age: Number(req.body.age) });
  res.status(201).json({ success: true, data: patient });
}

export async function updatePatient(req: Request, res: Response) {
  const patient = await Patient.findByIdAndUpdate(String(req.params.id), { ...req.body, age: Number(req.body.age) }, { new: true, runValidators: true });
  if (!patient) return res.status(404).json({ success: false, message: "Patient not found" });
  res.json({ success: true, data: patient });
}

export async function deletePatient(req: Request, res: Response) {
  const patient = await Patient.findByIdAndDelete(String(req.params.id));
  if (!patient) return res.status(404).json({ success: false, message: "Patient not found" });
  res.json({ success: true, message: "Patient deleted" });
}
