// Usage: npm run hash-password -- "your long password"
// Prints a bcrypt hash for ADMIN_PASSWORD_HASH. The password itself is never stored.
import bcrypt from "bcryptjs";
const pw = process.argv[2];
if (!pw || pw.length < 12) {
  console.error("Provide a password of at least 12 characters: npm run hash-password -- \"...\"");
  process.exit(1);
}
const hash = await bcrypt.hash(pw, 12);
// base64-wrapped so "$" characters are not mangled by .env variable expansion
console.log(`ADMIN_PASSWORD_HASH=b64:${Buffer.from(hash).toString("base64")}`);
