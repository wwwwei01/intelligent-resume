import fs from "fs";
import path from "path";
import crypto from "crypto";

const CONFIG_PATH = path.join(process.cwd(), "data", "config.json");

interface AppConfig {
  authTokenHash: string;
  authTokenSalt: string;
  createdAt: string;
}

function generateToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

/** Hash a token using PBKDF2 with the given salt */
function hashToken(token: string, salt: string): string {
  return crypto.pbkdf2Sync(token, salt, 100000, 64, "sha512").toString("hex");
}

export function getConfig(): AppConfig {
  // Ensure data directory exists
  const dataDir = path.dirname(CONFIG_PATH);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  // If config doesn't exist, create it with a new token
  if (!fs.existsSync(CONFIG_PATH)) {
    const token = generateToken();
    const salt = crypto.randomBytes(16).toString("hex");
    const config: AppConfig = {
      authTokenHash: hashToken(token, salt),
      authTokenSalt: salt,
      createdAt: new Date().toISOString(),
    };
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2), "utf-8");
    console.log("===========================================");
    console.log("系统已生成访问 Token:");
    console.log(`   ${token}`);
    console.log("   请妥善保管，登录时需要使用");
    console.log("   (Token 已哈希存储，此为唯一显示机会)");
    console.log("===========================================");
    return config;
  }

  // Read existing config - handle migration from old format
  const raw = fs.readFileSync(CONFIG_PATH, "utf-8");
  const parsed = JSON.parse(raw);

  // Migrate from old plaintext format to hashed format
  if (parsed.authToken && !parsed.authTokenHash) {
    const salt = crypto.randomBytes(16).toString("hex");
    const config: AppConfig = {
      authTokenHash: hashToken(parsed.authToken, salt),
      authTokenSalt: salt,
      createdAt: parsed.createdAt || new Date().toISOString(),
    };
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2), "utf-8");
    console.log("===========================================");
    console.log("Token 已从明文格式迁移为哈希存储");
    console.log("===========================================");
    return config;
  }

  return parsed as AppConfig;
}

/**
 * Verify a token using constant-time comparison.
 * Uses PBKDF2 hashing to avoid timing attacks.
 */
export function verifyToken(token: string): boolean {
  if (!token || typeof token !== "string") return false;

  const config = getConfig();
  const salt = config.authTokenSalt;

  if (!salt || !config.authTokenHash) return false;

  const computedHash = hashToken(token, salt);

  // Use timing-safe comparison to prevent timing attacks
  try {
    return crypto.timingSafeEqual(
      Buffer.from(computedHash, "hex"),
      Buffer.from(config.authTokenHash, "hex")
    );
  } catch {
    return false;
  }
}
