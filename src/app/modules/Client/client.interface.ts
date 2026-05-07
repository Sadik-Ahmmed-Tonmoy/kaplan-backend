
export type TCreateClientInput = {
  name: string;
  email: string;
  phone?: string;
  password: string;
  role?: "MANAGER" | "TECHNICIAN";
};
