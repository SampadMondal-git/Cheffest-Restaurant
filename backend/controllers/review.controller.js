import Review from "../model/review.model.js";
import Item from "../model/item.model.js";
import mongoose from "mongoose";

export const postReview = async (req, res) => {
    try {
        const userId = req.user && req.user.userId;
        const { rating, comment } = req.body;
        const { itemId } = req.params;

        if (!mongoose.isValidObjectId(itemId)) {
            return res.status(400).json({ message: "Invalid item ID." });
        }

        const numericRating = Number(rating);
        if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
            return res.status(400).json({ message: "Rating is required and must be a number between 1 and 5." });
        }

        if (!await Item.exists({ _id: itemId })) {
            return res.status(404).json({ message: "Item not found." });
        }

        const review = new Review({
            user: userId,
            item: itemId,
            rating: numericRating,
            comment: typeof comment === "string" ? comment.trim() : "",
        });

        await review.save();

        const reviews = await Review.find({ item: itemId });

        const total = reviews.reduce((acc, r) => acc + r.rating, 0);

        const average = reviews.length ? (total / reviews.length).toFixed(2) : "0.00";

        await Item.findByIdAndUpdate(itemId, {
            averageRating: average,
            reviewCount: reviews.length,
        });

        res.status(201).json({
            message: "Review added",
            averageRating: Number(average),
            reviewCount: reviews.length,
        });
    } catch (error) {
        console.error("Post review error:", error);
        return res.status(500).json({ message: "Internal server error" });
    }
};

export const deleteReview = async (req, res) => {
    try {
        const { reviewId } = req.params;

        if (!mongoose.isValidObjectId(reviewId)) {
            return res.status(400).json({ message: "Invalid review ID." });
        }

        const review = await Review.findById(reviewId);

        if (!review) {
            return res.status(404).json({ message: "Review not found" });
        }

        const itemId = review.item;

        await review.deleteOne();

        const stats = await Review.aggregate([
            { $match: { item: itemId } },
            {
                $group: {
                    _id: "$item",
                    averageRating: { $avg: "$rating" },
                    reviewCount: { $sum: 1 }
                }
            }
        ]);

        const averageRating = stats.length
            ? Number(stats[0].averageRating.toFixed(2))
            : 0;

        const reviewCount = stats.length ? stats[0].reviewCount : 0;

        await Item.findByIdAndUpdate(itemId, {
            averageRating,
            reviewCount,
        });

        res.status(200).json({
            message: "Review deleted",
            averageRating,
        });

    } catch (error) {
        console.error("Delete review error:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

export const getReviewsByItemId = async (req, res) => {
    try {
        const { itemId } = req.params;

        if (!mongoose.isValidObjectId(itemId)) {
            return res.status(400).json({ message: "Invalid item ID." });
        }

        const reviews = await Review.find({ item: itemId })
            .populate("user", "name email")
            .sort({ createdAt: -1 })
            .lean();

        res.status(200).json({ data: reviews });
    } catch (error) {
        console.error("Get reviews error:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};