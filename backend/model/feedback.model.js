import mongoose from "mongoose";

const feedbackModel = new mongoose.Schema({
    name: {
        type: String,
        required: true,
    },
    city: {
        type: String,
    },
    email: {
        type: String,
        required: true,
    },
    subject: {
        type: String,
        required: true,
    },
    phone: {
        type: String,
    },
    message: {
        type: String,
        required: true,
    },
    status: {
        type: String,
        enum: ["new", "in-progress", "resolved"],
        default: "new",
    },
}, {
    timestamps: true,
});

export default mongoose.model("Feedbacks", feedbackModel);