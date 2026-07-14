const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const bookService = require('../services/book.service');

const createBook = asyncHandler(async (req, res) => {
  const book = await bookService.createBook(req.user.id, req.body);
  return new ApiResponse(201, 'Book listing created', book).send(res);
});

const getBook = asyncHandler(async (req, res) => {
  const book = await bookService.getBookById(BigInt(req.params.id));
  return new ApiResponse(200, 'Book fetched', book).send(res);
});

const listBooks = asyncHandler(async (req, res) => {
  const { books, meta } = await bookService.listBooks(req.query);
  return new ApiResponse(200, 'Books fetched', books, meta).send(res);
});

const updateBook = asyncHandler(async (req, res) => {
  const book = await bookService.updateBook(
    BigInt(req.params.id),
    req.user.id,
    req.user.isAdmin,
    req.body
  );
  return new ApiResponse(200, 'Book updated', book).send(res);
});

const deleteBook = asyncHandler(async (req, res) => {
  await bookService.deleteBook(BigInt(req.params.id), req.user.id, req.user.isAdmin);
  return new ApiResponse(200, 'Book listing removed').send(res);
});

const listCategories = asyncHandler(async (req, res) => {
  const categories = await bookService.listCategories();
  return new ApiResponse(200, 'Categories fetched', categories).send(res);
});

module.exports = { createBook, getBook, listBooks, updateBook, deleteBook, listCategories };
