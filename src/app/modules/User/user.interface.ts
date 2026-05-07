export type TCreateUserInput = {
    companyId: string;
    name: string;
    email: string;
    phone?: string;
    password: string;
    role?: "MANAGER" | "TECHNICIAN";
    color?: string;
    specialty?: string;
    generatedTechnicianId?: string;

    address?: string,
    SocialInsuranceNumber?: string,
    joiningDate?: Date,
    workSchedule?: string,
    notes?: string

};

export interface IUserFilterRequest {
    searchTerm?: string;
    role?: string;
    status?: string;
}

export type TUser = {
    name: string;
    email: string;
    phone: string;
    role: string;
};
