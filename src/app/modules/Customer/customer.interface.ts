import { customerStatus, CustomerType } from "@prisma/client";

export type TCustomer = {
  companyId: string;
  customerName: string;
  customerType: CustomerType;
  customerEmail?: string;
  customerPhone?: string;
  customerAddress?: string;
  customerNotes?: string;
  status: customerStatus;
};

export type ICustomerFilterRequest = {
  searchTerm?: string | undefined;
  customerName?: string | undefined;
  customerType?: string | undefined;
  customerEmail?: string | undefined;
  customerPhone?: string | undefined;
};
