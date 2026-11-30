import Contact from "../model/contact.model.js";
import mongoose from "mongoose";
import validator from "validator";

export const postContact = async (req, res) => {
    try {
        const name = req.body.name?.trim();
        const email = req.body.email?.trim().toLowerCase();
        const subject = req.body.subject?.trim();
        const phone = req.body.phone?.trim();
        const message = req.body.message?.trim();

        if (!name || !email || !message) {
            return res.status(400).json({
                message: "Name, email, and message are required",
            });
        }

        if (!validator.isEmail(email)) {
            return res.status(400).json({ message: "Invalid email" });
        }

        if (phone && !validator.isMobilePhone(phone, "en-IN")) {
            return res.status(400).json({ message: "Invalid phone number" });
        }

        if (message.length < 10 || message.length > 1000) {
            return res.status(400).json({
                message: "Message must be between 10 and 1000 characters",
            });
        }

        const contactData = Object.fromEntries(
            Object.entries({
                name,
                email,
                subject,
                phone,
                message,
            }).filter(([_, value]) => value)
        );

        if (req.user && req.user._id) {
            contactData.userId = req.user._id;
            contactData.userType = req.user.role || "customer";
        } else {
            contactData.userType = "guest";
        }

        const newContact = new Contact(contactData);
        await newContact.save();

        return res.status(201).json({
            message: "Contact created successfully",
        });

    } catch (error) {
        console.error("Error creating contact:", error);
        return res.status(500).json({
            message: "Internal server error",
        });
    }
};

export const getAllContacts = async (req, res) => {
    try {
        const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
        const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
        const status = req.query.status || "all";

        if (!["all", "new", "seen", "in-progress", "replied", "resolved", "closed"].includes(status)) {
            return res.status(400).json({ message: "Invalid communication status" });
        }

        const filter = status === "all"
            ? {}
            : status === "new"
                ? { $or: [{ status: "new" }, { status: { $exists: false } }] }
                : { status };

        const [contacts, total] = await Promise.all([
            Contact.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
            Contact.countDocuments(filter),
        ]);

        res.status(200).json({
            data: contacts,
            pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
        });
    } catch (error) {
        console.error("Error fetching contacts:", error);
        res.status(500).json({ message: error.message });
    }
};

export const updateContactStatus = async (req, res) => {
    try {
        const { status } = req.body;
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: "Invalid contact ID" });
        }
        if (!["new", "seen", "in-progress", "replied", "resolved", "closed"].includes(status)) {
            return res.status(400).json({ message: "Invalid communication status" });
        }

        const contact = await Contact.findByIdAndUpdate(
            req.params.id,
            { status },
            { new: true, runValidators: true }
        );
        if (!contact) return res.status(404).json({ message: "Contact not found" });

        return res.status(200).json({ data: contact });
    } catch (error) {
        console.error("Error updating contact status:", error);
        return res.status(500).json({ message: "Internal server error" });
    }
};

export const deleteContact = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: "Invalid contact ID" });
        }

        const contact = await Contact.findByIdAndDelete(req.params.id);
        if (!contact) return res.status(404).json({ message: "Contact not found" });

        return res.status(200).json({ message: "Contact deleted successfully" });
    } catch (error) {
        console.error("Error deleting contact:", error);
        return res.status(500).json({ message: "Internal server error" });
    }
};