import type { Request, Response } from 'express';

import { BadRequestError } from '../../shared/errors/app-error';
import { SubscriptionService } from './subscription.service';

export class SubscriptionController {
  constructor(private readonly subscriptionService = new SubscriptionService()) {}

  async createSubscription(req: Request, res: Response): Promise<void> {
    const { email, repository } = req.body as {
      email?: unknown;
      repository?: unknown;
    };

    if (typeof email !== 'string' || typeof repository !== 'string') {
      throw new BadRequestError('Email and repository are required');
    }

    const subscription = await this.subscriptionService.createSubscription({
      email,
      repository,
    });

    res.status(201).json(subscription);
  }

  async getSubscriptions(req: Request, res: Response): Promise<void> {
    const { email, repository, limit, offset, sortBy, order } = req.query;

    const subscriptions = await this.subscriptionService.getSubscriptions({
      email: this.getOptionalString(email),
      repository: this.getOptionalString(repository),
      limit: this.getOptionalNumber(limit, 'limit'),
      offset: this.getOptionalNumber(offset, 'offset'),
      sortBy: this.parseSortBy(sortBy),
      order: this.parseOrder(order),
    });

    res.status(200).json(subscriptions);
  }

  async deleteSubscription(req: Request, res: Response): Promise<void> {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      throw new BadRequestError('Subscription id must be a positive integer');
    }

    await this.subscriptionService.deleteSubscription(id);

    res.status(204).send();
  }

  private getOptionalString(value: unknown): string | undefined {
    if (value === undefined) {
      return undefined;
    }

    if (typeof value !== 'string') {
      throw new BadRequestError('Invalid query parameter value');
    }

    return value;
  }

  private getOptionalNumber(value: unknown, fieldName: string): number | undefined {
    if (value === undefined) {
      return undefined;
    }

    if (typeof value !== 'string' || value.trim() === '') {
      throw new BadRequestError(`${fieldName} must be a number`);
    }

    const parsedValue = Number(value);

    if (!Number.isInteger(parsedValue)) {
      throw new BadRequestError(`${fieldName} must be a number`);
    }

    return parsedValue;
  }

  private parseSortBy(value: unknown): 'createdAt' | 'email' | 'repository' {
    if (value === undefined) {
      return 'createdAt';
    }

    if (value === 'createdAt' || value === 'email' || value === 'repository') {
      return value;
    }

    throw new BadRequestError('Invalid sortBy value');
  }

  private parseOrder(value: unknown): 'asc' | 'desc' {
    if (value === undefined) {
      return 'desc';
    }

    if (value === 'asc' || value === 'desc') {
      return value;
    }

    throw new BadRequestError('Invalid order value');
  }
}
