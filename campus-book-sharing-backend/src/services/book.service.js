const prisma = require('../config/db');
const ApiError = require('../utils/ApiError');
const { getPagination, buildMeta } = require('../utils/pagination');

const bookInclude = {
  category: { select: { id: true, name: true, slug: true } },
  owner: {
    select: {
      id: true,
      fullName: true,
      profilePhotoUrl: true,
      reputationScore: true,
      department: true,
    },
  },
};

async function createBook(ownerId, payload) {
  const category = await prisma.category.findUnique({ where: { id: payload.categoryId } });
  if (!category) throw ApiError.badRequest('Invalid categoryId');

  const book = await prisma.book.create({
    data: { ...payload, ownerId },
    include: bookInclude,
  });
  return book;
}

async function getBookById(bookId) {
  const book = await prisma.book.findUnique({
    where: { id: bookId },
    include: bookInclude,
  });
  if (!book || !book.isActive) throw ApiError.notFound('Book not found');
  return book;
}

async function listBooks(query) {
  const { page, limit, skip, take } = getPagination(query);
  const {
    search,
    categoryId,
    condition,
    status,
    ownerId,
    sortBy = 'createdAt',
    sortOrder = 'desc',
  } = query;

  const where = { isActive: true };

  if (categoryId) where.categoryId = parseInt(categoryId, 10);
  if (condition) where.condition = condition;
  if (status) where.status = status;
  if (ownerId) where.ownerId = BigInt(ownerId);

  if (search) {
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { author: { contains: search, mode: 'insensitive' } },
      { isbn: { contains: search, mode: 'insensitive' } },
    ];
  }

  const [books, total] = await Promise.all([
    prisma.book.findMany({
      where,
      include: bookInclude,
      orderBy: { [sortBy]: sortOrder },
      skip,
      take,
    }),
    prisma.book.count({ where }),
  ]);

  return { books, meta: buildMeta({ page, limit, total }) };
}

async function updateBook(bookId, userId, isAdmin, payload) {
  const book = await prisma.book.findUnique({ where: { id: bookId } });
  if (!book || !book.isActive) throw ApiError.notFound('Book not found');

  if (book.ownerId !== userId && !isAdmin) {
    throw ApiError.forbidden('You are not allowed to modify this book listing');
  }

  if (payload.categoryId) {
    const category = await prisma.category.findUnique({ where: { id: payload.categoryId } });
    if (!category) throw ApiError.badRequest('Invalid categoryId');
  }

  const updated = await prisma.book.update({
    where: { id: bookId },
    data: payload,
    include: bookInclude,
  });
  return updated;
}

async function deleteBook(bookId, userId, isAdmin) {
  const book = await prisma.book.findUnique({ where: { id: bookId } });
  if (!book || !book.isActive) throw ApiError.notFound('Book not found');

  if (book.ownerId !== userId && !isAdmin) {
    throw ApiError.forbidden('You are not allowed to delete this book listing');
  }

  // Soft delete to preserve referential history (transactions, reviews, reports).
  await prisma.book.update({
    where: { id: bookId },
    data: { isActive: false, status: 'unavailable' },
  });
  return true;
}

async function listCategories() {
  return prisma.category.findMany({ orderBy: { name: 'asc' } });
}

module.exports = {
  createBook,
  getBookById,
  listBooks,
  updateBook,
  deleteBook,
  listCategories,
};
