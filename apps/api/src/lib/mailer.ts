import type { FastifyBaseLogger } from 'fastify';
import nodemailer, { type Transporter } from 'nodemailer';
import type { Env } from '../config/env.ts';

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
}

/** Sends transactional e-mail (currently only password reset links). */
export interface Mailer {
  send(message: MailMessage): Promise<void>;
}

class SmtpMailer implements Mailer {
  private readonly transport: Transporter;
  private readonly from: string;

  constructor(env: Env & { SMTP_HOST: string; SMTP_FROM: string }) {
    this.from = env.SMTP_FROM;
    this.transport = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      // Never send credentials or reset links over an unencrypted connection.
      requireTLS: env.SMTP_PORT !== 465,
      ...(env.SMTP_USER && env.SMTP_PASSWORD ? { auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD } } : {}),
    });
  }

  async send(message: MailMessage): Promise<void> {
    await this.transport.sendMail({ from: this.from, ...message });
  }
}

/** Development without SMTP: the message (with the link) goes to the server log instead. */
class LogMailer implements Mailer {
  private readonly log: FastifyBaseLogger;

  constructor(log: FastifyBaseLogger) {
    this.log = log;
  }

  async send(message: MailMessage): Promise<void> {
    this.log.info({ mail: message }, 'e-mail (development: not sent, SMTP_HOST is unset)');
  }
}

/**
 * The SMTP mailer when SMTP_HOST is set; in development without SMTP a mailer that logs; otherwise
 * null, which turns password reset off.
 */
export function createMailer(env: Env, log: FastifyBaseLogger): Mailer | null {
  if (env.SMTP_HOST && env.SMTP_FROM)
    return new SmtpMailer({ ...env, SMTP_HOST: env.SMTP_HOST, SMTP_FROM: env.SMTP_FROM });
  if (env.NODE_ENV === 'development') return new LogMailer(log);
  return null;
}
