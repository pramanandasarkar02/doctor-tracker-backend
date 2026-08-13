import type { Request, Response } from "express";
import { Doctor } from "../models/Doctor.js";
import { Patient } from "../models/Patient.js";
import { pageMeta, pagination } from "../utils/pagination.js";

const filters = (query: any) => {
  const filter: any = {};
  if (query.search) filter.$text = { $search: query.search };
  if (query.specialization) filter.specialization = query.specialization;
  if (query.hospital) filter.hospital = query.hospital;
  if (query.from || query.to) filter.createdAt = { ...(query.from && { $gte: new Date(query.from) }), ...(query.to && { $lte: new Date(`${query.to}T23:59:59.999Z`) }) };
  return filter;
};

export async function listDoctors(req: Request, res: Response) {
  const { page, limit, skip } = pagination(req.query);
  const filter = filters(req.query);
  const [data, total] = await Promise.all([
    Doctor.aggregate([{ $match: filter }, { $sort: { createdAt: -1 } }, { $skip: skip }, { $limit: limit }, { $lookup: { from: "patients", localField: "_id", foreignField: "doctorId", as: "patients" } }, { $addFields: { patientCount: { $size: "$patients" } } }, { $project: { patients: 0 } }]),
    Doctor.countDocuments(filter),
  ]);
  res.json({ success: true, data, meta: pageMeta(total, page, limit) });
}

export async function createDoctor(req: Request, res: Response) {
  const doctor = await Doctor.create(req.body);
  res.status(201).json({ success: true, data: doctor });
}

export async function getDoctor(req: Request, res: Response) {
  const id = String(req.params.id);
  const [doctor, patients] = await Promise.all([Doctor.findById(id), Patient.find({ doctorId: id }).sort({ createdAt: -1 })]);
  if (!doctor) return res.status(404).json({ success: false, message: "Doctor not found" });
  res.json({ success: true, data: { ...doctor.toObject(), patients } });
}

export async function deleteDoctor(req: Request, res: Response) {
  const doctor = await Doctor.findByIdAndDelete(String(req.params.id));
  if (!doctor) return res.status(404).json({ success: false, message: "Doctor not found" });
  await Patient.deleteMany({ doctorId: doctor._id });
  res.json({ success: true, message: "Doctor and associated patients deleted" });
}
