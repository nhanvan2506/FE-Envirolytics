import apiClient from "../../../services/apiClient";

export type WhatIfTimeRange = "24hours" | "3days" | "week" | "custom";

export interface RunAqiWhatIfRequest {
  location: string;
  time_range: WhatIfTimeRange;
  custom_days?: number;
  scenario: "Air Quality";
  pm25_adjustment_pct: number;
  pm10_adjustment_pct: number;
}

export interface AqiPredictionPoint {
  timestamp: string;
  aqi: number;
  baseline_aqi: number;
  category: string;
}

export interface AqiWhatIfResponse {
  forecast_id: string;
  province: string;
  created_at: string;
  forecast_horizon_hours: number;
  forecast_horizon_days: number;
  latest_observation_timestamp: string;
  baseline_aqi: number[];
  aqi: number[];
  predictions: AqiPredictionPoint[];
  summary: {
    baseline_avg_aqi: number;
    projected_avg_aqi: number;
    baseline_peak_aqi: number;
    projected_peak_aqi: number;
    baseline_category: string;
    projected_category: string;
    risk_level: string;
    aqi_delta: number;
    pm25_increase_pct: number;
    pm10_increase_pct: number;
  };
}

export interface RunWeatherWhatIfRequest {
  location: string;
  time_range: WhatIfTimeRange;
  custom_days?: number;
  scenario: "Temperature" | "Rainfall";
  adjustment_pct: number;
}

export interface WeatherPredictionPoint {
  timestamp: string;
  temperature: number;
  baseline_temperature: number;
  rain_probability: number;
  baseline_rain_probability: number;
  rain_class: number;
}

export interface WeatherWhatIfResponse {
  forecast_id?: string;
  province: string;
  created_at: string;
  forecast_horizon_hours: number;
  forecast_horizon_days: number;
  latest_observation_timestamp: string;
  baseline_temperature: number[];
  baseline_rain_probability: number[];
  temperature: number[];
  rain_probability: number[];
  rain_class: number[];
  predictions: WeatherPredictionPoint[];
  summary: {
    scenario: "Temperature" | "Rainfall";
    perturbation_pct: number;
    baseline_avg_temp: number;
    projected_avg_temp: number;
    baseline_avg_rain: number;
    projected_avg_rain: number;
    baseline_peak_temp: number;
    projected_peak_temp: number;
    baseline_peak_rain: number;
    projected_peak_rain: number;
  };
}

export async function runAqiWhatIfSimulation(payload: RunAqiWhatIfRequest) {
  const response = await apiClient.post<AqiWhatIfResponse>("/whatif/aqi/", payload);
  return response.data;
}

export async function runWeatherWhatIfSimulation(payload: RunWeatherWhatIfRequest) {
  const response = await apiClient.post<WeatherWhatIfResponse>("/whatif/weather/", payload);
  return response.data;
}
