import { getAuthHeaders } from "@/lib/auth";
import i18n from "@/i18n";


import { API_BASE_URL as server_url } from "../base";

export const fetchTools = async () => {
  const getHeaders= await getAuthHeaders("json");
  try {
    const url = server_url+"/workspace/tools";
    const response = await fetch(
      url,
      {
        method: "GET",
        headers: {
          accept: "application/json",
          ...getHeaders,
        },
      }
    );

    if (!response.ok) {
      throw new Error(i18n.t("pages.errors.fetchToolsReason", { reason: response.statusText }));
    }
    const data=await response.json()

      // Remove "coming soon" tools
      if (data?.data) {
        return data.data.filter(
          (l: { name?: string }) => !l.name?.trim().toLowerCase().includes("coming soon")
        );
      }
    return [];
  } catch (error) {
    console.error("Error fetching tools:", error);
    throw error;
  }
};
