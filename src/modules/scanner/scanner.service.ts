import { GithubClient } from '../../clients/github.client';
import { prisma } from '../../db/prisma';
import { EmailService } from '../notifier/email.service';
import { NotFoundError, RateLimitError } from '../../shared/errors/app-error';

export class ScannerService {
  constructor(
    private readonly prismaClient = prisma,
    private readonly githubClient = new GithubClient(),
    private readonly emailService = new EmailService(),
  ) {}

  async run(): Promise<void> {
    console.log('[scanner] Scanner started');

    const repositories = await this.prismaClient.repository.findMany({
      select: {
        id: true,
        fullName: true,
        lastSeenTag: true,
      },
      orderBy: {
        id: 'asc',
      },
    });

    for (const repository of repositories) {
      console.log(`[scanner] Checking repo: ${repository.fullName}`);

      try {
        const latestRelease = await this.githubClient.getLatestRelease(repository.fullName);

        if (!latestRelease) {
          continue;
        }

        if (latestRelease.tagName === repository.lastSeenTag) {
          continue;
        }

        console.log(`[scanner] New release found: ${repository.fullName} - ${latestRelease.tagName}`);

        const subscriptions = await this.prismaClient.subscription.findMany({
          where: {
            repositoryId: repository.id,
          },
          select: {
            email: true,
          },
          orderBy: {
            id: 'asc',
          },
        });

        console.log(`[scanner] Subscribers found: ${subscriptions.length} for ${repository.fullName}`);

        for (const subscription of subscriptions) {
          console.log(`[scanner] Sending email to: ${subscription.email}`);

          try {
            await this.emailService.sendReleaseNotification({
              email: subscription.email,
              repository: repository.fullName,
              tag: latestRelease.tagName,
              releaseName: latestRelease.name,
              releaseUrl: latestRelease.htmlUrl,
            });

            console.log(`[scanner] Email sent: ${subscription.email}`);
          } catch (error: unknown) {
            console.error(`[scanner] Email failed for ${subscription.email}`, error);
          }
        }

        await this.prismaClient.repository.update({
          where: {
            id: repository.id,
          },
          data: {
            lastSeenTag: latestRelease.tagName,
          },
        });
      } catch (error: unknown) {
        if (error instanceof RateLimitError) {
          console.log('[scanner] GitHub rate limit reached. Stopping scanner run.');
          break;
        }

        if (error instanceof NotFoundError) {
          console.log(`[scanner] Repository not found in GitHub, skipping: ${repository.fullName}`);
          continue;
        }

        console.error(`[scanner] Failed to process repository: ${repository.fullName}`, error);
      }
    }

    console.log('[scanner] Scanner finished');
  }
}
