import apiClient from "./apiClient";

type PostReviewResponse = {
  message: string;
  averageRating: number;
  reviewCount: number;
};

export const getReviewsByItemId = async (itemId: string) => {
  if (!itemId) {
    throw new Error("Item ID is required");
  }

  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await apiClient.get(`/reviews/${itemId}`);
      return response.data;
    } catch (error) {
      lastError = error;
      const status = (error as { response?: { status?: number } }).response?.status;
      const shouldRetry = !status || status >= 500;
      if (!shouldRetry || attempt === 2) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, 300 * (attempt + 1)));
    }
  }
  throw lastError;
};

export const postReview = async (
  itemId: string,
  rating: number,
  comment: string
): Promise<PostReviewResponse> => {
  const response = await apiClient.post<PostReviewResponse>(
    `/reviews/${itemId}`,
    { rating, comment },
    {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token") || sessionStorage.getItem("token")}`,
      },
    }
  );
  return response.data;
};

export const deleteReview = async (reviewId: string) => {
  const response = await apiClient.delete(`/reviews/${reviewId}`, {
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token") || sessionStorage.getItem("token")}`,
    },
  });
  return response.data;
};
