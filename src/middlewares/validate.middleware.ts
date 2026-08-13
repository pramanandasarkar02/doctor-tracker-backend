import type { NextFunction, Request, Response } from "express";

export type Validator = (body: any) => string[];
export const validate = (validator: Validator) => (req: Request, res: Response, next: NextFunction) => {
  const errors = validator(req.body);
  if (errors.length) return res.status(400).json({ success: false, message: "Validation failed", errors });
  next();
};
