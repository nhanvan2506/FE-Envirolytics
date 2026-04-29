import apiClient from "../../../services/apiClient";

export type SolutionMetric = "temperature" | "rain_probability" | "air_quality";

export interface SolutionsParams {
  province: string;
  forecast_time?: string;
  metric?: SolutionMetric;
  alert_value?: number;
  severity?: "Critical" | "Warning";
  description?: string;
  type?: "Temperature" | "Air Quality" | "Rain Probability";
}

export interface HazardContextResponse {
  id: string;
  province: string;
  type: "Temperature" | "Air Quality" | "Rain Probability";
  severity: "Critical" | "Warning";
  alert_value: number;
  forecast_time: string;
  date: string;
  description: string;
}

export interface SolutionItem {
  id: number;
  action: string;
  impact: string;
  improvement: string;
  confidence: string;
  reference: string;
}

export interface SolutionsResponse {
  metric: SolutionMetric;
  value: number;
  unit: string;
  province: string;
  forecast_time: string;
  severity: "Critical" | "Warning";
  description: string;

  weather: {
    type: "Temperature" | "Air Quality" | "Rain Probability";
    severity: "Critical" | "Warning";
    alert_value: number;
    description: string;
  };

  model: string;
  raw_solution: string;
  solutions: SolutionItem[];
}


export const getSolutions = async (
  params: SolutionsParams,
): Promise<SolutionsResponse> => {
  const response = await apiClient.get<SolutionsResponse>(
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
  const response = await apiClient.get<HazardContextResponse>(
    "/solutions/context/",
    {
      params,
    },
  );

  return response.data;
};
