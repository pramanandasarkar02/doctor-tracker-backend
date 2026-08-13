import { createHmac, timingSafeEqual } from "node:crypto";

type TokenPayload = { sub: string; email: string; role: string; exp: number };
const secret = () => process.env.JWT_SECRET || "development-only-secret-change-me";
const encode = (value: string) => Buffer.from(value).toString("base64url");

export function signToken(payload: Omit<TokenPayload, "exp">, expiresIn = 60 * 60 * 24) {
  const header = encode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = encode(JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + expiresIn }));
  const signature = createHmac("sha256", secret()).update(`${header}.${body}`).digest("base64url");
  return `${header}.${body}.${signature}`;
}

export function verifyToken(token: string): TokenPayload {
  const [header, body, signature] = token.split(".");
  if (!header || !body || !signature) throw new Error("Invalid token");
  const expected = createHmac("sha256", secret()).update(`${header}.${body}`).digest();
  const supplied = Buffer.from(signature, "base64url");
  if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) throw new Error("Invalid token");
  const payload = JSON.parse(Buffer.from(body, "base64url").toString()) as TokenPayload;
  if (payload.exp < Date.now() / 1000) throw new Error("Token expired");
  return payload;
}
