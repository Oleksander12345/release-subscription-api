import { Router, type NextFunction, type Request, type Response } from 'express';

import { SubscriptionController } from '../modules/subscriptions/subscription.controller';

const subscriptionRouter = Router();
const subscriptionController = new SubscriptionController();

const asyncHandler = (
  handler: (req: Request, res: Response, next: NextFunction) => Promise<void>,
) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    void handler(req, res, next).catch(next);
  };
};

subscriptionRouter.post('/', asyncHandler(async (req, res) => {
  await subscriptionController.createSubscription(req, res);
}));

subscriptionRouter.get('/', asyncHandler(async (req, res) => {
  await subscriptionController.getSubscriptions(req, res);
}));

subscriptionRouter.delete('/:id', asyncHandler(async (req, res) => {
  await subscriptionController.deleteSubscription(req, res);
}));

export { subscriptionRouter };
