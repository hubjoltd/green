import { Router, type IRouter } from "express";
import healthRouter from "./health";
import productsRouter from "./products";
import ordersRouter from "./orders";
import offersRouter from "./offers";
import reviewsRouter from "./reviews";
import authRouter from "./auth";
import paymentRouter from "./payment";
import labReportsRouter from "./lab-reports";
import settingsRouter from "./settings";
import uploadRouter from "./upload";
import adminEventsRouter from "./admin-events";
import adminUsersRouter from "./admin-users";
import rolesRouter from "./roles";
import salesReportsRouter from "./sales-reports";
import analyticsRouter from "./analytics";
import adminFshipRouter from "./admin-fship";

const router: IRouter = Router();

router.use(healthRouter);
router.use(productsRouter);
router.use(ordersRouter);
router.use(offersRouter);
router.use(reviewsRouter);
router.use(authRouter);
router.use(paymentRouter);
router.use(labReportsRouter);
router.use(settingsRouter);
router.use(uploadRouter);
router.use(adminEventsRouter);
router.use(adminUsersRouter);
router.use(rolesRouter);
router.use(salesReportsRouter);
router.use(analyticsRouter);
router.use(adminFshipRouter);

export default router;
