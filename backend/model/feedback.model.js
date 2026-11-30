import mongoose from "mongoose";

const feedbackModel = new mongoose.Schema({
    name: {
        type: String,
        required: true,
    },
    city: {
        type: String,
        required: true,
    },
    email: {
        type: String,
        required: true,
    },
    subject: {
        type: String,
        required: true,
    },
    message: {
        type: String,
        required: true,
    },
    isFeatured: {
        type: Boolean,
        default: false,
    },
    status: {
        type: String,
        enum: ["new", "reviewed", "under-review", "action-required", "implemented", "archived", "seen", "replied", "resolved", "in-progress"],
        default: "new",
    },
}, {
    timestamps: true,
});

export default mongoose.model("Feedbacks", feedbackModel);