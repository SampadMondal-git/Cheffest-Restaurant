export const TABLE_COUNT = 12;
export const RESERVATION_DURATION_MINUTES = 60;
export const TABLE_CAPACITIES = [2, 2, 4, 6, 2, 2, 4, 6, 2, 2, 4, 6];

export const getTableCapacity = (tableNumber) => TABLE_CAPACITIES[tableNumber - 1] || 2;

export const getRequiredTableCapacities = (guestCount) => {
  if (guestCount <= 2) return [2];
  if (guestCount <= 4) return [4];
  if (guestCount <= 6) return [6];
  if (guestCount <= 8) return [6, 2];
  if (guestCount <= 10) return [6, 4];
  if (guestCount <= 12) return [6, 6];
  return null;
};

export const hasRequiredTableCapacities = (tableNumbers, guestCount) => {
  const requiredCapacities = getRequiredTableCapacities(guestCount);
  if (!requiredCapacities || !Array.isArray(tableNumbers) || tableNumbers.length !== requiredCapacities.length) {
    return false;
  }

  const selectedCapacities = tableNumbers.map(getTableCapacity).sort((left, right) => left - right);
  return selectedCapacities.every((capacity, index) => capacity === [...requiredCapacities].sort((left, right) => left - right)[index]);
};

export const isReservationInPast = (date, time, now = new Date()) => {
  const [year, month, day] = date.split("-").map(Number);
  const [hours, minutes] = time.split(":").map(Number);
  const reservationDate = new Date(year, month - 1, day, hours, minutes);
  return reservationDate < now;
};

export const isReservationInProgress = (date, time, now = new Date()) => {
  const [year, month, day] = date.split("-").map(Number);
  const [hours, minutes] = time.split(":").map(Number);
  const reservationStart = new Date(year, month - 1, day, hours, minutes);
  const reservationEnd = new Date(reservationStart.getTime() + RESERVATION_DURATION_MINUTES * 60 * 1000);
  return now >= reservationStart && now < reservationEnd;
};

const toMinutes = (time) => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
};

export const getTableAvailability = (reservations, date, time, excludeId) => {
  const requestedStart = toMinutes(time);
  const requestedEnd = requestedStart + RESERVATION_DURATION_MINUTES;
  const tables = Array.from({ length: TABLE_COUNT }, (_, index) => ({
    tableNumber: index + 1,
    available: true,
    bookedUntil: null,
  }));

  const overlapping = reservations
    .filter((reservation) =>
      !["cancelled", "no_show"].includes(reservation.status) &&
      reservation.date === date &&
      (!excludeId || reservation._id?.toString() !== excludeId.toString()) &&
      reservation.time &&
      toMinutes(reservation.time) < requestedEnd &&
      requestedStart < toMinutes(reservation.time) + RESERVATION_DURATION_MINUTES
    )
    .sort((left, right) => {
      const leftHasTables = Boolean(left.tableNumbers?.length || left.tableNumber);
      const rightHasTables = Boolean(right.tableNumbers?.length || right.tableNumber);
      if (leftHasTables !== rightHasTables) {
        return leftHasTables ? -1 : 1;
      }
      return toMinutes(left.time) - toMinutes(right.time);
    });

  overlapping.forEach((reservation) => {
    const assignedTables = reservation.tableNumbers?.length
      ? reservation.tableNumbers
      : [reservation.tableNumber || tables.find((table) => table.available)?.tableNumber];
    const bookedUntil = `${String(Math.floor((toMinutes(reservation.time) + RESERVATION_DURATION_MINUTES) / 60) % 24).padStart(2, "0")}:${String((toMinutes(reservation.time) + RESERVATION_DURATION_MINUTES) % 60).padStart(2, "0")}`;

    assignedTables.filter(Boolean).forEach((tableNumber) => {
      const table = tables[tableNumber - 1];
      if (table) {
        table.available = false;
        table.bookedUntil = bookedUntil;
      }
    });
  });

  return tables;
};