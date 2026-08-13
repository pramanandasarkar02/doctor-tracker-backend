import { Router } from "express";
import { createPatient, deletePatient, listPatients, updatePatient } from "../controllers/patient.controller.js";
import { validate } from "../middlewares/validate.middleware.js";
import { validatePatient } from "../validators/patient.validator.js";

const router = Router();
router.route("/").get(listPatients).post(validate(validatePatient), createPatient);
router.route("/:id").put(validate(validatePatient), updatePatient).delete(deletePatient);
export default router;
