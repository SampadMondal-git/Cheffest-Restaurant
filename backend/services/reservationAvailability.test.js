import test from "node:test";
import assert from "node:assert/strict";
import { getTableAvailability, getTableCapacity, getRequiredTableCapacities, hasRequiredTableCapacities, isReservationInPast, isReservationInProgress } from "./reservationAvailability.js";

const booking = (overrides = {}) => ({
  _id: "booking-1",
  tableNumber: 1,
  date: "2026-10-28",
  time: "18:30",
  status: "active",
  ...overrides,
});

test("returns twelve tables and marks one-hour overlaps as booked", () => {
  const tables = getTableAvailability([booking()], "2026-10-28", "19:00");

  assert.equal(tables.length, 12);
  assert.deepEqual(tables[0], {
    tableNumber: 1,
    available: false,
    bookedUntil: "19:30",
  });
  assert.equal(tables[1].available, true);
});

test("allows back-to-back bookings and bookings on a different date", () => {
  assert.equal(getTableAvailability([booking()], "2026-10-28", "19:30")[0].available, true);
  assert.equal(getTableAvailability([booking()], "2026-10-29", "19:00")[0].available, true);
});

test("ignores cancelled reservations and the reservation being edited", () => {
  assert.equal(
    getTableAvailability([booking({ status: "cancelled" })], "2026-10-28", "19:00")[0].available,
    true,
  );
  assert.equal(
    getTableAvailability([booking()], "2026-10-28", "19:00", "booking-1")[0].available,
    true,
  );
  assert.equal(
    getTableAvailability([booking({ status: "no_show" })], "2026-10-28", "19:00")[0].available,
    true,
  );
});

test("detects past dates and times using the current local clock", () => {
  const now = new Date(2026, 9, 27, 18, 30);

  assert.equal(isReservationInPast("2026-10-26", "18:30", now), true);
  assert.equal(isReservationInPast("2026-10-27", "18:29", now), true);
  assert.equal(isReservationInPast("2026-10-27", "18:30", now), false);
  assert.equal(isReservationInPast("2026-10-28", "09:00", now), false);
});

test("detects only the one-hour reservation attendance window", () => {
  assert.equal(isReservationInProgress("2026-10-27", "18:30", new Date(2026, 9, 27, 18, 30)), true);
  assert.equal(isReservationInProgress("2026-10-27", "18:30", new Date(2026, 9, 27, 19, 29)), true);
  assert.equal(isReservationInProgress("2026-10-27", "18:30", new Date(2026, 9, 27, 19, 30)), false);
});

test("marks every table in a multi-table reservation as unavailable", () => {
  const tables = getTableAvailability(
    [booking({ tableNumber: 4, tableNumbers: [4, 8] })],
    "2026-10-28",
    "19:00",
  );

  assert.equal(tables[3].available, false);
  assert.equal(tables[7].available, false);
  assert.equal(tables[2].available, true);
});

test("table 7 seats four guests", () => {
  assert.equal(getTableCapacity(7), 4);
});

test("requires a six-seat and two-seat table for eight guests", () => {
  assert.deepEqual(getRequiredTableCapacities(8), [6, 2]);
  assert.equal(hasRequiredTableCapacities([4, 1], 8), true);
  assert.equal(hasRequiredTableCapacities([4, 8], 8), false);
});

test("requires the appropriate pair for larger parties up to twelve", () => {
  assert.equal(hasRequiredTableCapacities([4, 3], 9), true);
  assert.equal(hasRequiredTableCapacities([4, 8], 11), true);
  assert.equal(getRequiredTableCapacities(13), null);
});