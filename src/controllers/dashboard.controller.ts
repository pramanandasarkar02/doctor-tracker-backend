import type { Request, Response } from "express";
import { Doctor } from "../models/Doctor.js";
import { Patient } from "../models/Patient.js";

export async function dashboard(req: Request, res: Response) {
  const since = new Date();
  since.setDate(since.getDate() - 29);
  since.setHours(0, 0, 0, 0);
  const [totalDoctors, totalPatients, patientsPerDoctor, patientTrend, conditions] = await Promise.all([
    Doctor.countDocuments(), Patient.countDocuments(),
    Doctor.aggregate([{ $lookup: { from: "patients", localField: "_id", foreignField: "doctorId", as: "patients" } }, { $project: { name: 1, specialization: 1, count: { $size: "$patients" } } }, { $sort: { count: -1 } }, { $limit: 8 }]),
    Patient.aggregate([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
    Patient.aggregate([{ $group: { _id: "$condition", count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $limit: 6 }]),
  ]);
  res.json({ success: true, data: { totalDoctors, totalPatients, patientsPerDoctor, patientTrend, conditions } });
}
