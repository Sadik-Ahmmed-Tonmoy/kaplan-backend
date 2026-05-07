import { z } from "zod";

const createVehicleValidationSchema = z.object({
  body: z.object({
    vehicleName: z
      .string({
        required_error: "Vehicle name is required",
      })
      .min(1, "Vehicle name is required"),
    vehicleBrand: z
      .string({
        required_error: "Vehicle brand is required",
      })
      .min(1, "Vehicle brand is required"),
    vehicleModel: z
      .string({
        required_error: "Vehicle model is required",
      })
      .min(1, "Vehicle model is required"),
    vehiclePlate: z
      .string({
        required_error: "Vehicle plate is required",
      })
      .min(1, "Vehicle plate is required"),
    vehicleChassisNumber: z
      .string({
        required_error: "Vehicle chassis number is required",
      })
      .min(1, "Vehicle chassis number is required"),
    mileage: z
      .string({
        required_error: "Mileage is required",
      })
      .min(1, "Mileage is required"),

    serviceTime: z.string().optional(),
    lastService: z.coerce.date().optional(),

    // message: z
    //   .string({
    //     required_error: "Message is required",
    //   })
    //   .min(1, "Message is required"),

    vehicleStatus: z.enum(["ACTIVE", "INACTIVE"]).optional(),
    companyId: z
      .string({
        required_error: "Company ID is required",
      })
      .min(1, "Company ID is required"),
  }),
});

const updateVehicleValidationSchema = z.object({
  body: z.object({
    vehicleName: z.string().optional(),
    vehicleBrand: z.string().optional(),
    vehicleModel: z.string().optional(),
    vehiclePlate: z.string().optional(),
    vehicleChassisNumber: z.string().optional(),
    serviceTime: z.string().optional(),
    lastService: z.coerce.date().optional(),
    mileage: z.string().optional(),
    // message: z.string().optional(),
    vehicleStatus: z.enum(["ACTIVE", "INACTIVE"]).optional(),
    companyId: z.string().optional(),
  }),
});

const vehicleStatusUpdateValidationSchema = z.object({
  body: z.object({
    status: z.enum(["ACTIVE", "INACTIVE"], {
      required_error: "Status is required",
    }),
  }),
});

export const VehicleValidation = {
  createVehicleValidationSchema,
  updateVehicleValidationSchema,
  vehicleStatusUpdateValidationSchema,
};
