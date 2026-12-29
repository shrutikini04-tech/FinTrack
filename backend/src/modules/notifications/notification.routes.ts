import { Router } from "express";

import { authenticate } from "../../middlewares/auth.middleware.js";

import {
  getNotificationsController,
  getUnreadNotificationCountController,
  markNotificationAsReadController,
  markAllNotificationsAsReadController,
  deleteNotificationController,
} from "./notification.controller.js";

const router = Router();

// Protect all notification routes
router.use(authenticate);

// Get All Notifications
router.get("/", getNotificationsController);

// Get Unread Notification Count
router.get("/unread-count", getUnreadNotificationCountController);

// Mark All Notifications As Read
router.patch("/read-all", markAllNotificationsAsReadController);

// Mark Individual Notification As Read
router.patch("/:notificationId/read", markNotificationAsReadController);

// Delete Notification
router.delete("/:notificationId", deleteNotificationController);

export default router;