




import type { Request, Response } from "express";
import { User } from "../models/User.js";
import { signToken } from "../utils/jwt.js";
import { compare } from "bcryptjs";

export async function login(req: Request, res: Response) {
  const email = req.body.email.toLowerCase().trim();
  const user = await User.findOne({ email }).select("+passwordHash");
  if (!user || !(await compare(req.body.password, user.passwordHash))) {
    return res.status(401).json({ success: false, message: "Invalid email or password" });
  }
  const token = signToken({ sub: user.id, email: user.email, role: user.role });
  return res.json({ success: true, token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
}

export async function me(req: any, res: Response) {
  const user = await User.findById(req.user.id);
  if (!user) return res.status(404).json({ success: false, message: "User not found" });
  return res.json({ success: true, user });
}
