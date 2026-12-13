import { existsSync } from "node:fs";
if (existsSync(".env")) process.loadEnvFile(".env");
export const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/relay";
export const port = Number(process.env.PORT || 4300);
