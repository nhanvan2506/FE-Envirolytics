import apiClient from './apiClient';

export interface CampaignPayload extends Record<string, unknown> {
    title: string;
    description: string;
    region_id: number;
    categories: string;
    start_at: string;
    end_at: string;
    status?: string;
}

export type CampaignStatus =
    | 'draft'
    | 'published'
    | 'in_progress'
    | 'completed'
    | 'cancelled'
    | 'archived';
export type ActivityStatus =
    | 'planned'
    | 'open'
    | 'in_progress'
    | 'completed'
    | 'cancelled';

export const CAMPAIGN_STATUS_TRANSITIONS: Record<
    CampaignStatus,
    CampaignStatus[]
> = {
    draft: ['published'],
    published: ['completed', 'cancelled'],
    in_progress: [],
    completed: [],
    cancelled: [],
    archived: [],
};

export const ACTIVITY_STATUS_TRANSITIONS: Record<
    ActivityStatus,
    ActivityStatus[]
> = {
    planned: ['open', 'cancelled', 'completed'],
    open: ['cancelled', 'completed'],
    in_progress: [],
    completed: [],
    cancelled: [],
};

export interface CampaignResponse extends CampaignPayload {
    id: string;
    status?: CampaignStatus;
    creator_gov_id?: string;
    creator_id?: string;
    creator_name?: string;
    created_by?: {
        id: string;
        name: string;
    };
    created_at?: string;
    updated_at?: string;
}

export interface ActivityStatusTransitionResponse {
    id: string;
    status: ActivityStatus;
    [key: string]: unknown;
}

export const getCampaign = async (id: string): Promise<CampaignResponse> => {
    const response = await apiClient.get<CampaignResponse>(`/campaign/${id}/`);
    return response.data;
};

export const transitionCampaignStatus = async (
    id: string,
    targetStatus: CampaignStatus
): Promise<CampaignResponse> => {
    const response = await apiClient.post<CampaignResponse>(
        `/campaign/${id}/status/${targetStatus}/`
    );
    return response.data;
};

export const transitionActivityStatus = async (
    campaignId: string,
    activityId: string,
    targetStatus: ActivityStatus
): Promise<ActivityStatusTransitionResponse> => {
    const response = await apiClient.post<ActivityStatusTransitionResponse>(
        `/campaign/${campaignId}/activity/${activityId}/status/${targetStatus}/`
    );
    return response.data;
};

export const createCampaign = async (
    payload: CampaignPayload
): Promise<CampaignResponse> => {
    const response = await apiClient.post<CampaignResponse>(
        '/campaign/create/',
        payload
    );
    return response.data;
};

export const updateCampaign = async (
    id: string,
    payload: Partial<CampaignPayload>
): Promise<CampaignResponse> => {
    const response = await apiClient.patch<CampaignResponse>(
        `/campaign/${id}/`,
        payload
    );
    return response.data;
};
