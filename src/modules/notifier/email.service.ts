import nodemailer, { type Transporter } from 'nodemailer';

import { AppError, BadRequestError } from '../../shared/errors/app-error';

export type SendReleaseNotificationInput = {
  email: string;
  repository: string;
  tag: string;
  releaseName: string;
  releaseUrl: string;
};

export class EmailService {
  private readonly transporter: Transporter;
  private readonly from: string;

  constructor() {
    const host = this.getRequiredEnv('EMAIL_HOST');
    const port = this.parsePort(this.getRequiredEnv('EMAIL_PORT'));
    const user = this.getRequiredEnv('EMAIL_USER');
    const pass = this.getRequiredEnv('EMAIL_PASS');

    this.from = this.getRequiredEnv('EMAIL_FROM');
    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: {
        user,
        pass,
      },
    });
  }

  async sendReleaseNotification({
    email,
    repository,
    tag,
    releaseName,
    releaseUrl,
  }: SendReleaseNotificationInput): Promise<void> {
    const recipient = email.trim().toLowerCase();

    if (!recipient || !recipient.includes('@')) {
      throw new BadRequestError('Invalid email format');
    }

    try {
      await this.transporter.sendMail({
        from: this.from,
        to: recipient,
        subject: `New release in ${repository}: ${tag}`,
        text: [
          `Repository: ${repository}`,
          `Release: ${releaseName}`,
          `Tag: ${tag}`,
          '',
          'View release:',
          releaseUrl,
        ].join('\n'),
      });
    } catch (error: unknown) {
      throw new AppError('Failed to send release notification email', 500);
    }
  }

  async verifyConnection(): Promise<void> {
    try {
      await this.transporter.verify();
    } catch (error: unknown) {
      throw new AppError('Failed to verify email transport connection', 500);
    }
  }

  private getRequiredEnv(name: string): string {
    const value = process.env[name]?.trim();

    if (!value) {
      throw new AppError(`Missing required environment variable: ${name}`, 500);
    }

    return value;
  }

  private parsePort(value: string): number {
    const port = Number(value);

    if (!Number.isInteger(port) || port <= 0) {
      throw new AppError('Invalid EMAIL_PORT value. Expected a positive integer.', 500);
    }

    return port;
  }
}
