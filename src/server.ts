import "dotenv/config";
import app from "./app.js";
import { connectDatabase } from "./config/database.js";
import { User } from "./models/User.js";
import { hash } from "bcryptjs";

const PORT = process.env.PORT || 8080;

await connectDatabase();
const email = (process.env.ADMIN_EMAIL || "admin@doctortracker.com").toLowerCase();
if (!(await User.exists({ email }))) {
  await User.create({ name: process.env.ADMIN_NAME || "System Administrator", email, passwordHash: await hash(process.env.ADMIN_PASSWORD || "Admin123!", 12), role: "admin" });
  console.log(`Created initial admin: ${email}`);
}

const server = app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));

export default server;
