import { OrderSource, OrderStatus } from "@prisma/client";

export type TOrder = {
  isPaid: boolean;
  generatedOrderId: string;
  orderStatus: OrderStatus;
  price: number;
  date: Date;
  source: OrderSource;
  startTime?: Date;
  endTime?: Date;
  damageImages?: string[];
  articleId: string;
  vehicleId: string;
  technicianId: string;
  customerId: string;
  serviceId: string;
  companyId: string;
};


export type TOrderFilterRequest = {
  searchTerm?: string | undefined;
  isPaid?: boolean | undefined;
  generatedOrderId?: string | undefined;
  orderStatus?: string | undefined;
  price?: number | undefined;
  date?: Date | undefined;
  source?: OrderSource | undefined;
  startTime?: Date | undefined;
  endTime?: Date | undefined;
  articleId?: string | undefined;
  vehicleId?: string | undefined;
  technicianId?: string | undefined;
  customerId?: string | undefined;
  serviceId?: string | undefined;
  companyId?: string | undefined;
};