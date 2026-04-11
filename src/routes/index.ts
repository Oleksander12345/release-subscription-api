import { Router } from 'express';

import { subscriptionRouter } from './subscription.routes';

const apiRouter = Router();

apiRouter.use('/subscriptions', subscriptionRouter);

export { apiRouter };
