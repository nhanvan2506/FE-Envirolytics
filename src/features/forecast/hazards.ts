import apiClient from "../../services/apiClient";

export interface HazardAlertPayload {
  id: string;
  province: string;
  type: "Air Quality" | "Temperature";
  severity: "Critical" | "Warning";
  alert_value: number;
  timestamp: string;
  date: string;
  description: string;
}

export const saveHazards = async (hazards: HazardAlertPayload[]) => {
  const response = await apiClient.post<{ saved: number; message: string }>(
    "/forecast/hazards/",
    {
      hazards,
    },
  );

  return response.data;
};

export const getHazards = async () => {
  const response = await apiClient.get<HazardAlertPayload[]>("/forecast/hazards/");
  return response.data;
};
