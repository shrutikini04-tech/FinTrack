import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  CheckCheck,
  Trash2,
  Check,
  CircleAlert,
  Target,
  Wallet,
  RefreshCw,
} from "lucide-react";
import api from "../services/api";

interface Notification {
  id: string;
  title: string;
  message: string;
  type: string;
  eventKey: string;
  isRead: boolean;
  createdAt: string;
}

interface NotificationsResponse {
  success: boolean;
  count: number;
  unreadCount: number;
  notifications: Notification[];
}

function Notifications() {
  const queryClient = useQueryClient();

  const { data, isLoading, isError, refetch } =
    useQuery<NotificationsResponse>({
      queryKey: ["notifications"],
      queryFn: async () => {
        const response = await api.get("/notifications");
        return response.data;
      },
    });

  const notifications = data?.notifications ?? [];
  const unreadCount = data?.unreadCount ?? 0;

  const markAsReadMutation = useMutation({
    mutationFn: async (notificationId: string) => {
      await api.patch(`/notifications/${notificationId}/read`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const markAllAsReadMutation = useMutation({
    mutationFn: async () => {
      await api.patch("/notifications/read-all");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (notificationId: string) => {
      await api.delete(`/notifications/${notificationId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "BUDGET_WARNING":
        return <CircleAlert size={21} />;

      case "BUDGET_EXCEEDED":
        return <Wallet size={21} />;

      case "SAVINGS_GOAL_COMPLETED":
        return <Target size={21} />;

      default:
        return <Bell size={21} />;
    }
  };

  const getNotificationClass = (type: string) => {
    switch (type) {
      case "BUDGET_WARNING":
        return "notification-icon warning";

      case "BUDGET_EXCEEDED":
        return "notification-icon danger";

      case "SAVINGS_GOAL_COMPLETED":
        return "notification-icon success";

      default:
        return "notification-icon";
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="notifications-page">
      <div className="page-header">
        <div>
          <h1>Notifications</h1>
          <p>Stay updated with your financial activities.</p>
        </div>

        <div className="notifications-header-actions">
          <button
            className="notification-refresh-button"
            onClick={() => refetch()}
            title="Refresh notifications"
          >
            <RefreshCw size={17} />
            Refresh
          </button>

          <button
            className="notification-mark-all-page"
            onClick={() => markAllAsReadMutation.mutate()}
            disabled={
              unreadCount === 0 || markAllAsReadMutation.isPending
            }
          >
            <CheckCheck size={17} />
            Mark all as read
          </button>
        </div>
      </div>

      <div className="notification-summary-card">
        <div className="notification-summary-icon">
          <Bell size={24} />
        </div>

        <div>
          <h3>{notifications.length} Total Notifications</h3>
          <p>
            You have {unreadCount} unread notification
            {unreadCount === 1 ? "" : "s"}.
          </p>
        </div>
      </div>

      <div className="notifications-list-card">
        <div className="notifications-list-header">
          <h2>All Notifications</h2>
          <span>{notifications.length} notifications</span>
        </div>

        {isLoading ? (
          <div className="notification-page-message">
            Loading notifications...
          </div>
        ) : isError ? (
          <div className="notification-page-message error">
            Unable to load notifications. Please try again.
            <button onClick={() => refetch()}>Retry</button>
          </div>
        ) : notifications.length === 0 ? (
          <div className="notification-page-empty">
            <Bell size={42} />
            <h3>No notifications yet</h3>
            <p>
              Your budget alerts and savings goal updates will appear here.
            </p>
          </div>
        ) : (
          <div className="notifications-full-list">
            {notifications.map((notification) => (
              <div
                key={notification.id}
                className={`notification-full-item ${
                  notification.isRead ? "read" : "unread"
                }`}
              >
                <div className={getNotificationClass(notification.type)}>
                  {getNotificationIcon(notification.type)}
                </div>

                <div className="notification-full-content">
                  <div className="notification-full-title-row">
                    <h3>{notification.title}</h3>

                    {!notification.isRead && (
                      <span className="notification-unread-label">
                        New
                      </span>
                    )}
                  </div>

                  <p>{notification.message}</p>

                  <span className="notification-full-date">
                    {formatDate(notification.createdAt)}
                  </span>
                </div>

                <div className="notification-full-actions">
                  {!notification.isRead && (
                    <button
                      className="notification-action-read"
                      onClick={() =>
                        markAsReadMutation.mutate(notification.id)
                      }
                      disabled={markAsReadMutation.isPending}
                      title="Mark as read"
                    >
                      <Check size={17} />
                    </button>
                  )}

                  <button
                    className="notification-action-delete"
                    onClick={() =>
                      deleteMutation.mutate(notification.id)
                    }
                    disabled={deleteMutation.isPending}
                    title="Delete notification"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default Notifications;