import { Router } from 'express';
import { deviceController } from '../controllers/DeviceController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.get('/', authenticate, deviceController.listDevices);
router.get('/:sn', authenticate, deviceController.getDevice);
router.post('/', authenticate, deviceController.createDevice);
router.put('/:id', authenticate, deviceController.updateDevice);
router.delete('/:id', authenticate, deviceController.deleteDevice);
router.get('/:sn/status', authenticate, deviceController.getDeviceStatus);

export default router;
