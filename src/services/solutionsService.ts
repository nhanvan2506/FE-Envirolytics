import apiClient from './apiClient';

export type SolutionsScenarioType =
    | 'AIR_QUALITY'
    | 'RAINFALL'
    | 'TEMPERATURE'
    | 'WIND_SPEED';

export type SolutionsRequestMode = 'DIRECT' | 'FORECAST_REFERENCE';

export interface SolutionsRecommendationCard {
    id: string;
    rank: number;
    title: string;
    summary: string;
    category: string;
    priority: 'Low' | 'Medium' | 'High';
    score: string;
    rationale: string;
    actions: string[];
    inputs_used: Record<string, unknown>;
    trace: {
        generator_model?: string | null;
        judge_model?: string | null;
        severity?: number | null;
        scenario_type?: string | null;
    };
}

export interface SolutionsRecommendationTrace {
    trace_type: string;
    provider_name: string;
    model_name: string;
    status: string;
    latency_ms?: number | null;
    input_payload?: Record<string, unknown>;
    output_payload?: Record<string, unknown>;
    error_message?: string;
}

export interface SolutionsRecommendationResponse {
    request_id: string;
    region_id: number;
    region_name: string;
    forecast_time: string;
    scenario: {
        type: SolutionsScenarioType;
        time_range: string;
        overrides: Record<string, unknown>;
    };
    request_mode: SolutionsRequestMode;
    status: string;
    generation_metadata: Record<string, unknown>;
    latest_error: string;
    cards: SolutionsRecommendationCard[];
    traces: SolutionsRecommendationTrace[];
    created_at: string;
    updated_at: string;
}

export interface GenerateSolutionsPayload extends Record<string, unknown> {
    region_id: number;
    region_name?: string;
    forecast_time?: string;
    scenario_type: SolutionsScenarioType;
    time_range?: string;
    request_mode: SolutionsRequestMode;
    forecast_payload?: Record<string, unknown>;
    forecast_reference?: {
        province_name?: string;
        region_name?: string;
        endpoint?: string;
    };
    scenario_overrides?: Record<string, unknown>;
}

const SOLUTIONS_GENERATE_ENDPOINT = '/solutions/scenarios/evaluate/';
const SOLUTIONS_RECOMMENDATION_DETAIL_ENDPOINT = '/solutions/recommendations';

export async function evaluateScenarioRecommendations(
    payload: GenerateSolutionsPayload
): Promise<SolutionsRecommendationResponse> {
    const response = await apiClient.post<SolutionsRecommendationResponse>(
        SOLUTIONS_GENERATE_ENDPOINT,
        payload
    );
    return response.data;
}

export async function getRecommendationRequest(
    requestId: string
): Promise<SolutionsRecommendationResponse> {
    const response = await apiClient.get<SolutionsRecommendationResponse>(
        `${SOLUTIONS_RECOMMENDATION_DETAIL_ENDPOINT}/${requestId}/`
    );
    return response.data;
}
