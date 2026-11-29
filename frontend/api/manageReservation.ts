import apiClient from "./apiClient";
import type { DataResponse, Reservation, ReservationUpdate, TableAvailability } from "./types";

export const BookTable = async (
  name: string,
  email: string,
  person: number,
  time: string,
  date: string,
) => {

  const response = await apiClient.post(
    "/reservation/add-reservation",
    {
      name,
      email,
      person,
      time,
      date,
    },
    {
      withCredentials: true,
    }
  );

  return response.data;
};

export const BookTableForm = async (
  name: string,
  email: string,
  phone: string,
  person: number,
  time: string,
  date: string,
  tableNumbers?: number[],
) => {
  const requestBody: Record<string, unknown> = {
    name,
    email,
    person,
    time,
    date,
  };

  if (tableNumbers?.length) {
    requestBody.tableNumbers = tableNumbers;
    requestBody.tableNumber = tableNumbers[0];
  }

  if (phone) {
    requestBody.phone = phone;
  }

  const response = await apiClient.post(
    "/reservation/add-reservation",
    requestBody,
    {
      withCredentials: true,
    }
  );

  return response.data;
}

export const getReservationAvailability = async (date: string, time: string): Promise<DataResponse<TableAvailability[]>> => {
  const response = await apiClient.get<DataResponse<TableAvailability[]>>("/reservation/availability", {
    params: { date, time },
  });
  return response.data;
};

export const fetchReservation = async (id: string): Promise<DataResponse<Reservation>> => {
  const response = await apiClient.get<DataResponse<Reservation>>(
    `/reservation/fetch-reservation-by-id/${id}`,
    {
      withCredentials: true,
    },
  );
  return response.data;
};

export const getReservationByUserToken = async (): Promise<DataResponse<Reservation[]>> => {
  const response = await apiClient.get<DataResponse<Reservation[]>>(
    "/reservation/get-reservation-by-user",
    {
      withCredentials: true,
    },
  );
  return response.data;
};

export const updateReservation = async (id: string, data: ReservationUpdate): Promise<Reservation | DataResponse<Reservation>> => {
    const response = await apiClient.patch<Reservation | DataResponse<Reservation>>(`/reservation/update-reservation/${id}`, data, {
        withCredentials: true,
    });
    return response.data;
};

export const getAllReservations = async (): Promise<DataResponse<Reservation[]>> => {
    const response = await apiClient.get<DataResponse<Reservation[]>>("/reservation/get-all-reservations", {
        withCredentials: true,
    });
    return response.data;
};

export const getReservationStats = async (): Promise<DataResponse<Record<string, number>>> => {
    const response = await apiClient.get<DataResponse<Record<string, number>>>("/reservation/get-reservation-stats", {
        withCredentials: true,
    });
    return response.data;
};