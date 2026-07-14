const prisma = require('../config/db');
const ApiError = require('../utils/ApiError');
const { getPagination, buildMeta } = require('../utils/pagination');

/**
 * Creates a notification record. Accepts an optional Prisma transaction
 * client (`tx`) so it can participate in the same DB transaction as the
 * calling service (e.g. borrow request approval).
 */
async function createNotification(payload, tx = prisma) {
  return tx.notification.create({
    data: {
      recipientId: payload.recipientId,
      type: payload.type,
      title: payload.title,
      message: payload.message,
      relatedObjectType: payload.relatedObjectType || null,
      relatedObjectId: payload.relatedObjectId || null,
    },
  });
}

async function listNotifications(userId, query) {
  const { page, limit, skip, take } = getPagination(query);
  const where = { recipientId: userId };
  if (query.isRead !== undefined) where.isRead = query.isRead === 'true';

  const [notifications, total, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take,
    }),
    prisma.notification.count({ where }),
    prisma.notification.count({ where: { recipientId: userId, isRead: false } }),
  ]);

  return { notifications, unreadCount, meta: buildMeta({ page, limit, total }) };
}

async function markAsRead(notificationId, userId) {
  const notification = await prisma.notification.findUnique({ where: { id: notificationId } });
  if (!notification) throw ApiError.notFound('Notification not found');
  if (notification.recipientId !== userId) throw ApiError.forbidden('Not your notification');

  return prisma.notification.update({
    where: { id: notificationId },
    data: { isRead: true },
  });
}

async function markAllAsRead(userId) {
  await prisma.notification.updateMany({
    where: { recipientId: userId, isRead: false },
    data: { isRead: true },
  });
  return true;
}

module.exports = { createNotification, listNotifications, markAsRead, markAllAsRead };
