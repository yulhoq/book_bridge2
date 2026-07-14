const express = require('express');
const userController = require('../controllers/user.controller');
const { authenticate } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const { z } = require('zod');
const { updateProfileSchema } = require('../validations/user.validation');
const { idParam } = require('../validations/common.validation');

const router = express.Router();

router.get('/me', authenticate, userController.getMyProfile);
router.patch('/me', authenticate, validate({ body: updateProfileSchema }), userController.updateProfile);
router.patch(
  '/me/photo',
  authenticate,
  validate({ body: z.object({ profilePhotoUrl: z.string().url() }) }),
  userController.uploadProfilePhoto
);
router.get('/:id', validate({ params: z.object({ id: idParam }) }), userController.getPublicProfile);

module.exports = router;
