import express from "express";
import { feedbackLimiter } from "../middleware/rateLimit.middleware.js";
import optionalVerifyJWT from "../middleware/optionalVerifyJWT.middleware.js";
import isAdmin from "../middleware/isAdmin.middleware.js";
import { addFeedback, getAllFeedback, getTestimonials, updateFeedbackStatus, updateFeedbackFeatured, deleteFeedback } from "../controllers/feedback.controller.js";

const router = express.Router();

router.post("/add-feedback", feedbackLimiter, optionalVerifyJWT, addFeedback);

router.get("/get-testimonials", getTestimonials);
router.get("/get-all-feedback", isAdmin, getAllFeedback); // Admin only
router.patch("/:id/status", isAdmin, updateFeedbackStatus);
router.patch("/:id/featured", isAdmin, updateFeedbackFeatured);
router.delete("/:id", isAdmin, deleteFeedback);

export default router;