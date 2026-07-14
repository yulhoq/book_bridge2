const express = require('express');
const { z } = require('zod');
const reviewController = require('../controllers/review.controller');
const { authenticate } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const { idParam } = require('../validations/common.validation');
const { createReviewSchema, updateReviewSchema } = require('../validations/review.validation');

const router = express.Router();

router.get(
  '/book/:bookId',
  validate({ params: z.object({ bookId: idParam }) }),
  reviewController.getReviewsForBook
);
router.get(
  '/user/:userId',
  validate({ params: z.object({ userId: idParam }) }),
  reviewController.getReviewsForUser
);

router.post('/', authenticate, validate({ body: createReviewSchema }), reviewController.createReview);
router.patch(
  '/:id',
  authenticate,
  validate({ params: z.object({ id: idParam }), body: updateReviewSchema }),
  reviewController.updateReview
);
router.delete(
  '/:id',
  authenticate,
  validate({ params: z.object({ id: idParam }) }),
  reviewController.deleteReview
);

module.exports = router;
