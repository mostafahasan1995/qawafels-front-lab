"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";

/**
 * دالة تُستخدم بعد تسجيل الدخول بنجاح.
 * تقوم بتحويل المستخدم إلى الصفحة المطلوبة (من ?redirect أو للصفحة الرئيسية).
 */
export default function useHandleSuccessfulLogin() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleSuccessfulLogin = useCallback(() => {
    // افتراضيًا: بعد تسجيل الدخول، نوجّه المستخدم إلى لوحة التحكم أو الصفحة الرئيسية
    let redirectUrl = "/"; // يمكنك تغييره مثل "/dashboard" إذا عندك صفحة لوحة تحكم

    // إذا كان في باراميتر redirect في الرابط (مثل ?redirect=/checkout)
    const redirectParam = searchParams.get("redirect");
    if (redirectParam) {
      redirectUrl = redirectParam;
    }

    // تحويل المستخدم للصفحة المطلوبة
    router.replace(redirectUrl);
  }, [router, searchParams]);

  return handleSuccessfulLogin;
}
