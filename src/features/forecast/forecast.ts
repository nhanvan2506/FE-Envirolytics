import apiClient from '../../services/apiClient';

export interface ForecastResponse {
    province: string;
    created_at: string;
    forecast_horizon_hours: number;
    forecast_horizon_days: number;
    latest_observation_timestamp: string;
    temperature: number[];
    rain_probability: number[];
    rain_class: number[];
    predictions: Array<{
        province: string;
        created_at: string;
        target_timestamp: string;
        horizon_hour: number;
        temperature: number;
        rain_probability: number;
        rain_class: number;
    }>;
}

export interface AirForecastResponse {
    forecast_id: string;
    province: string;
    created_at: string;
    forecast_horizon_hours: number;
    forecast_horizon_days: number;
    latest_observation_timestamp: string;
    aqi: number[];
    predictions: Array<{
        forecast_id: string;
        province: string;
        created_at: string;
        forecast_horizon_hours: number;
        forecast_horizon_days: number;
        latest_observation_timestamp: string;
        target_timestamp: string;
        horizon_hour: number;
        aqi: number;
    }>;
}

export const getForecast = async (
    province: string
): Promise<ForecastResponse> => {
    const response = await apiClient.get<ForecastResponse>('/forecast/', {
        params: { province_name: province },
    });

    return response.data;
};

export const postForecast = async (
    province: string
): Promise<ForecastResponse> => {
    const response = await apiClient.post<ForecastResponse>('/forecast/', {
        province: province,
    });

    return response.data;
};

export const getAirForecast = async (
    province: string
): Promise<AirForecastResponse> => {
    const response = await apiClient.get<AirForecastResponse>(
        '/forecast/air/',
        {
            params: { province_name: province },
        }
    );

    return response.data;
};

export const postAirForecast = async (
    province: string
): Promise<AirForecastResponse> => {
    const response = await apiClient.post<AirForecastResponse>(
        '/forecast/air/',
        {
            province,
        }
    );

    return response.data;
};
