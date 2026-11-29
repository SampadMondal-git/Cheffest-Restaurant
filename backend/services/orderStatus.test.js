import test from "node:test";
import assert from "node:assert/strict";
import {
  canTransitionOrderStatus,
  getAllowedOrderStatusTransitions,
  isOrderStatusUpdateExpired,
  ORDER_STATUS_UPDATE_WINDOW_MS,
} from "./orderStatus.js";

test("allows only forward order transitions and cancellation before ready", () => {
  assert.equal(canTransitionOrderStatus("pending", "accepted"), true);
  assert.equal(canTransitionOrderStatus("accepted", "preparing"), true);
  assert.equal(canTransitionOrderStatus("preparing", "ready"), true);
  assert.equal(canTransitionOrderStatus("ready", "served"), true);
  assert.equal(canTransitionOrderStatus("preparing", "cancelled"), true);
  assert.equal(canTransitionOrderStatus("pending", "served"), false);
  assert.equal(canTransitionOrderStatus("ready", "cancelled"), false);
});

test("does not allow changing terminal order statuses", () => {
  assert.deepEqual(getAllowedOrderStatusTransitions("served"), []);
  assert.deepEqual(getAllowedOrderStatusTransitions("cancelled"), []);
  assert.equal(canTransitionOrderStatus("served", "pending"), false);
});

test("locks order status changes at 24 hours and rejects invalid timestamps", () => {
  const now = new Date("2026-10-27T18:30:00.000Z");
  const recentOrder = new Date(now.getTime() - ORDER_STATUS_UPDATE_WINDOW_MS + 1);
  const expiredOrder = new Date(now.getTime() - ORDER_STATUS_UPDATE_WINDOW_MS);

  assert.equal(isOrderStatusUpdateExpired(recentOrder, now), false);
  assert.equal(isOrderStatusUpdateExpired(expiredOrder, now), true);
  assert.equal(isOrderStatusUpdateExpired(new Date(now.getTime() + 1), now), true);
  assert.equal(isOrderStatusUpdateExpired("invalid", now), true);
});