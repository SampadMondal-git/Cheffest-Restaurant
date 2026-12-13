import apiClient from "./apiClient";
import type { DataResponse, Order, OrderItemInput } from "./types";

export const getAllOrders = async (): Promise<DataResponse<Order[]>> => {
    const response = await apiClient.get<DataResponse<Order[]>>("/order/get-all-orders", {
        withCredentials: true,
    });
    return response.data;
};

export const getOrderByUserId = async (): Promise<DataResponse<Order[]>> => {
    const response = await apiClient.get<DataResponse<Order[]>>(`/order/get-order-by-user-id`, {
        withCredentials: true,
    });
    return response.data;
};

export const manageOrderStatus = async (id: string, status: string): Promise<DataResponse<Order>> => {
    const response = await apiClient.patch<DataResponse<Order>>(`/order/manage-order/${id}`, {
        status,
    },
        {
            withCredentials: true,
        },
    );
    return response.data;
};

export const cancelOrder = async (id: string): Promise<DataResponse<Order>> => {
    const response = await apiClient.patch<DataResponse<Order>>(`/order/cancel-order/${id}`, {}, {
        withCredentials: true,
    });
    return response.data;
};

export const getOrderStats = async (): Promise<DataResponse<Record<string, number | Order[]>>> => {
    const response = await apiClient.get<DataResponse<Record<string, number | Order[]>>>("/order/get-order-stats", {
        withCredentials: true,
    });
    return response.data;
};

export const createOrder = async (items: OrderItemInput[], tableNumber: number, specialInstructions = "", tipAmount = 0): Promise<DataResponse<Order>> => {
    const response = await apiClient.post<DataResponse<Order>>("/order/add-order", { items, tableNumber, specialInstructions, tipAmount }, {
        withCredentials: true,
    });
    return response.data;
};

export const manageOrderPayment = async (id: string, status: string, method?: string): Promise<DataResponse<Order>> => {
    const response = await apiClient.patch<DataResponse<Order>>(`/order/manage-order-payment/${id}`, {
        status,
        method,
    }, {
        withCredentials: true,
    });
    return response.data;
};