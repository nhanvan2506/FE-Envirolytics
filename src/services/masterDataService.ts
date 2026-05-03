import type {
    MasterDataItem,
    MasterDataListResponse,
    MasterDataPayload,
    MasterDataType,
} from '../types/masterData';
import apiClient from './apiClient';

export const listMasterData = async (
    type: MasterDataType
): Promise<MasterDataItem[]> => {
    const response = await apiClient.get<MasterDataListResponse>(
        '/campaign/master-data/',
        { params: { type } }
    );

    return response.data.items;
};

export const listAdminMasterData = async (): Promise<MasterDataItem[]> => {
    const response = await apiClient.get<MasterDataItem[]>(
        '/campaign/admin/master-data/'
    );

    return response.data;
};

export const createMasterDataItem = async (
    payload: MasterDataPayload
): Promise<MasterDataItem> => {
    const response = await apiClient.post<MasterDataItem>(
        '/campaign/admin/master-data/',
        payload as Record<string, unknown>
    );

    return response.data;
};

export const updateMasterDataItem = async (
    id: string | number,
    payload: Partial<MasterDataPayload>
): Promise<MasterDataItem> => {
    const response = await apiClient.patch<MasterDataItem>(
        `/campaign/admin/master-data/${id}/`,
        payload as Record<string, unknown>
    );

    return response.data;
};

export const deleteMasterDataItem = async (
    id: string | number
): Promise<void> => {
    await apiClient.delete(`/campaign/admin/master-data/${id}/`);
};
