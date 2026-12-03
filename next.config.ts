import type { NextConfig } from "next";
const config: NextConfig = {
  serverExternalPackages: ["better-sqlite3", "unzipper", "fit-file-parser"],
  devIndicators: false,
};
export default config;
