const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const borrowService = require('../services/borrow.service');

const createRequest = asyncHandler(async (req, res) => {
  const request = await borrowService.createRequest(
    req.user.id,
    BigInt(req.body.bookId),
    req.body.message
  );
  return new ApiResponse(201, 'Borrow request submitted', request).send(res);
});

const acceptRequest = asyncHandler(async (req, res) => {
  const result = await borrowService.acceptRequest(BigInt(req.params.id), req.user.id);
  return new ApiResponse(200, 'Borrow request approved', result).send(res);
});

const rejectRequest = asyncHandler(async (req, res) => {
  const request = await borrowService.rejectRequest(BigInt(req.params.id), req.user.id);
  return new ApiResponse(200, 'Borrow request rejected', request).send(res);
});

const cancelRequest = asyncHandler(async (req, res) => {
  const request = await borrowService.cancelRequest(BigInt(req.params.id), req.user.id);
  return new ApiResponse(200, 'Borrow request cancelled', request).send(res);
});

const returnBook = asyncHandler(async (req, res) => {
  const transaction = await borrowService.returnBook(
    BigInt(req.params.transactionId),
    req.user.id,
    req.user.isAdmin
  );
  return new ApiResponse(200, 'Book marked as returned', transaction).send(res);
});

const myRequestsMade = asyncHandler(async (req, res) => {
  const { requests, meta } = await borrowService.listMyRequests(req.user.id, 'requester', req.query);
  return new ApiResponse(200, 'Requests fetched', requests, meta).send(res);
});

const myRequestsReceived = asyncHandler(async (req, res) => {
  const { requests, meta } = await borrowService.listMyRequests(req.user.id, 'owner', req.query);
  return new ApiResponse(200, 'Requests fetched', requests, meta).send(res);
});

const myHistoryAsBorrower = asyncHandler(async (req, res) => {
  const { transactions, meta } = await borrowService.listHistory(req.user.id, 'borrower', req.query);
  return new ApiResponse(200, 'Borrow history fetched', transactions, meta).send(res);
});

const myHistoryAsOwner = asyncHandler(async (req, res) => {
  const { transactions, meta } = await borrowService.listHistory(req.user.id, 'owner', req.query);
  return new ApiResponse(200, 'Lending history fetched', transactions, meta).send(res);
});

module.exports = {
  createRequest,
  acceptRequest,
  rejectRequest,
  cancelRequest,
  returnBook,
  myRequestsMade,
  myRequestsReceived,
  myHistoryAsBorrower,
  myHistoryAsOwner,
};
