const prisma = require('../config/db');
const ApiError = require('../utils/ApiError');
const { getPagination, buildMeta } = require('../utils/pagination');

async function addToWishlist(userId, bookId) {
  const book = await prisma.book.findUnique({ where: { id: bookId } });
  if (!book || !book.isActive) throw ApiError.notFound('Book not found');

  const existing = await prisma.wishlistItem.findUnique({
    where: { userId_bookId: { userId, bookId } },
  });
  if (existing) throw ApiError.conflict('Book is already in your wishlist');

  return prisma.wishlistItem.create({
    data: { userId, bookId },
    include: {
      book: {
        select: { id: true, title: true, author: true, coverImageUrl: true, status: true },
      },
    },
  });
}

async function removeFromWishlist(userId, bookId) {
  const existing = await prisma.wishlistItem.findUnique({
    where: { userId_bookId: { userId, bookId } },
  });
  if (!existing) throw ApiError.notFound('Book is not in your wishlist');

  await prisma.wishlistItem.delete({ where: { userId_bookId: { userId, bookId } } });
  return true;
}

async function getWishlist(userId, query) {
  const { page, limit, skip, take } = getPagination(query);

  const [items, total] = await Promise.all([
    prisma.wishlistItem.findMany({
      where: { userId },
      include: {
        book: {
          include: {
            category: { select: { id: true, name: true } },
            owner: { select: { id: true, fullName: true } },
          },
        },
      },
      orderBy: { addedAt: 'desc' },
      skip,
      take,
    }),
    prisma.wishlistItem.count({ where: { userId } }),
  ]);

  return { items, meta: buildMeta({ page, limit, total }) };
}

module.exports = { addToWishlist, removeFromWishlist, getWishlist };
