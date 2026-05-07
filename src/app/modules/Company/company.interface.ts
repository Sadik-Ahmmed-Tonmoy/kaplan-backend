export type TCreateCompanyInput = {
  companyEmail: string;
  companyId?: string;
  companyName?: string;
  logo?: string;
  industry?: string;
  website?: string;
  employeesCount?: string;
  companyDescription?: string;
  businessAddress?: string;
  companyPhone?: string;
  taxOrTin?: string;
};

export type ICompanyFilterRequest = {
    searchTerm?: string | undefined;
    companyName ?: string | undefined;
    industry?: string | undefined;
};