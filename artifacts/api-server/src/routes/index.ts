import { Router, type IRouter } from "express";
import healthRouter from "./health";
import projectsRouter from "./projects";
import epicsRouter from "./epics";
import sprintsRouter from "./sprints";
import tasksRouter from "./tasks";
import subtasksRouter from "./subtasks";
import usersRouter from "./users";
import timeLogsRouter from "./timeLogs";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(projectsRouter);
router.use(epicsRouter);
router.use(sprintsRouter);
router.use(tasksRouter);
router.use(subtasksRouter);
router.use(usersRouter);
router.use(timeLogsRouter);
router.use(dashboardRouter);

export default router;
