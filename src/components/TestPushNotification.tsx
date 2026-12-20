"use client";

import { emitNewNotification } from "@/lib/notificationEvents";

export default function TestPushNotification() {
  const handleTest = () => {
    emitNewNotification({
      title: "اختبار الإشعار",
      body: "هذا إشعار تجريبي لاختبار البوش نوتيفيكيشن",
      timestamp: new Date().toISOString(),
    });
  };

  return (
    <button
      onClick={handleTest}
      className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded"
      style={{ position: "fixed", bottom: 20, right: 20, zIndex: 9999 }}
    >
      اختبار الإشعار
    </button>
  );
}
