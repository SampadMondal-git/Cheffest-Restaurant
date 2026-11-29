import apiClient from "./apiClient";
import type { DataResponse, MenuItem } from "./types";

type ItemMutationResponse = {
    message: string;
    data: MenuItem;
};

let cachedItemsRequest: Promise<DataResponse<MenuItem[]>> | null = null;

export const getAllItems = async (): Promise<DataResponse<MenuItem[]>> => {
    if (!cachedItemsRequest) {
        cachedItemsRequest = apiClient
            .get("/items/get-all-items", { withCredentials: true })
            .then((response) => response.data)
            .catch((error) => {
                cachedItemsRequest = null;
                throw error;
            });
    }
    return cachedItemsRequest;
};

export const clearItemsCache = (): void => {
    cachedItemsRequest = null;
};

export const addItem = async (data: FormData): Promise<ItemMutationResponse> => {
    const response = await apiClient.post<ItemMutationResponse>("/items/add-item", data, {
        withCredentials: true,
    });
    clearItemsCache();
    return response.data;
};

export const updateItem = async (id: string, data: FormData): Promise<ItemMutationResponse> => {
    const response = await apiClient.patch<ItemMutationResponse>(`/items/update-item/${id}`, data, {
        withCredentials: true,
    });
    clearItemsCache();
    return response.data;
};

export const deleteItem = async (id: string): Promise<{ message: string }> => {
    const response = await apiClient.delete<{ message: string }>(`/items/delete-item/${id}`, {
        withCredentials: true,
    });
    clearItemsCache();
    return response.data;
};