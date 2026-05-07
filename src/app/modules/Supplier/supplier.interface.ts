

export type TSupplier = {
  companyId: string;
  // articleId: string;
  supplierCompanyName: string;
  contactPerson: string;
  supplierEmail: string;
  supplierPhone: string;
  quantity: number;
  pricePerUnit: number;
};




export type TSupplierFilterRequest = {
  searchTerm?: string | undefined;
  supplierEmail?: string | undefined;
  supplierPhone?: string | undefined;
};