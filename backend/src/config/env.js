import dotenv from 'dotenv';
import path from 'path';
import { existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Chỉ dùng root .env làm fallback khi backend/.env không tồn tại, tránh trộn cấu hình DB cũ.
const backendEnvPath = path.resolve(__dirname, '../../.env');
const rootEnvPath = path.resolve(__dirname, '../../../.env');
dotenv.config({ path: existsSync(backendEnvPath) ? backendEnvPath : rootEnvPath });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  API_PREFIX: z.string().default('/api/v1'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),

  // SQL Server is the only application database; PostgreSQL URLs are not used.
  DB_HOST: z.string().optional().default('localhost'),
  DB_SERVER: z.string().optional(), // tương thích ngược nếu đặt DB_SERVER
  DB_PORT: z.coerce.number().int().positive().default(1433),
  DB_NAME: z.string().default('PTUD_LHU'),
  DB_USER: z.string().default('ptud_lhu_app'),
  DB_PASSWORD: z.string().optional().default(''),
  DB_ENCRYPT: z.preprocess((val) => val === 'true' || val === true || val === '1', z.boolean()).default(true),
  DB_TRUST_SERVER_CERTIFICATE: z.preprocess((val) => val === 'true' || val === true || val === '1', z.boolean()).default(false),
  DB_REQUEST_TIMEOUT: z.coerce.number().int().positive().default(30000),
  DB_CONNECTION_TIMEOUT: z.coerce.number().int().default(15000),

  // Pool
  DB_POOL_MIN: z.coerce.number().int().min(0).default(2),
  DB_POOL_MAX: z.coerce.number().int().min(1).default(10),

  // JWT
  JWT_ACCESS_SECRET: z.string().min(16).default('ptud_lhu_super_secret_access_key_2026_dev_only'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('2h'),

  // Cấu hình Cookie & CORS cho triển khai Web/Demo
  COOKIE_SECURE: z.preprocess((val) => val === 'true' || val === true || val === '1', z.boolean()).optional(),
  COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).optional(),
  COOKIE_DOMAIN: z.string().optional(),

  RESET_EMAIL_API_KEY: z.string().default(''),
  RESET_EMAIL_FROM: z.string().default(''),
  SMTP_HOST: z.string().trim().default('smtp.gmail.com'),
  SMTP_PORT: z.coerce.number().int().positive().default(465),
  SMTP_SECURE: z.preprocess((val) => val === 'true' || val === true || val === '1', z.boolean()).default(true),
  SMTP_USER: z.string().trim().default(''),
  SMTP_PASS: z.string().trim().default(''),
  SMTP_FROM: z.string().trim().default(''),
  APP_PUBLIC_URL: z.string().default(''),

  // Storage
  STORAGE_DIR: z.string().optional(),
  MAX_FILE_SIZE_BYTES: z.coerce.number().int().default(10485760),

  // AI Provider Adapter (DeepSeek primary, legacy providers kept as fallback)
  DEEPSEEK_API_KEY: z.string().trim().default(''),
  DEEPSEEK_BASE_URL: z.string().trim().default('https://api.deepseek.com').refine((value) => {
    if (!value) return true;
    try {
      const url = new URL(value);
      return url.protocol === 'https:' && !url.username && !url.password && !url.search && !url.hash;
    } catch { return false; }
  }, 'DEEPSEEK_BASE_URL phải là URL HTTPS, không chứa credentials/query/fragment'),
  DEEPSEEK_MODEL: z.string().trim().default('deepseek-flash'),
  AI_POOL_URL: z.string().trim().default('').refine((value) => {
    if (!value) return true;
    try {
      const url = new URL(value);
      return url.protocol === 'https:' && !url.username && !url.password && !url.search && !url.hash;
    } catch { return false; }
  }, 'AI_POOL_URL phải là URL HTTPS, không chứa credentials/query/fragment'),
  AI_POOL_TOKEN: z.string().trim().default(''),
  AI_POOL_MODE: z.enum(['auto', 'groq', 'openrouter']).default('auto'),
  AI_PROVIDER: z.enum(['deepseek', 'groq', 'openrouter']).default('deepseek'),
  GROQ_API_KEY: z.string().optional(),
  GROQ_MODEL: z.string().default('llama-3.1-8b-instant'),
  GROQ_VISION_MODEL: z.string().default('llama-3.2-11b-vision-preview'),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().default('gemini-1.5-flash'),
  OPENROUTER_API_KEY: z.string().optional(),
  OPENROUTER_MODEL: z.string().default('meta-llama/llama-3.2-3b-instruct:free'),
  AI_TIMEOUT_MS: z.coerce.number().int().min(1000).default(45000),
});

let parsedConfig;
try {
  parsedConfig = envSchema.parse(process.env);
} catch (error) {
  if (error instanceof z.ZodError) {
    console.error('❌ LỖI CẤU HÌNH BIẾN MÔI TRƯỜNG (.env invalid):');
    error.errors.forEach((err) => {
      console.error(`  - Biến [${err.path.join('.')}]: ${err.message}`);
    });
    process.exit(1);
  }
  throw error;
}

// Chuẩn hóa DB_HOST từ DB_SERVER nếu có
if (!process.env.DB_HOST && parsedConfig.DB_SERVER) {
  parsedConfig.DB_HOST = parsedConfig.DB_SERVER;
}

export const config = Object.freeze(parsedConfig);
export default config;
