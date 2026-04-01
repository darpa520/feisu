import { Router } from 'express';
import { taskController } from '../controllers/TaskController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.get('/', authenticate, taskController.listTasks);
router.get('/:id', authenticate, taskController.getTask);
router.post('/', authenticate, taskController.createTask);
router.post('/:id/execute', authenticate, taskController.executeTask);
router.post('/:id/cancel', authenticate, taskController.cancelTask);
router.delete('/:id', authenticate, taskController.deleteTask);

export default router;
