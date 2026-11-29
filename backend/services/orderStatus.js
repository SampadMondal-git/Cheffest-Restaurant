export const ORDER_STATUS_UPDATE_WINDOW_MS = 24 * 60 * 60 * 1000;

const allowedTransitions = {
  pending: ["accepted", "cancelled"],
  accepted: ["preparing", "cancelled"],
  preparing: ["ready", "cancelled"],
  ready: ["served"],
  served: [],
  cancelled: [],
};

export const getAllowedOrderStatusTransitions = (status) =>
  allowedTransitions[status] ?? [];

export const canTransitionOrderStatus = (currentStatus, nextStatus) =>
  getAllowedOrderStatusTransitions(currentStatus).includes(nextStatus);

export const isOrderStatusUpdateExpired = (createdAt, now = new Date()) => {
  const createdAtTime = new Date(createdAt).getTime();
  const age = now.getTime() - createdAtTime;

  return !Number.isFinite(createdAtTime) || age < 0 || age >= ORDER_STATUS_UPDATE_WINDOW_MS;
};