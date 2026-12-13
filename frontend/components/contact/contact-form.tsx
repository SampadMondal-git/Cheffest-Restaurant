import { useState } from "react";
import { sendFeedback, sendMessage, type ContactFormData, type FeedbackFormData } from "../../api/feedback";
import { useConfirmation } from "../../src/contexts/useConfirmation";

function ContactForm() {

    type Form = {
        name: string
        email: string
        phone: string
        city: string
        subject: string
        message: string
    }

    const initialForm: Form = {
        name: "",
        email: "",
        phone: "",
        city: "",
        subject: "",
        message: ""
    }
    const [form, setForm] = useState<Form>(initialForm)
    const [submissionType, setSubmissionType] = useState<"message" | "feedback">("feedback")
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [submitError, setSubmitError] = useState("")

    const { setType } = useConfirmation();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        setSubmitError("");

        try {
            if (submissionType === "feedback") {
                const feedback: FeedbackFormData = {
                    name: form.name,
                    email: form.email,
                    city: form.city,
                    subject: form.subject,
                    message: form.message,
                };
                await sendFeedback(feedback);
            } else {
                const contact: ContactFormData = {
                    name: form.name,
                    email: form.email,
                    phone: form.phone,
                    subject: form.subject,
                    message: form.message,
                };
                await sendMessage(contact);
            }

            setForm(initialForm);
            setType("feedback");
        } catch (error) {
            console.error(error);
            setSubmitError("We couldn't send your submission. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    };


    return (
        <div className="flex w-full flex-col items-center justify-center px-4 py-8 text-center sm:px-6 lg:px-8">
            <div className="w-full max-w-3xl flex flex-col gap-6 rounded-md border border-orange-100 bg-[#fff6ea] p-6 shadow-lg sm:p-8 lg:p-12">
                <div className="relative mx-auto w-fit px-4 text-center">
                    {/* Top-left corner */}
                    <span className="absolute -left-2 -top-2 h-5 w-5 border-l-2 border-t-2 border-[#ff9900]" />

                    {/* Bottom-right corner */}
                    <span className="absolute -bottom-2 -right-2 h-5 w-5 border-b-2 border-r-2 border-[#ff9900]" />

                    <div className="flex items-center justify-center gap-3">
                        <span className="h-px w-8 bg-[#ff9900]" />

                        <h3 className="text-xs font-semibold uppercase tracking-[0.35em] text-[#ff9900] sm:text-sm">
                            Contact Us
                        </h3>

                        <span className="h-px w-8 bg-[#ff9900]" />
                    </div>

                    <h1 className="mt-5 text-center text-2xl font-bold sm:text-2xl lg:text-3xl">
                        {submissionType === "feedback" ? "We Value Your Feedback" : "Send Us a Message"}
                    </h1>
                </div>

                <div className="w-full">
                    <form className="grid grid-cols-1 gap-4 sm:grid-cols-2" onSubmit={handleSubmit}>
                        <fieldset className="flex gap-2 sm:col-span-2" aria-label="Submission type">
                            {(["message", "feedback"] as const).map((type) => (
                                <label
                                    key={type}
                                    className={`flex-1 cursor-pointer rounded-md border px-4 py-3 font-medium capitalize transition ${
                                        submissionType === type
                                            ? "border-[#ff9900] bg-white text-[#ff8800]"
                                            : "border-gray-300 bg-orange-50 text-gray-700 hover:border-orange-300"
                                    }`}
                                >
                                    <input
                                        type="radio"
                                        name="submissionType"
                                        value={type}
                                        checked={submissionType === type}
                                        onChange={() => setSubmissionType(type)}
                                        className="sr-only"
                                    />
                                    {type}
                                </label>
                            ))}
                        </fieldset>
                        <blockquote className="relative overflow-hidden rounded-xl border border-orange-200 bg-linear-to-r from-orange-50 to-white px-5 py-4 text-left sm:col-span-2" role="note">
                            <span className="absolute left-3 top-1 text-4xl font-serif leading-none text-[#ff9900]/30" aria-hidden="true">
                                “
                            </span>
                            <p className="relative pl-7 text-sm leading-6 text-gray-600">
                                Use <span className="font-semibold text-gray-900">Message</span> for questions or direct inquiries.
                                For suggestions or opinions, please use <span className="font-semibold text-gray-900">Feedback</span>.
                            </p>
                            <span className="absolute bottom-1 right-4 text-4xl font-serif leading-none text-[#ff9900]/30" aria-hidden="true">
                                ”
                            </span>
                        </blockquote>
                        <input
                            type="text"
                            placeholder="Name"
                            name="name"
                            value={form.name}
                            className="border border-gray-300 rounded-md px-4 py-3 focus:outline-none focus:ring-2 focus:ring-orange-400"
                            onChange={(e) => setForm({ ...form, name: e.target.value })}
                            required
                        />

                        <input
                            type="email"
                            placeholder="Email"
                            name="email"
                            value={form.email}
                            className="border border-gray-300 rounded-md px-4 py-3 focus:outline-none focus:ring-2 focus:ring-orange-400"
                            onChange={(e) => setForm({ ...form, email: e.target.value })}
                            required
                        />

                        <input
                            type="text"
                            placeholder="Subject"
                            name="subject"
                            value={form.subject}
                            className="border border-gray-300 rounded-md px-4 py-3 focus:outline-none focus:ring-2 focus:ring-orange-400"
                            onChange={(e) => setForm({ ...form, subject: e.target.value })}
                            required={submissionType === "feedback"}
                        />

                        {submissionType === "feedback" ? (
                            <input
                                type="text"
                                placeholder="City"
                                name="city"
                                value={form.city}
                                className="border border-gray-300 rounded-md px-4 py-3 focus:outline-none focus:ring-2 focus:ring-orange-400"
                                onChange={(e) => setForm({ ...form, city: e.target.value })}
                                required
                            />
                        ) : (
                            <input
                                type="tel"
                                placeholder="Phone (Optional)"
                                name="phone"
                                value={form.phone}
                                className="border border-gray-300 rounded-md px-4 py-3 focus:outline-none focus:ring-2 focus:ring-orange-400"
                                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                            />
                        )}

                        <textarea
                            placeholder="Message"
                            name="message"
                            value={form.message}
                            rows={5}
                            className="sm:col-span-2 w-full border border-gray-300 rounded-md px-4 py-3 resize-none focus:outline-none focus:ring-2 focus:ring-orange-400"
                            onChange={(e) => setForm({ ...form, message: e.target.value })}
                            required
                        />

                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="mt-4 bg-[#ff9900] text-white font-semibold py-3 rounded-md hover:bg-[#ff8800] transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 sm:col-span-2"
                        >
                            {isSubmitting ? "Sending..." : submissionType === "feedback" ? "Submit Feedback" : "Send Message"}
                        </button>
                        {submitError && (
                            <p role="alert" className="text-sm text-red-600 sm:col-span-2">
                                {submitError}
                            </p>
                        )}
                    </form>
                </div>
            </div>
        </div>
    );
}

export default ContactForm;
