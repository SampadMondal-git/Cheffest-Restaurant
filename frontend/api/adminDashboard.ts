import apiClient from "./apiClient";
import type { User } from "./types";

export type CommunicationKind = "contact" | "feedback";
export type CommunicationStatus =
    | "new"
    | "seen"
    | "in-progress"
    | "replied"
    | "resolved"
    | "closed"
    | "reviewed"
    | "under-review"
    | "action-required"
    | "implemented"
    | "archived";
export type CommunicationStatusFilter = CommunicationStatus | "all";

export type CommunicationRecord = {
    _id: string;
    name: string;
    email: string;
    phone?: string;
    city?: string;
    subject?: string;
    message: string;
    isFeatured?: boolean;
    status?: CommunicationStatus;
    createdAt?: string;
};

export type CommunicationPage = {
    data: CommunicationRecord[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
};

type DashboardCommunicationPage = {
    data: CommunicationRecord[];
};

export const getCommunications = async (
    kind: CommunicationKind,
    status: CommunicationStatusFilter,
    page: number,
    limit = 20,
): Promise<CommunicationPage> => {
    const route = kind === "contact" ? "/contact/get-all-contacts" : "/feedback/get-all-feedback";
    const response = await apiClient.get(route, {
        params: { status, page, limit },
        withCredentials: true,
    });
    return response.data;
};

export const updateCommunicationStatus = async (
    kind: CommunicationKind,
    id: string,
    status: CommunicationStatus,
): Promise<CommunicationRecord> => {
    const route = kind === "contact" ? "/contact" : "/feedback";
    const response = await apiClient.patch(`${route}/${id}/status`, { status }, {
        withCredentials: true,
    });
    return response.data.data;
};

export const deleteCommunication = async (
    kind: CommunicationKind,
    id: string,
): Promise<void> => {
    const route = kind === "contact" ? "/contact" : "/feedback";
    await apiClient.delete(`${route}/${id}`, { withCredentials: true });
};

export const updateFeedbackFeatured = async (
    id: string,
    isFeatured: boolean,
): Promise<CommunicationRecord> => {
    const response = await apiClient.patch(
        `/feedback/${id}/featured`,
        { isFeatured },
        { withCredentials: true },
    );
    return response.data.data;
};

// Get all contacts (admin only)
export const getAllContacts = async (): Promise<DashboardCommunicationPage> => {
    const response = await apiClient.get<DashboardCommunicationPage>("/contact/get-all-contacts", {
        withCredentials: true,
    });
    return response.data;
};

// Get all feedback (admin only)
export const getAllFeedback = async (): Promise<DashboardCommunicationPage> => {
    const response = await apiClient.get<DashboardCommunicationPage>("/feedback/get-all-feedback", {
        withCredentials: true,
    });
    return response.data;
};

// Get dashboard summary stats
export const getDashboardStats = async (): Promise<{
    orders: unknown;
    contacts: unknown[];
    feedback: unknown[];
    reservations: unknown;
    users: User[];
}> => {
    try {
        const [orders, contacts, feedback, reservations, users] = await Promise.all([
            apiClient.get("/order/get-order-stats", { withCredentials: true }),
            getAllContacts(),
            getAllFeedback(),
            apiClient.get("/reservation/get-reservation-stats", { withCredentials: true }),
            apiClient.get("/user/get-all-users", { withCredentials: true }),
        ]);

        return {
            orders: orders.data,
            contacts: contacts.data ?? [],
            feedback: feedback.data ?? [],
            reservations: reservations.data,
            users: users.data.users,
        };
    } catch (error) {
        console.error("Error fetching dashboard stats:", error);
        return {
            orders: {},
            contacts: [],
            feedback: [],
            reservations: {},
            users: [],
        };
    }
};
