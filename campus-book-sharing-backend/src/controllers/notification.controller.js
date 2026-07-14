const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const notificationService = require('../services/notification.service');

const listNotifications = asyncHandler(async (req, res) => {
  const { notifications, unreadCount, meta } = await notificationService.listNotifications(
    req.user.id,
    req.query
  );
  return new ApiResponse(200, 'Notifications fetched', notifications, { ...meta, unreadCount }).send(res);
});

const markAsRead = asyncHandler(async (req, res) => {
  const notification = await notificationService.markAsRead(BigInt(req.params.id), req.user.id);
  return new ApiResponse(200, 'Notification marked as read', notification).send(res);
});

const markAllAsRead = asyncHandler(async (req, res) => {
  await notificationService.markAllAsRead(req.user.id);
  return new ApiResponse(200, 'All notifications marked as read').send(res);
});

// Admin-only: create a manual/system notification for any user.
const createNotification = asyncHandler(async (req, res) => {
  const notification = await notificationService.createNotification({
    recipientId: BigInt(req.body.recipientId),
    type: req.body.type,
    title: req.body.title,
    message: req.body.message,
    relatedObjectType: req.body.relatedObjectType,
    relatedObjectId: req.body.relatedObjectId ? BigInt(req.body.relatedObjectId) : null,
  });
  return new ApiResponse(201, 'Notification created', notification).send(res);
});

module.exports = { listNotifications, markAsRead, markAllAsRead, createNotification };
