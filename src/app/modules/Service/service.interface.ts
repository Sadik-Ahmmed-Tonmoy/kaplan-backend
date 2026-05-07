import { ServiceStatus } from "@prisma/client";

export type TService = {
  companyId: string;
  serviceName: string;
  serviceCategory: string;
  serviceDescription: string;
  estimatedTime: string;
  orderQuantity?: number;
  servicePrice: number;
  serviceStatus: ServiceStatus;
};


export type TServiceFilterRequest = {
  searchTerm?: string | undefined;
  serviceName?: string | undefined;
  serviceCategory?: string | undefined;
  serviceDescription?: string | undefined;
  estimatedTime?: string | undefined;
  orderQuantity?: number | undefined;
  servicePrice?: number | undefined;
  serviceStatus?: string | undefined;
  vehicleId?: string | undefined;
  orderId?: string | undefined;
};