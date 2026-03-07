import apiClient from "../../services/apiClient";

export const getForecast = async (province: string) => {
  const response = await apiClient.get(
    `/forecast/?province_name=${province}`
  );

  return response.data;
};