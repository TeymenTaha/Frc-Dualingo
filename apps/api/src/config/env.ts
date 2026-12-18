import { z } from 'zod';

/** Docker Compose passes unset optional variables as empty strings: treat those as unset. */
const optionalText = (schema: z.ZodString) => z.preprocess((value) => (value === '' ? undefined : value), schema.optional());

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_HOST: z.string().min(1).default('127.0.0.1'),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  /** Origin of the web app; state-changing requests from any other origin are rejected. */
  WEB_ORIGIN: z.url().default('http://localhost:5173'),
  /** Fastify `trustProxy` value: which proxies may set X-Forwarded-For (used for rate limiting). */
  TRUST_PROXY: z.string().min(1).default('loopback'),
  SESSION_TTL_DAYS: z.coerce.number().int().min(1).max(365).default(30),
  /** Built web app (apps/web/dist) to serve from the API's origin; unset in development (Vite serves it). */
  WEB_DIST_DIR: z.string().min(1).optional(),
  /** Content folder; its media/ files are served under /media/. Defaults to the repository's content/. */
  CONTENT_DIR: z.string().min(1).optional(),
  /** SMTP server for password reset e-mails; the feature is off when SMTP_HOST is unset. */
  SMTP_HOST: optionalText(z.string().min(1)),
  /** 465 uses TLS from the start; other ports (587) must upgrade with STARTTLS. */
  SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(587),
  SMTP_USER: optionalText(z.string().min(1)),
  SMTP_PASSWORD: optionalText(z.string().min(1)),
  /** Sender, e.g. `FRC Learn <no-reply@learn.example.org>`. */
  SMTP_FROM: optionalText(z.string().min(3)),
});

export type Env = z.infer<typeof envSchema>;

/** Parses and validates environment variables; throws with a readable message on invalid config. */
export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const result = envSchema
    .refine((env) => !env.SMTP_HOST || env.SMTP_FROM, {
      message: 'SMTP_FROM is required when SMTP_HOST is set',
      path: ['SMTP_FROM'],
    })
    .safeParse(source);
  if (!result.success) {
    throw new Error(`Invalid environment configuration:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}
