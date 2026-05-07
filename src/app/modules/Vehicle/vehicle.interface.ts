import { VehicleStatus } from "@prisma/client";

export type TVehicle = {
  id: string;
  companyId: string;
  vehicleName: string;
  vehicleBrand: string;
  vehicleModel: string;
  vehiclePlate: string;
  mileage: string;
  vehicleChassisNumber: string;
  serviceTime: string;
  lastService: string;
  // message?: string;
  vehicleStatus: VehicleStatus;
};

export type IVehicleFilterRequest = {
  searchTerm?: string | undefined;
  vehicleName?: string | undefined;
  mileage?: string | undefined;
  vehicleBrand?: string | undefined;
  vehicleModel?: string | undefined;
  vehiclePlate?: string | undefined;
  vehicleChassisNumber?: string | undefined;
  vehicleStatus?: string | undefined;
};
