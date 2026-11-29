import reservationModel from "../model/reservation.model.js";
import userModel from "../model/user.model.js";
import jwt from "jsonwebtoken";
import { sendReservationConfirmation } from "../services/emailService.js";
import { getTableAvailability, getTableCapacity, getRequiredTableCapacities, hasRequiredTableCapacities, isReservationInPast, isReservationInProgress } from "../services/reservationAvailability.js";

export const getReservationAvailability = async (req, res) => {
  try {
    const { date, time } = req.query;
    if (!date || !time || !/^([01]\d|2[0-3]):([0-5]\d)$/.test(time)) {
      return res.status(400).json({ message: "A valid date and time are required" });
    }

    const reservations = await reservationModel.find({ date, status: { $ne: "cancelled" } });
    const tables = getTableAvailability(reservations, date, time);
    res.status(200).json({ data: tables });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const bookReservation = async (req, res) => {
  try {
    const { name, email, phone, date, time, person, tableNumber: requestedTableNumber, tableNumbers: requestedTableNumbers } = req.body;

    if (!name || !email || !date || !time || !person) {
      return res.status(400).json({ message: "Missing required fields" });
    }
    if (isReservationInPast(date, time)) {
      return res.status(400).json({ message: "Cannot book a reservation for a past date or time" });
    }

    const reservations = await reservationModel.find({ date, status: { $ne: "cancelled" } });
    const tables = getTableAvailability(reservations, date, time);
    const guestCount = Number(person);
    const requiredCapacities = getRequiredTableCapacities(guestCount);
    const requiredTableCount = guestCount > 6 ? 2 : 1;
    let tableNumbers = Array.isArray(requestedTableNumbers)
      ? requestedTableNumbers.map(Number)
      : requestedTableNumber !== undefined
        ? [Number(requestedTableNumber)]
        : [];

    if (tableNumbers.length === 0 && requiredTableCount === 1) {
      const targetCapacity = guestCount <= 2 ? 2 : guestCount <= 4 ? 4 : 6;
      const fallbackTable = tables.find((table) => table.available && getTableCapacity(table.tableNumber) === targetCapacity);
      if (fallbackTable) tableNumbers = [fallbackTable.tableNumber];
    }

    if (
      !Number.isInteger(guestCount) || guestCount < 1 || guestCount > 12 || !requiredCapacities ||
      tableNumbers.length !== requiredTableCount ||
      tableNumbers.some((tableNumber) => !Number.isInteger(tableNumber) || tableNumber < 1 || tableNumber > 12) ||
      new Set(tableNumbers).size !== tableNumbers.length
    ) {
      return res.status(400).json({ message: "Please select the required number of valid tables" });
    }

    if (!hasRequiredTableCapacities(tableNumbers, guestCount)) {
      return res.status(400).json({ message: "Please select the table capacities required for this guest count" });
    }

    if (tableNumbers.some((tableNumber) => !tables[tableNumber - 1]?.available)) {
      return res.status(409).json({ message: "That table is already booked for this time. Please choose another table." });
    }

    const newReservation = new reservationModel({
      user: req.user?.userId,
      name,
      email: email.trim().toLowerCase(),
      phone,
      date,
      time,
      person: guestCount,
      tableNumber: tableNumbers[0],
      tableNumbers,
    });

    await newReservation.save();

    setImmediate(() => {
      sendReservationConfirmation(newReservation)
        .catch((error) => console.error("Reservation confirmation email error:", error));
    });

    res.status(201).json({ message: "Reservation created successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getReservationByUserToken = async (req, res) => {
  try {
    const token = req.headers.authorization?.split(" ")[1] || req.cookies.jwt;

    if (!token) {
      return res.status(401).json({ message: "Token missing" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);

    req.user = decoded;

    if (!req.user.userId) {
      return res.status(403).json({ message: "Invalid or expired token" });
    }

    const user = await userModel.findById(req.user.userId).select("email");

    if (!user) {
      return res.status(403).json({ message: "User not found" });
    }

    const guestReservationFilter = {
      user: null,
      email: user.email.trim(),
    };
    const emailCollation = { locale: "en", strength: 2 };
    const reservations = await reservationModel.find({
      $or: [
        { user: req.user.userId },
        guestReservationFilter,
      ],
    }).collation(emailCollation);

    await reservationModel.updateMany(
      guestReservationFilter,
      { $set: { user: req.user.userId } },
      { collation: emailCollation },
    );

    res.status(200).json({ data: reservations });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const fetchReservationById = async (req, res) => {
  try {
    const { id } = req.params;
    const reservation = await reservationModel.findById(id);
    res.status(200).json({ data: reservation });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
}

export const getAllReservations = async (req, res) => {
  try {
    const reservations = await reservationModel.find().sort({ date: 1 });
    res.status(200).json({ data: reservations });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const getReservationStats = async (req, res) => {
  try {
    const totalReservations = await reservationModel.countDocuments();
    const confirmedReservations = await reservationModel.countDocuments({ status: "confirmed" });
    const cancelledReservations = await reservationModel.countDocuments({ status: "cancelled" });
    const pendingReservations = await reservationModel.countDocuments({ status: { $in: ["pending", undefined] } });

    res.status(200).json({
      data: {
        totalReservations,
        confirmedReservations,
        cancelledReservations,
        pendingReservations,
      },
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const updateReservation = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, phone, date, time, person, status, attendanceStatus } = req.body;

    if (
      name === undefined &&
      email === undefined &&
      phone === undefined &&
      date === undefined &&
      time === undefined &&
      person === undefined &&
      status === undefined &&
      attendanceStatus === undefined
    ) {
      return res.status(400).json({ message: "No fields provided" });
    }

    const reservation = await reservationModel.findById(id);

    if (!reservation) {
      return res.status(404).json({ message: "Reservation not found" });
    }

    if (attendanceStatus !== undefined) {
      if (req.user.role?.toLowerCase().trim() !== "admin") {
        return res.status(403).json({ message: "Only admins can record reservation attendance" });
      }
      if (attendanceStatus !== "present" || reservation.status !== "active") {
        return res.status(400).json({ message: "Only active reservations can be marked present" });
      }
      if (!isReservationInProgress(reservation.date, reservation.time)) {
        return res.status(400).json({ message: "Attendance can only be recorded during the reservation time" });
      }

      reservation.attendanceStatus = "present";
      await reservation.save();
      return res.status(200).json(reservation);
    }

    if (status === "no_show") {
      if (req.user.role?.toLowerCase().trim() !== "admin") {
        return res.status(403).json({ message: "Only admins can close a reservation as no-show" });
      }
      if (reservation.status !== "active" || !isReservationInProgress(reservation.date, reservation.time)) {
        return res.status(400).json({ message: "Only active reservations during their time slot can be closed as no-show" });
      }

      reservation.status = "no_show";
      reservation.attendanceStatus = "not_present";
      await reservation.save();
      return res.status(200).json(reservation);
    }

    const [year, month, day] = reservation.date.split("-").map(Number);
    const [hour, minute] = reservation.time.split(":").map(Number);
    const reservationDateTime = new Date(year, month - 1, day, hour, minute);

    if (status === "cancelled" && new Date() >= reservationDateTime) {
      return res.status(400).json({
        message: "Reservations cannot be cancelled after their start time",
      });
    }

    if (status === "cancelled") {
      reservation.status = "cancelled";
      await reservation.save();

      return res.status(200).json(reservation);
    }

    const editLockStarts = new Date(reservationDateTime.getTime() - 60 * 60 * 1000);

    if (new Date() >= editLockStarts) {
      return res.status(400).json({
        message: "Reservation changes are locked within one hour of the reservation",
      });
    }

    const updatedDate = date ?? reservation.date;
    const updatedTime = time ?? reservation.time;
    if (date !== undefined || time !== undefined) {
      if (isReservationInPast(updatedDate, updatedTime)) {
        return res.status(400).json({ message: "Cannot select a past date or time" });
      }

      const reservations = await reservationModel.find({ date: updatedDate, status: { $ne: "cancelled" } });
      const tables = getTableAvailability(reservations, updatedDate, updatedTime, id);
      const assignedTables = reservation.tableNumbers?.length
        ? reservation.tableNumbers
        : [reservation.tableNumber || tables.find((table) => table.available)?.tableNumber];
      if (!assignedTables[0] || assignedTables.some((tableNumber) => !tables[tableNumber - 1]?.available)) {
        return res.status(409).json({ message: "This table is already booked for the selected time" });
      }
      reservation.tableNumbers = assignedTables;
      reservation.tableNumber = assignedTables[0];
    }

    if (person !== undefined) {
      const updatedPerson = Number(person);
      const assignedTables = reservation.tableNumbers?.length
        ? reservation.tableNumbers
        : reservation.tableNumber ? [reservation.tableNumber] : [];
      const expectedTableCount = updatedPerson > 6 ? 2 : 1;

      if (!Number.isInteger(updatedPerson) || updatedPerson < 1 || updatedPerson > 12) {
        return res.status(400).json({ message: "Invalid guest count" });
      }
      if (
        !getRequiredTableCapacities(updatedPerson) ||
        assignedTables.length !== expectedTableCount ||
        !hasRequiredTableCapacities(assignedTables, updatedPerson)
      ) {
        return res.status(400).json({ message: "The current table assignment does not fit the updated guest count. Please create a new reservation with suitable tables." });
      }
    }

    // ✅ Update fields
    if (name !== undefined) reservation.name = name;
    if (email !== undefined) reservation.email = email;
    if (phone !== undefined && phone !== null && phone.trim() !== "") {
      reservation.phone = phone;
    }
    if (date !== undefined) reservation.date = date;
    if (time !== undefined) reservation.time = time;
    if (person !== undefined) reservation.person = person;

    await reservation.save();

    res.status(200).json(reservation);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};