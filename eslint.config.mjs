import { FlatCompat } from "@eslint/eslintrc";
import { fileURLToPath } from "node:url";
import path from "node:path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const compat = new FlatCompat({ baseDirectory: __dirname });

const config = [...compat.extends("next/core-web-vitals", "next/typescript")];
config.push({ ignores: [".next/**", "dist/**", "node_modules/**", "electron/**", "scripts/**", "next-env.d.ts"] });

export default config;
