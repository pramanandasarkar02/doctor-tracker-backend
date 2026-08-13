import { Router } from "express";
import { createDoctor, deleteDoctor, getDoctor, listDoctors } from "../controllers/doctor.controller.js";
import { validate } from "../middlewares/validate.middleware.js";
import { validateDoctor } from "../validators/doctor.validator.js";

const router = Router();
router.route("/").get(listDoctors).post(validate(validateDoctor), createDoctor);
router.route("/:id").get(getDoctor).delete(deleteDoctor);
export default router;
