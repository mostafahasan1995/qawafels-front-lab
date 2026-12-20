"use client";
import {
  Switch,
  Input,
  RadioGroup,
  Radio,
  Button,
  Divider,
} from "@heroui/react";

export default function SettingsSection() {
  return (
    <div className="space-y-8">
      <section className="bg-white border rounded-2xl p-5 shadow-sm space-y-4">
        <h3 className="font-bold text-[#442518] text-lg mb-2">إعدادات</h3>

        <div className="grid sm:grid-cols-2 gap-3">
          <Switch defaultSelected color="success">
            تنبيه عند تلقي مزايدة أعلى
          </Switch>
          <Switch color="success">تنبيه عند بيع إعلان</Switch>
          <Switch color="success">تنبيه عند استلام تقييم جديد</Switch>
          <Switch color="success">كتم صوت الإشعارات</Switch>
        </div>

        <div className="pt-4">
          <Button color="primary" className="font-bold">
            حفظ الإعدادات
          </Button>
        </div>
      </section>
    </div>
  );
}
