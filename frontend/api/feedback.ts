import apiClient from "./apiClient";

export type ContactFormData = {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
};

export type FeedbackFormData = {
  name: string;
  email: string;
  city?: string;
  subject: string;
  message: string;
};

export type Testimonial = {
  name: string;
  city?: string;
  message: string;
  createdAt: string;
};

export const getTestimonials = async (): Promise<Testimonial[]> => {
  const response = await apiClient.get<{ data: Testimonial[] }>("/feedback/get-testimonials");
  return response.data.data;
};

export const sendMessage = async (data: ContactFormData) => {
  const response = await apiClient.post("/contact/add-contact", data, {
    withCredentials: true,
  });

  return response.data;
};

export const sendFeedback = async (data: FeedbackFormData) => {
  const response = await apiClient.post("/feedback/add-feedback", data, {
    withCredentials: true,
  });

  return response.data;
};
