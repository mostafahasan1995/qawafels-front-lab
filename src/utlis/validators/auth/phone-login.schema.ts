import { z } from "zod";

export const phoneLoginSchema = z.object({
  type_message: z.enum(["sms", "whatsapp"]),
  phone: z.string().min(8, "رقم الهاتف غير صالح"),
});

export type PhoneLoginSchema = z.infer<typeof phoneLoginSchema>;
