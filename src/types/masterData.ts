export type MasterDataType =
    | 'campaign_category'
    | 'activity_category'
    | 'region'
    | 'severity_level';

export interface MasterDataItem {
    id?: string | number;
    type: MasterDataType;
    code: string;
    name: string;
    is_active: boolean;
    sort_order: number;
}

export interface MasterDataListResponse {
    type: MasterDataType;
    items: MasterDataItem[];
}

export type MasterDataPayload = Pick<
    MasterDataItem,
    'type' | 'code' | 'name' | 'is_active' | 'sort_order'
>;
