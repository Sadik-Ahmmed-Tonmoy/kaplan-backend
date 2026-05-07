import { AuditActions } from "@prisma/client";

//  "SUBSCRIBED" | "UNSUBSCRIBED"  | "BLOCKED" | "UNBLOCKED" | "NEW_ORDER"
export type TAudit = {
  action: AuditActions;
  userId: string;
};



export type TCreateAuditInput = {
  action: AuditActions;
  userId: string;
};

export type IAuditFilterRequest = {
    searchTerm?: string | undefined;
    name?: string | undefined;
    companyName ?: string | undefined;
    createdAt?: string | Date | undefined;
};