const prisma = require('../config/db');
const ApiError = require('../utils/ApiError');
const { getPagination, buildMeta } = require('../utils/pagination');
const notificationService = require('./notification.service');

const requestInclude = {
  book: { select: { id: true, title: true, author: true, coverImageUrl: true, status: true } },
  requester: { select: { id: true, fullName: true, profilePhotoUrl: true } },
  owner: { select: { id: true, fullName: true, profilePhotoUrl: true } },
};

async function createRequest(requesterId, bookId, message) {
  const book = await prisma.book.findUnique({ where: { id: bookId } });
  if (!book || !book.isActive) throw ApiError.notFound('Book not found');
  if (book.ownerId === requesterId) {
    throw ApiError.badRequest('You cannot request to borrow your own book');
  }
  if (book.status !== 'available') {
    throw ApiError.badRequest('This book is not currently available');
  }

  // Relies on the DB partial unique index (book_id, requester_id) WHERE status='pending'
  // to prevent duplicate pending requests as a final safety net.
  const existingPending = await prisma.borrowRequest.findFirst({
    where: { bookId, requesterId, status: 'pending' },
  });
  if (existingPending) {
    throw ApiError.conflict('You already have a pending request for this book');
  }

  const request = await prisma.borrowRequest.create({
    data: {
      bookId,
      requesterId,
      ownerId: book.ownerId,
      message,
    },
    include: requestInclude,
  });

  await notificationService.createNotification({
    recipientId: book.ownerId,
    type: 'borrow_request_created',
    title: 'New borrow request',
    message: `${request.requester.fullName} wants to borrow "${book.title}".`,
    relatedObjectType: 'borrow_request',
    relatedObjectId: request.id,
  });

  return request;
}

async function acceptRequest(requestId, ownerId) {
  return prisma.$transaction(async (tx) => {
    const request = await tx.borrowRequest.findUnique({
      where: { id: requestId },
      include: requestInclude,
    });
    if (!request) throw ApiError.notFound('Borrow request not found');
    if (request.ownerId !== ownerId) throw ApiError.forbidden('You do not own this book');
    if (request.status !== 'pending') throw ApiError.badRequest('Request has already been responded to');

    const book = await tx.book.findUnique({ where: { id: request.bookId } });
    if (!book || book.status !== 'available') {
      throw ApiError.badRequest('Book is no longer available');
    }

    const updatedRequest = await tx.borrowRequest.update({
      where: { id: requestId },
      data: { status: 'approved', respondedAt: new Date() },
      include: requestInclude,
    });

    const borrowedDate = new Date();
    const dueDate = new Date(borrowedDate);
    dueDate.setDate(dueDate.getDate() + (book.borrowDurationDays || 14));

    const transaction = await tx.borrowTransaction.create({
      data: {
        requestId: updatedRequest.id,
        bookId: book.id,
        borrowerId: request.requesterId,
        ownerId: request.ownerId,
        borrowedDate,
        dueDate,
      },
    });

    await tx.book.update({ where: { id: book.id }, data: { status: 'borrowed' } });

    // Auto-reject other pending requests for the same book.
    await tx.borrowRequest.updateMany({
      where: { bookId: book.id, status: 'pending', id: { not: requestId } },
      data: { status: 'rejected', respondedAt: new Date() },
    });

    await notificationService.createNotification(
      {
        recipientId: request.requesterId,
        type: 'borrow_request_approved',
        title: 'Request approved',
        message: `Your request to borrow "${book.title}" was approved.`,
        relatedObjectType: 'borrow_transaction',
        relatedObjectId: transaction.id,
      },
      tx
    );

    return { request: updatedRequest, transaction };
  });
}

async function rejectRequest(requestId, ownerId) {
  const request = await prisma.borrowRequest.findUnique({ where: { id: requestId } });
  if (!request) throw ApiError.notFound('Borrow request not found');
  if (request.ownerId !== ownerId) throw ApiError.forbidden('You do not own this book');
  if (request.status !== 'pending') throw ApiError.badRequest('Request has already been responded to');

  const updated = await prisma.borrowRequest.update({
    where: { id: requestId },
    data: { status: 'rejected', respondedAt: new Date() },
    include: requestInclude,
  });

  await notificationService.createNotification({
    recipientId: request.requesterId,
    type: 'borrow_request_rejected',
    title: 'Request rejected',
    message: `Your request to borrow "${updated.book.title}" was rejected.`,
    relatedObjectType: 'borrow_request',
    relatedObjectId: updated.id,
  });

  return updated;
}

async function cancelRequest(requestId, requesterId) {
  const request = await prisma.borrowRequest.findUnique({ where: { id: requestId } });
  if (!request) throw ApiError.notFound('Borrow request not found');
  if (request.requesterId !== requesterId) throw ApiError.forbidden('You cannot cancel this request');
  if (request.status !== 'pending') throw ApiError.badRequest('Only pending requests can be cancelled');

  const updated = await prisma.borrowRequest.update({
    where: { id: requestId },
    data: { status: 'cancelled', respondedAt: new Date() },
    include: requestInclude,
  });
  return updated;
}

async function returnBook(transactionId, userId, isAdmin) {
  return prisma.$transaction(async (tx) => {
    const transaction = await tx.borrowTransaction.findUnique({
      where: { id: transactionId },
      include: { book: true },
    });
    if (!transaction) throw ApiError.notFound('Transaction not found');

    const isParticipant =
      transaction.borrowerId === userId || transaction.ownerId === userId;
    if (!isParticipant && !isAdmin) {
      throw ApiError.forbidden('You are not part of this transaction');
    }
    if (transaction.status === 'returned') {
      throw ApiError.badRequest('This book has already been returned');
    }

    const returnConfirmedByOwner = transaction.ownerId === userId || isAdmin;

    const updated = await tx.borrowTransaction.update({
      where: { id: transactionId },
      data: {
        status: 'returned',
        returnedDate: new Date(),
        returnConfirmedByOwner,
      },
    });

    await tx.book.update({
      where: { id: transaction.bookId },
      data: { status: 'available', totalBorrows: { increment: 1 } },
    });

    const notifyRecipient =
      userId === transaction.borrowerId ? transaction.ownerId : transaction.borrowerId;

    await notificationService.createNotification(
      {
        recipientId: notifyRecipient,
        type: 'book_returned',
        title: 'Book returned',
        message: `"${transaction.book.title}" has been marked as returned.`,
        relatedObjectType: 'borrow_transaction',
        relatedObjectId: updated.id,
      },
      tx
    );

    return updated;
  });
}

async function listMyRequests(userId, role, query) {
  const { page, limit, skip, take } = getPagination(query);
  const where = role === 'owner' ? { ownerId: userId } : { requesterId: userId };
  if (query.status) where.status = query.status;

  const [requests, total] = await Promise.all([
    prisma.borrowRequest.findMany({
      where,
      include: requestInclude,
      orderBy: { requestedAt: 'desc' },
      skip,
      take,
    }),
    prisma.borrowRequest.count({ where }),
  ]);

  return { requests, meta: buildMeta({ page, limit, total }) };
}

async function listHistory(userId, role, query) {
  const { page, limit, skip, take } = getPagination(query);
  const where = role === 'owner' ? { ownerId: userId } : { borrowerId: userId };
  if (query.status) where.status = query.status;

  const include = {
    book: { select: { id: true, title: true, author: true, coverImageUrl: true } },
    borrower: { select: { id: true, fullName: true, profilePhotoUrl: true } },
    owner: { select: { id: true, fullName: true, profilePhotoUrl: true } },
  };

  const [transactions, total] = await Promise.all([
    prisma.borrowTransaction.findMany({
      where,
      include,
      orderBy: { borrowedDate: 'desc' },
      skip,
      take,
    }),
    prisma.borrowTransaction.count({ where }),
  ]);

  return { transactions, meta: buildMeta({ page, limit, total }) };
}

module.exports = {
  createRequest,
  acceptRequest,
  rejectRequest,
  cancelRequest,
  returnBook,
  listMyRequests,
  listHistory,
};
