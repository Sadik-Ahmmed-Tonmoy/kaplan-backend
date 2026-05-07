export type IMessageFilterRequest = {
    searchTerm?: string | undefined;
    fullName ?: string | undefined;
    email?: string | undefined;
    phone?: string | undefined;
    subject?: string | undefined;
    message?: string | undefined;
};

export type TMessage = {
  fullName: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
};
