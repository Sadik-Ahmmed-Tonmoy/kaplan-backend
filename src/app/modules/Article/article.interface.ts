export type TArticle = {

    supplierId: string;
    companyId: string;
    articleName: string;
    modelNumber: string;
    inventoryAmount: number;
    grossAmount: number;
    installationTime: string;
    pricePerUnit: number;
    // supplier: string;
    note: string;
    services: string[];
};


export type TArticleFilterRequest = {
    searchTerm?: string | undefined;
    articleName?: string | undefined;
    modelNumber?: string | undefined;
    inventoryAmount?: number | undefined;
    grossAmount?: number | undefined;
    installationTime?: string | undefined;
    pricePerUnit?: number | undefined;
    // supplier?: string | undefined;
    note?: string | undefined;
};