export function validateDoctor(body: any) {
  const errors: string[] = [];
  for (const field of ["name", "specialization", "hospital", "phone"])
    if (!body[field]?.trim()) errors.push(`${field} is required`);
  if (!body.email || !/^\S+@\S+\.\S+$/.test(body.email)) errors.push("A valid email is required");
  return errors;
}
