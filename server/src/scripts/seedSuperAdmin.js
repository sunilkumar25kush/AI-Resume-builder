import mongoose from "mongoose";

import { env } from "../config/env.js";
import { ROLES } from "../constants/index.js";
import User from "../models/User.js";

/**
 * CLI utility to safely grant an admin/super_admin role to an existing verified account:
 *   node --env-file=.env src/scripts/seedSuperAdmin.js --email owner@example.com --role super_admin
 */
async function run() {
  const args = process.argv.slice(2);
  const emailIdx = args.indexOf("--email");
  const roleIdx = args.indexOf("--role");

  const email = (emailIdx >= 0 ? args[emailIdx + 1] : env.SUPER_ADMIN_EMAIL || "").trim().toLowerCase();
  const role = (roleIdx >= 0 ? args[roleIdx + 1] : ROLES.SUPER_ADMIN).trim();

  if (!email) {
    console.error("Usage: node --env-file=.env src/scripts/seedSuperAdmin.js --email <user-email> [--role super_admin|admin|support_admin|content_manager]");
    process.exit(1);
  }
  if (!Object.values(ROLES).includes(role)) {
    console.error(`Invalid role '${role}'. Allowed: ${Object.values(ROLES).join(", ")}`);
    process.exit(1);
  }

  await mongoose.connect(env.MONGO_URI);
  const user = await User.findOneAndUpdate(
    { email },
    { $set: { role, isActive: true, suspendedReason: "", suspendedAt: null } },
    { new: true },
  );

  if (!user) {
    console.error(`User with email '${email}' not found. Register the account first, then rerun this command.`);
    process.exit(1);
  }

  console.log(`Updated ${user.email} -> role='${user.role}', isActive=${user.isActive}`);
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
