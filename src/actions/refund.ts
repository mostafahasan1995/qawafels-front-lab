"use server";

import { fetcher } from "@/utlis/fetcher";
import { BaseAPIResponse } from "@/models/global";

export async function requestRefund(params: {
  purpose: "refund";
  payment_method: "bank_transfer" | "stcp";
  amount: number;
}) {
  const form = new FormData();
  form.append("purpose", params.purpose);
  form.append("payment_method", params.payment_method);
  form.append("amount", String(params.amount));

  try {
    const res = await fetcher<BaseAPIResponse<boolean>>(
      "/user/dashboard/financial-transactions",
      {
        method: "POST",
        body: form,
      }
    );
    return res;
  } catch (e: any) {
    const status = e?.status || e?.info?.status;
    const backendMsg =
      e?.info?.message ||
      e?.info?.errors ||
      e?.message ||
      "حدث خطأ أثناء طلب استرداد المبلغ";

    return {
      success: false,
      message: typeof backendMsg === "string" ? backendMsg : "حدث خطأ أثناء طلب استرداد المبلغ",
      data: false as any,
      ...(e?.info ? { info: e.info } : {}),
      status: status,
    } as any;
  }
}
