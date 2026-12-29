import { prisma } from "../../config/prisma.js";

// Get All Notifications
export const getNotifications = async (userId: string) => {
  return await prisma.notification.findMany({
    where: { userId },
    orderBy: {
      createdAt: "desc",
    },
  });
};

// Get Unread Notification Count
export const getUnreadNotificationCount = async (
  userId: string
) => {
  return await prisma.notification.count({
    where: {
      userId,
      isRead: false,
    },
  });
};

// Mark Notification As Read
export const markNotificationAsRead = async (
  userId: string,
  notificationId: string
) => {
  const result = await prisma.notification.updateMany({
    where: {
      id: notificationId,
      userId,
    },
    data: {
      isRead: true,
    },
  });

  if (result.count === 0) {
    return null;
  }

  return await prisma.notification.findFirst({
    where: {
      id: notificationId,
      userId,
    },
  });
};

// Mark All Notifications As Read
export const markAllNotificationsAsRead = async (
  userId: string
) => {
  const result = await prisma.notification.updateMany({
    where: {
      userId,
      isRead: false,
    },
    data: {
      isRead: true,
    },
  });

  return result.count;
};

// Delete Notification
export const deleteNotification = async (
  userId: string,
  notificationId: string
) => {
  const result = await prisma.notification.deleteMany({
    where: {
      id: notificationId,
      userId,
    },
  });

  return result.count > 0;
};

// Create Notification
export const createNotification = async (
  userId: string,
  title: string,
  message: string,
  type:
    | "BUDGET_WARNING"
    | "BUDGET_EXCEEDED"
    | "SAVINGS_GOAL_COMPLETED",
  eventKey: string
) => {
  return await prisma.notification.upsert({
    where: {
      userId_eventKey: {
        userId,
        eventKey,
      },
    },
    update: {},
    create: {
      userId,
      title,
      message,
      type,
      eventKey,
    },
  });
};