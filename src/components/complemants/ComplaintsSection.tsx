"use client";

import { useState } from "react";
import { Card, CardBody, Textarea, Button } from "@heroui/react";
import { BaseModal } from "../modal";
import { useTranslations } from "next-intl";

export default function ComplaintsSection() {
  const t = useTranslations("DASHBOARD.COMPLAINTS");
  const [complaint, setComplaint] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleSubmit = () => {
    if (!complaint.trim()) {
      alert(t("empty_warning"));
      return;
    }
    setIsModalOpen(true);
  };

  return (
    <>
      <Card className="border rounded-2xl shadow-soft bg-white">
        <CardBody>
          <h2 className="text-xl text-start font-extrabold text-primary mb-4">
            {t("title")}
          </h2>

          <div className="grid sm:grid-cols-2 gap-3">
            <Textarea
              minRows={4}
              value={complaint}
              onValueChange={setComplaint}
              placeholder={t("placeholder")}
              classNames={{
                input: "text-start",
                base: "w-full border rounded-xl",
              }}
            />

            <div className="flex items-start gap-2">
              <Button
                onPress={handleSubmit}
                className="bg-primary text-white px-4 py-2 rounded-lg"
              >
                {t("send")}
              </Button>
              <p className="text-xs text-slate-500 mt-2">
                {t("response_time")}
              </p>
            </div>
          </div>
        </CardBody>
      </Card>

      <BaseModal
        isOpen={isModalOpen}
        onOpenChange={() => setIsModalOpen(false)}
        title={t("modal_title")}
        contentClassName="w-full max-w-[420px] rounded-2xl"
        footer={
          <div className="flex justify-end">
            <Button
              onPress={() => setIsModalOpen(false)}
              className="bg-primary text-white"
            >
              {t("close")}
            </Button>
          </div>
        }
      >
        <p className="text-sm text-slate-600">{t("modal_message")}</p>
      </BaseModal>
    </>
  );
}
