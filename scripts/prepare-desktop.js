const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const server = path.join(root, ".next", "standalone", "server.js");
if (!fs.existsSync(server)) {
  throw new Error("Missing .next/standalone/server.js. Run npm run build first.");
}

fs.mkdirSync(path.join(root, "build"), { recursive: true });
console.log("Desktop Next.js standalone backend is ready.");
