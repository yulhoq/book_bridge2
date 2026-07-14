const express = require('express');
const { z } = require('zod');
const bookController = require('../controllers/book.controller');
const { authenticate, optionalAuthenticate } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const { idParam } = require('../validations/common.validation');
const {
  createBookSchema,
  updateBookSchema,
  listBooksQuerySchema,
} = require('../validations/book.validation');

const router = express.Router();

router.get('/categories', bookController.listCategories);

router.get('/', optionalAuthenticate, validate({ query: listBooksQuerySchema }), bookController.listBooks);
router.get('/:id', validate({ params: z.object({ id: idParam }) }), bookController.getBook);

router.post('/', authenticate, validate({ body: createBookSchema }), bookController.createBook);
router.patch(
  '/:id',
  authenticate,
  validate({ params: z.object({ id: idParam }), body: updateBookSchema }),
  bookController.updateBook
);
router.delete(
  '/:id',
  authenticate,
  validate({ params: z.object({ id: idParam }) }),
  bookController.deleteBook
);

module.exports = router;
