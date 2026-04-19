import apiClient from "../../services/apiClient";

interface ForecastResponse {
  province: string;
  created_at: string;
  forecast_horizon_hours: number;
  forecast_horizon_days: number;
  latest_observation_timestamp: string;
  temperature: number[];
  rain_probability: number[];  // Fixed name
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

export const getForecast = async (province: string) => {
  const response = await apiClient.get(
    `/forecast/?province_name=${province}`
  );

  return response.data;
};

export const postForecast = async (province: string): Promise<ForecastResponse> => {
  const response = await apiClient.post<ForecastResponse>("/forecast/", {
    province: province,
  });

  return response.data;
};