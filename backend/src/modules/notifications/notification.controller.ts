import type { Request, Response } from "express";

import type { AuthenticatedRequest } from "../../middlewares/auth.middleware.js";

import {
  getNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
} from "./notification.service.js";

// Safely extract Notification ID
const getNotificationId = (req: Request): string | null => {
  const notificationId = req.params.notificationId;

  if (typeof notificationId !== "string") {
    return null;
  }

  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  return uuidRegex.test(notificationId) ? notificationId : null;
};

// Get All Notifications
export const getNotificationsController = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = (req as AuthenticatedRequest).userId;

    const notifications = await getNotifications(userId);
    const unreadCount = await getUnreadNotificationCount(userId);

    return res.status(200).json({
      success: true,
      message: "Notifications retrieved successfully.",
      count: notifications.length,
      unreadCount,
      notifications,
    });
  } catch (error) {
    console.error("Get notifications error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve notifications.",
    });
  }
};

// Get Unread Notification Count
export const getUnreadNotificationCountController = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = (req as AuthenticatedRequest).userId;

    const unreadCount = await getUnreadNotificationCount(userId);

    return res.status(200).json({
      success: true,
      message: "Unread notification count retrieved successfully.",
      unreadCount,
    });
  } catch (error) {
    console.error("Get unread notification count error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve unread notification count.",
    });
  }
};

// Mark Notification As Read
export const markNotificationAsReadController = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = (req as AuthenticatedRequest).userId;
    const notificationId = getNotificationId(req);

    if (!notificationId) {
      return res.status(400).json({
        success: false,
        message: "Invalid notification ID.",
      });
    }

    const notification = await markNotificationAsRead(
      userId,
      notificationId
    );

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Notification marked as read.",
      notification,
    });
  } catch (error) {
    console.error("Mark notification as read error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to mark notification as read.",
    });
  }
};

// Mark All Notifications As Read
export const markAllNotificationsAsReadController = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = (req as AuthenticatedRequest).userId;

    const updatedCount = await markAllNotificationsAsRead(userId);

    return res.status(200).json({
      success: true,
      message: "All notifications marked as read.",
      updatedCount,
    });
  } catch (error) {
    console.error("Mark all notifications as read error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to mark all notifications as read.",
    });
  }
};

// Delete Notification
export const deleteNotificationController = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = (req as AuthenticatedRequest).userId;
    const notificationId = getNotificationId(req);

    if (!notificationId) {
      return res.status(400).json({
        success: false,
        message: "Invalid notification ID.",
      });
    }

    const notification = await deleteNotification(
      userId,
      notificationId
    );

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Notification deleted successfully.",
    });
  } catch (error) {
    console.error("Delete notification error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete notification.",
    });
  }
};