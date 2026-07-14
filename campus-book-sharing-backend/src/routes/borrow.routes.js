const express = require('express');
const { z } = require('zod');
const borrowController = require('../controllers/borrow.controller');
const { authenticate } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const { idParam } = require('../validations/common.validation');
const { createBorrowRequestSchema } = require('../validations/borrow.validation');

const router = express.Router();

router.use(authenticate);

// Requests
router.post('/requests', validate({ body: createBorrowRequestSchema }), borrowController.createRequest);
router.get('/requests/sent', borrowController.myRequestsMade);
router.get('/requests/received', borrowController.myRequestsReceived);
router.patch(
  '/requests/:id/accept',
  validate({ params: z.object({ id: idParam }) }),
  borrowController.acceptRequest
);
router.patch(
  '/requests/:id/reject',
  validate({ params: z.object({ id: idParam }) }),
  borrowController.rejectRequest
);
router.patch(
  '/requests/:id/cancel',
  validate({ params: z.object({ id: idParam }) }),
  borrowController.cancelRequest
);

// Transactions / history
router.patch(
  '/transactions/:transactionId/return',
  validate({ params: z.object({ transactionId: idParam }) }),
  borrowController.returnBook
);
router.get('/history/borrowed', borrowController.myHistoryAsBorrower);
router.get('/history/lent', borrowController.myHistoryAsOwner);

module.exports = router;
