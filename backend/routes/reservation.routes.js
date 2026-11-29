import express from "express";

import verifyJWT from "../middleware/verifyJWT.middleware.js";
import optionalVerifyJWT from "../middleware/optionalVerifyJWT.middleware.js";
import isAdmin from "../middleware/isAdmin.middleware.js";
import { reservationLimiter } from "../middleware/rateLimit.middleware.js";
import { bookReservation, getReservationAvailability, getReservationByUserToken, fetchReservationById, updateReservation, getAllReservations, getReservationStats } from "../controllers/reservation.controller.js";

const router = express.Router();

router.get("/availability", getReservationAvailability);

router.post("/add-reservation", reservationLimiter, optionalVerifyJWT, bookReservation);

router.get("/get-reservation-by-user", verifyJWT, getReservationByUserToken); // chunks route

router.get("/get-all-reservations", isAdmin, getAllReservations); // Admin only

router.get("/get-reservation-stats", isAdmin, getReservationStats); // Admin only

router.get("/fetch-reservation-by-id/:id", verifyJWT, fetchReservationById);

router.patch("/update-reservation/:id", reservationLimiter, verifyJWT, updateReservation);

export default router;