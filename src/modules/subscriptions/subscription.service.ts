import { type Prisma, type Repository, type Subscription } from '@prisma/client';

import { GithubClient } from '../../clients/github.client';
import { prisma } from '../../db/prisma';
import { AppError, BadRequestError, ConflictError, NotFoundError, RateLimitError } from '../../shared/errors/app-error';

const REPOSITORY_FULL_NAME_PATTERN = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

type PrismaErrorWithCode = {
  code?: string;
};

export type CreateSubscriptionInput = {
  email: string;
  repository: string;
};

export type GetSubscriptionsInput = {
  email?: string;
  repository?: string;
  limit?: number;
  offset?: number;
  sortBy: 'createdAt' | 'email' | 'repository';
  order: 'asc' | 'desc';
};

export type SubscriptionWithRepository = Subscription & {
  repository: Repository;
};

export type GetSubscriptionsResult = {
  items: SubscriptionWithRepository[];
  total: number;
};

export class SubscriptionService {
  constructor(
    private readonly prismaClient = prisma,
    private readonly githubClient = new GithubClient(),
  ) {}

  async createSubscription({ email, repository }: CreateSubscriptionInput): Promise<SubscriptionWithRepository> {
    const normalizedEmail = this.normalizeEmail(email);
    const normalizedRepository = this.normalizeRepository(repository);

    this.assertValidEmail(normalizedEmail);
    this.assertValidRepositoryFormat(normalizedRepository);

    await this.ensureRepositoryExistsInGithub(normalizedRepository);

    const [owner, name] = normalizedRepository.split('/');

    return this.prismaClient.$transaction(async (tx) => {
      const existingRepository = await tx.repository.upsert({
        where: { fullName: normalizedRepository },
        update: {},
        create: {
          fullName: normalizedRepository,
          owner,
          name,
        },
      });

      const existingSubscription = await tx.subscription.findUnique({
        where: {
          email_repositoryId: {
            email: normalizedEmail,
            repositoryId: existingRepository.id,
          },
        },
      });

      if (existingSubscription) {
        throw new ConflictError('Subscription already exists for this email and repository');
      }

      return tx.subscription.create({
        data: {
          email: normalizedEmail,
          repositoryId: existingRepository.id,
        },
        include: {
          repository: true,
        },
      });
    });
  }

  async getSubscriptions({
    email,
    repository,
    limit = 20,
    offset = 0,
    sortBy,
    order,
  }: GetSubscriptionsInput): Promise<GetSubscriptionsResult> {
    const normalizedEmail = this.normalizeOptional(email);
    const normalizedRepository = this.normalizeOptional(repository);
    const safeLimit = this.normalizeLimit(limit);
    const safeOffset = this.normalizeOffset(offset);
    const where: Prisma.SubscriptionWhereInput = {};

    if (normalizedEmail) {
      this.assertValidEmail(normalizedEmail);
      where.email = normalizedEmail;
    }

    if (normalizedRepository) {
      this.assertValidRepositoryFormat(normalizedRepository);

      const existingRepository = await this.prismaClient.repository.findUnique({
        where: {
          fullName: normalizedRepository,
        },
      });

      if (!existingRepository) {
        return {
          items: [],
          total: 0,
        };
      }

      where.repositoryId = existingRepository.id;
    }

    const orderBy = this.buildOrderBy(sortBy, order);

    const [items, total] = await Promise.all([
      this.prismaClient.subscription.findMany({
        where,
        include: {
          repository: true,
        },
        take: safeLimit,
        skip: safeOffset,
        orderBy,
      }),
      this.prismaClient.subscription.count({ where }),
    ]);

    return {
      items,
      total,
    };
  }

  async deleteSubscription(id: number): Promise<void> {
    try {
      await this.prismaClient.subscription.delete({
        where: { id },
      });
    } catch (error: unknown) {
      if (this.isPrismaNotFoundError(error)) {
        throw new NotFoundError('Subscription not found');
      }

      throw error;
    }
  }

  private async ensureRepositoryExistsInGithub(repository: string): Promise<void> {
    try {
      await this.githubClient.getRepository(repository);
    } catch (error: unknown) {
      if (error instanceof NotFoundError || error instanceof RateLimitError || error instanceof BadRequestError) {
        throw error;
      }

      throw new AppError('Failed to validate GitHub repository', 500);
    }
  }

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  private normalizeRepository(repository: string): string {
    return repository.trim().toLowerCase();
  }

  private normalizeOptional(value?: string): string | undefined {
    const normalizedValue = value?.trim();
    return normalizedValue ? normalizedValue : undefined;
  }

  private normalizeLimit(limit: number): number {
    if (!Number.isInteger(limit) || limit <= 0) {
      throw new BadRequestError('Limit must be an integer');
    }

    return Math.min(Math.max(limit, 1), 100);
  }

  private normalizeOffset(offset: number): number {
    if (!Number.isInteger(offset) || offset < 0) {
      throw new BadRequestError('Offset must be a non-negative integer');
    }

    return offset;
  }

  private assertValidEmail(email: string): void {
    if (!email || !email.includes('@')) {
      throw new BadRequestError('Invalid email format');
    }
  }

  private assertValidRepositoryFormat(repository: string): void {
    if (!REPOSITORY_FULL_NAME_PATTERN.test(repository)) {
      throw new BadRequestError('Invalid repository format. Expected owner/repo');
    }
  }

  private isPrismaNotFoundError(error: unknown): error is PrismaErrorWithCode {
    return typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2025';
  }

  private buildOrderBy(
    sortBy: GetSubscriptionsInput['sortBy'],
    order: GetSubscriptionsInput['order'],
  ): Prisma.SubscriptionOrderByWithRelationInput[] {
    if (sortBy === 'repository') {
      return [
        {
          repository: {
            fullName: order,
          },
        },
        {
          id: 'asc',
        },
      ];
    }

    if (sortBy === 'createdAt') {
      return [
        {
          createdAt: order,
        },
        {
          id: 'asc',
        },
      ];
    }

    return [
      {
        email: order,
      },
      {
        id: 'asc',
      },
    ];
  }
}
