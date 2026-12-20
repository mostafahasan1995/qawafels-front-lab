"use client";
import { useAtom } from "jotai";
import { formAtom } from "@/components/state/autionAtoms";

export function useFormValidState() {
  const [form, setForm] = useAtom(formAtom);

  return {
    form,
    setForm,
  };
}
