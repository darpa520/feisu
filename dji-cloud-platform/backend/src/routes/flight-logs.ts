import { Router } from 'express';
import { flightLogController } from '../controllers/FlightLogController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.get('/', authenticate, flightLogController.listFlightLogs);
router.get('/:id', authenticate, flightLogController.getFlightLog);
router.get('/:id/track', authenticate, flightLogController.getFlightTrack);
router.delete('/:id', authenticate, flightLogController.deleteFlightLog);

export default router;
