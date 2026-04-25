import axios from "axios";

const SOLUTIONS_API_BASE_URL =
  import.meta.env.VITE_SOLUTIONS_API_URL ?? "http://127.0.0.1:8003/api";

const solutionsApiClient = axios.create({
  baseURL: SOLUTIONS_API_BASE_URL,
  timeout: 10000,
  headers: { "Content-Type": "application/json" },
  withCredentials: true,
});

export type SolutionMetric = "temperature" | "rain_probability" | "air_quality";

export interface SolutionsParams {
  province: string;
  forecast_time?: string;
  metric?: SolutionMetric;
  alert_value?: number;
  severity?: "Critical" | "Warning";
  description?: string;
  type?: "Temperature" | "Air Quality";
}

export interface HazardContextResponse {
  id: string;
  province: string;
  type: "Temperature" | "Air Quality";
  severity: "Critical" | "Warning";
  alert_value: number;
  forecast_time: string;
  date: string;
  description: string;
}

export interface SolutionsResponse {
  metric: SolutionMetric;
  value: number;
  unit: string;
  province: string;
  forecast_time: string;

  weather: {
    type: "Temperature" | "Air Quality";
    severity: "Critical" | "Warning";
    alert_value: number;
    description: string;
  };

  model: string;
  raw_solution: string;
  solutions: string[];
}


export const getSolutions = async (
  params: SolutionsParams,
): Promise<SolutionsResponse> => {
  const response = await solutionsApiClient.get<SolutionsResponse>(
    "/solutions/",
    {
      params,
    },
  );

  return response.data;
};

export const getSolutionsContext = async (
  params: SolutionsParams,
): Promise<HazardContextResponse> => {
  const response = await solutionsApiClient.get<HazardContextResponse>(
    "/solutions/context/",
    {
      params,
    },
  );

  return response.data;
};
