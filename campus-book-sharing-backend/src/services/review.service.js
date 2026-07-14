const prisma = require('../config/db');
const ApiError = require('../utils/ApiError');
const { getPagination, buildMeta } = require('../utils/pagination');

/**
 * Recomputes and persists a user's aggregate reputation score/count.
 * Runs inside the given transaction client so it stays consistent with
 * the review write that triggered it.
 */
async function recalculateReputation(revieweeId, tx) {
  const agg = await tx.review.aggregate({
    where: { revieweeId },
    _avg: { rating: true },
    _count: { rating: true },
  });

  await tx.user.update({
    where: { id: revieweeId },
    data: {
      reputationScore: agg._avg.rating ? agg._avg.rating.toFixed(2) : 0,
      totalReviews: agg._count.rating,
    },
  });
}

async function createReview(reviewerId, payload) {
  const { transactionId, rating, comment } = payload;

  return prisma.$transaction(async (tx) => {
    const transaction = await tx.borrowTransaction.findUnique({
      where: { id: transactionId },
    });
    if (!transaction) throw ApiError.notFound('Transaction not found');
    if (transaction.status !== 'returned') {
      throw ApiError.badRequest('You can only review a transaction after the book has been returned');
    }

    const isBorrower = transaction.borrowerId === reviewerId;
    const isOwner = transaction.ownerId === reviewerId;
    if (!isBorrower && !isOwner) {
      throw ApiError.forbidden('You were not part of this transaction');
    }

    const revieweeId = isBorrower ? transaction.ownerId : transaction.borrowerId;

    const existing = await tx.review.findUnique({
      where: { transactionId_reviewerId: { transactionId, reviewerId } },
    });
    if (existing) throw ApiError.conflict('You already reviewed this transaction');

    const review = await tx.review.create({
      data: { transactionId, reviewerId, revieweeId, rating, comment },
      include: {
        reviewer: { select: { id: true, fullName: true, profilePhotoUrl: true } },
      },
    });

    await recalculateReputation(revieweeId, tx);

    return review;
  });
}

async function updateReview(reviewId, reviewerId, payload) {
  return prisma.$transaction(async (tx) => {
    const review = await tx.review.findUnique({ where: { id: reviewId } });
    if (!review) throw ApiError.notFound('Review not found');
    if (review.reviewerId !== reviewerId) throw ApiError.forbidden('You can only edit your own review');

    const updated = await tx.review.update({
      where: { id: reviewId },
      data: payload,
    });

    if (payload.rating !== undefined) {
      await recalculateReputation(review.revieweeId, tx);
    }

    return updated;
  });
}

async function deleteReview(reviewId, userId, isAdmin) {
  return prisma.$transaction(async (tx) => {
    const review = await tx.review.findUnique({ where: { id: reviewId } });
    if (!review) throw ApiError.notFound('Review not found');
    if (review.reviewerId !== userId && !isAdmin) {
      throw ApiError.forbidden('You can only delete your own review');
    }

    await tx.review.delete({ where: { id: reviewId } });
    await recalculateReputation(review.revieweeId, tx);
    return true;
  });
}

async function getReviewsForUser(revieweeId, query) {
  const { page, limit, skip, take } = getPagination(query);

  const [reviews, total] = await Promise.all([
    prisma.review.findMany({
      where: { revieweeId },
      include: {
        reviewer: { select: { id: true, fullName: true, profilePhotoUrl: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take,
    }),
    prisma.review.count({ where: { revieweeId } }),
  ]);

  return { reviews, meta: buildMeta({ page, limit, total }) };
}

async function getReviewsForBook(bookId, query) {
  const { page, limit, skip, take } = getPagination(query);

  // Reviews are tied to transactions (person-to-person), not books directly.
  // "Reviews for a book" means reviews of the transactions involving that book.
  const where = { transaction: { bookId } };

  const [reviews, total] = await Promise.all([
    prisma.review.findMany({
      where,
      include: {
        reviewer: { select: { id: true, fullName: true, profilePhotoUrl: true } },
        reviewee: { select: { id: true, fullName: true } },
        transaction: { select: { id: true, bookId: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take,
    }),
    prisma.review.count({ where }),
  ]);

  return { reviews, meta: buildMeta({ page, limit, total }) };
}

module.exports = {
  createReview,
  updateReview,
  deleteReview,
  getReviewsForUser,
  getReviewsForBook,
};
