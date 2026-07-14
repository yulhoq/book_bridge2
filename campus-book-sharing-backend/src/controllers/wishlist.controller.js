const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const wishlistService = require('../services/wishlist.service');

const addItem = asyncHandler(async (req, res) => {
  const item = await wishlistService.addToWishlist(req.user.id, BigInt(req.body.bookId));
  return new ApiResponse(201, 'Book added to wishlist', item).send(res);
});

const removeItem = asyncHandler(async (req, res) => {
  await wishlistService.removeFromWishlist(req.user.id, BigInt(req.params.bookId));
  return new ApiResponse(200, 'Book removed from wishlist').send(res);
});

const getWishlist = asyncHandler(async (req, res) => {
  const { items, meta } = await wishlistService.getWishlist(req.user.id, req.query);
  return new ApiResponse(200, 'Wishlist fetched', items, meta).send(res);
});

module.exports = { addItem, removeItem, getWishlist };
