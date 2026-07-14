const express = require('express');
const { z } = require('zod');
const wishlistController = require('../controllers/wishlist.controller');
const { authenticate } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const { idParam } = require('../validations/common.validation');
const { addWishlistItemSchema } = require('../validations/wishlist.validation');

const router = express.Router();

router.use(authenticate);

router.get('/', wishlistController.getWishlist);
router.post('/', validate({ body: addWishlistItemSchema }), wishlistController.addItem);
router.delete(
  '/:bookId',
  validate({ params: z.object({ bookId: idParam }) }),
  wishlistController.removeItem
);

module.exports = router;
