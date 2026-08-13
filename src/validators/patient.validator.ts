export function validatePatient(body: any) {
  const errors: string[] = [];
  if (!body.name?.trim()) errors.push("name is required");
  if (!Number.isInteger(Number(body.age)) || Number(body.age) < 0 || Number(body.age) > 130) errors.push("age must be between 0 and 130");
  if (!["Male", "Female", "Other"].includes(body.gender)) errors.push("gender is invalid");
  if (!body.condition?.trim()) errors.push("condition is required");
  if (!body.phone?.trim()) errors.push("phone is required");
  if (!body.doctorId) errors.push("doctorId is required");
  return errors;
}
