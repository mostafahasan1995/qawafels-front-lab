import { fetcher } from "@/utlis/fetcher";
import { MutationResponse } from "@/models/global";
import { endpoints } from "./api-endpoints";

export const uploadImage = async (formData: FormData) => {
  const data = await fetcher<MutationResponse>(endpoints.uploadImage.index, {
    method: "POST",
    body: formData,
  });
  return data;
};

export const removeImage = async (params: {
  mediaIds: number[];
  token: string;
}) => {
  const formData = new FormData();

  params.mediaIds.forEach((id, index) => {
    formData.append(`media_ids[${index}]`, String(id));
  });

  const baseUrl = (process.env.NEXT_PUBLIC_BASE_URL || "").trim();
  const url = baseUrl
    ? `${baseUrl.replace(/\/$/, "")}${endpoints.uploadImage.remove}`
    : endpoints.uploadImage.remove;

  const response = await fetch(url, {
    method: "POST",
    body: formData,
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${params.token}`,
    },
  });

  if (!response.ok) {
    const errText = await response.text();
    console.error("❌ removeImage API Error:", errText);
    return { success: false, message: errText };
  }

  const data = await response.json();
  return data;
};
