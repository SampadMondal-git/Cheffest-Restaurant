import feedbackModel from "../model/feedback.model.js";
import mongoose from "mongoose";
import validator from "validator";

export const addFeedback = async (req, res) => {
    try {
        const name = req.body.name?.trim();
        const email = req.body.email?.trim().toLowerCase();
        const subject = req.body.subject?.trim();
        const city = req.body.city?.trim();
        const message = req.body.message?.trim();

        if (!name || !email || !subject || !city || !message) {
            return res.status(400).json({ message: "Missing required fields" });
        }

        if (!validator.isEmail(email)) {
            return res.status(400).json({ message: "Invalid email" });
        }

        const feedback = new feedbackModel({
            name,
            city,
            email,
            subject,
            message,
        });

        await feedback.save();
        res.status(201).json({ message: "Feedback added successfully" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const getTestimonials = async (req, res) => {
    try {
        const testimonials = await feedbackModel
            .find({ isFeatured: true }, { name: 1, city: 1, message: 1, createdAt: 1, _id: 0 })
            .sort({ createdAt: -1 })
            .limit(12)
            .lean();

        return res.status(200).json({ data: testimonials });
    } catch (error) {
        return res.status(500).json({ message: "Failed to fetch testimonials" });
    }
};

export const updateFeedbackFeatured = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: "Invalid feedback ID" });
        }
        if (typeof req.body.isFeatured !== "boolean") {
            return res.status(400).json({ message: "isFeatured must be a boolean" });
        }

        const feedback = await feedbackModel.findByIdAndUpdate(
            req.params.id,
            { isFeatured: req.body.isFeatured },
            { new: true, runValidators: true }
        );
        if (!feedback) return res.status(404).json({ message: "Feedback not found" });

        return res.status(200).json({ data: feedback });
    } catch (error) {
        console.error("Error updating featured feedback:", error);
        return res.status(500).json({ message: "Internal server error" });
    }
};

export const getAllFeedback = async (req, res) => {
    try {
        const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
        const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
        const status = req.query.status || "all";

        if (!["all", "new", "seen", "reviewed", "under-review", "action-required", "implemented", "archived"].includes(status)) {
            return res.status(400).json({ message: "Invalid communication status" });
        }

        const filter = status === "all"
            ? {}
            : status === "new"
                ? { $or: [{ status: "new" }, { status: { $exists: false } }] }
                : { status };

        const [feedback, total] = await Promise.all([
            feedbackModel.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
            feedbackModel.countDocuments(filter),
        ]);

        res.status(200).json({
            data: feedback,
            pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const updateFeedbackStatus = async (req, res) => {
    try {
        const { status } = req.body;
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: "Invalid feedback ID" });
        }
        if (!["new", "seen", "reviewed", "under-review", "action-required", "implemented", "archived"].includes(status)) {
            return res.status(400).json({ message: "Invalid communication status" });
        }

        const feedback = await feedbackModel.findByIdAndUpdate(
            req.params.id,
            { status },
            { new: true, runValidators: true }
        );
        if (!feedback) return res.status(404).json({ message: "Feedback not found" });

        return res.status(200).json({ data: feedback });
    } catch (error) {
        res.status(500).json({ message: "Internal server error" });
    }
};

export const deleteFeedback = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: "Invalid feedback ID" });
        }

        const feedback = await feedbackModel.findByIdAndDelete(req.params.id);
        if (!feedback) return res.status(404).json({ message: "Feedback not found" });

        return res.status(200).json({ message: "Feedback deleted successfully" });
    } catch (error) {
        console.error("Error deleting feedback:", error);
        return res.status(500).json({ message: "Internal server error" });
    }
};