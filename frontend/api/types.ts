export type MenuItem = {
  _id: string;
  name: string;
  description: string;
  price: number;
  category: "starter" | "main-course" | "dessert" | "drink";
  type?: "veg" | "non-veg";
  images: { secure_url: string; public_id: string }[];
  tags: string[];
  isAvailable: boolean;
  averageRating: number;
  reviewCount: number;
};

export type OrderStatus = "pending" | "accepted" | "preparing" | "ready" | "served" | "cancelled";

export type Order = {
  _id: string;
  orderNumber: string;
  status: OrderStatus;
  tableNumber: number;
  totalAmount: number;
  roundOff?: number;
  items: {
    item: string | { name: string };
    nameAtOrder: string;
    priceAtOrder: number;
    quantity: number;
    _id?: string;
  }[];
  payment: { method?: string; status?: string; transactionId?: string; amount?: number }[];
  user: string;
  createdAt: string;
  updatedAt: string;
  tipAmount?: number;
  cGst: number;
  sGst: number;
  gst?: number;
  transactionId?: string;
  __v?: number;
};

export type Reservation = {
  _id: string;
  user?: string | { name: string; email: string };
  name: string;
  email: string;
  phone?: string;
  date: string;
  time: string;
  person: number;
  tableNumber?: number;
  tableNumbers?: number[];
  status?: string;
  attendanceStatus?: "pending" | "present" | "not_present";
  notes?: string;
  createdAt: string;
  updatedAt: string;
};

export type User = {
  _id: string;
  id?: string;
  $oid?: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  position?: string;
  isFirstLogin: boolean;
};

export type ApiMessage = {
  message: string;
  data?: MenuItem | Order | Reservation | User;
};

export type DataResponse<T> = {
  data: T;
};

export type OrderItemInput = {
  item: string;
  quantity: number;
};

export type TableAvailability = {
  tableNumber: number;
  available: boolean;
  bookedUntil: string | null;
};

export type ReservationUpdate = Partial<
  Pick<Reservation, "name" | "email" | "phone" | "date" | "time" | "person" | "attendanceStatus">
> & { status?: string };
