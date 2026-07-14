const express = require('express');
const { z } = require('zod');
const notificationController = require('../controllers/notification.controller');
const { authenticate, requireAdmin } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const { idParam } = require('../validations/common.validation');
const { createNotificationSchema } = require('../validations/notification.validation');

const router = express.Router();

router.use(authenticate);

router.get('/', notificationController.listNotifications);
router.patch(
  '/:id/read',
  validate({ params: z.object({ id: idParam }) }),
  notificationController.markAsRead
);
router.patch('/read-all', notificationController.markAllAsRead);

// Admin-only: manually create/send a notification to any user.
router.post(
  '/',
  requireAdmin,
  validate({ body: createNotificationSchema }),
  notificationController.createNotification
);

module.exports = router;
