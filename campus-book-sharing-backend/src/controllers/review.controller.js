const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const reviewService = require('../services/review.service');

const createReview = asyncHandler(async (req, res) => {
  const review = await reviewService.createReview(req.user.id, {
    transactionId: BigInt(req.body.transactionId),
    rating: req.body.rating,
    comment: req.body.comment,
  });
  return new ApiResponse(201, 'Review submitted', review).send(res);
});

const updateReview = asyncHandler(async (req, res) => {
  const review = await reviewService.updateReview(BigInt(req.params.id), req.user.id, req.body);
  return new ApiResponse(200, 'Review updated', review).send(res);
});

const deleteReview = asyncHandler(async (req, res) => {
  await reviewService.deleteReview(BigInt(req.params.id), req.user.id, req.user.isAdmin);
  return new ApiResponse(200, 'Review deleted').send(res);
});

const getReviewsForBook = asyncHandler(async (req, res) => {
  const { reviews, meta } = await reviewService.getReviewsForBook(BigInt(req.params.bookId), req.query);
  return new ApiResponse(200, 'Reviews fetched', reviews, meta).send(res);
});

const getReviewsForUser = asyncHandler(async (req, res) => {
  const { reviews, meta } = await reviewService.getReviewsForUser(BigInt(req.params.userId), req.query);
  return new ApiResponse(200, 'Reviews fetched', reviews, meta).send(res);
});

module.exports = { createReview, updateReview, deleteReview, getReviewsForBook, getReviewsForUser };
