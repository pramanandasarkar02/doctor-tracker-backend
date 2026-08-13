

export function validateLogin(body: any) {
  const errors: string[] = [];
  if (!body.email || !/^\S+@\S+\.\S+$/.test(body.email)) errors.push("A valid email is required");
  if (!body.password || body.password.length < 8) errors.push("Password must be at least 8 characters");
  return errors;
}
