"use client";

import { ChevronDown } from "lucide-react";
import LocationSelect, {
  normalizeLocationName,
} from "@/components/auth/location-select";
import { arabicCountryLabels } from "@/config/arabCountries";
import { defaultCountries, parseCountry } from "react-international-phone";
import ProfileAvatar from "@/components/auth/profile-avatar";
import React, { useEffect, useState, useRef } from "react";
import { BaseModal } from "@/components/modal";
import DynamicButton from "@/components/button";
import {
  Input,
  Radio,
  RadioGroup,
  Select,
  SelectItem,
  Spinner,
} from "@heroui/react";
import { useAppToast, useNumberFormatter } from "@/app/[lang]/providers";
import { useLocale, useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { uploadImage } from "@/actions/upload-image";
import { completeProfile } from "@/actions/auth/login";
import { fetchCountries, fetchTerms } from "@/lib/api";
import { filterArabCountries } from "@/lib/auth/arab-country-names";
import { useQuery } from "@tanstack/react-query";
import ContactPhoneField from "@/components/auth/contact-phone-field";
import { detectLoginCountry } from "@/lib/auth/login-country";
import { useCallback } from "react";
import { API_BASE_URL } from "@/lib/axios";

export default function CompleteProfileModal({
  isOpen,
  onClose,
  onSaved,
  token,
  user,
  loginCountry = "",
  completionRequired = false,
}: {
  isOpen: boolean;
  onClose: () => void;
  /** Called after the profile was saved successfully (before onClose). */
  onSaved?: (payload: Record<string, unknown>) => void | Promise<void>;
  token?: string | null;
  user?: any;
  loginCountry?: string;
  completionRequired?: boolean;
}) {
  const t = useTranslations("AUTH");
  const locale = useLocale();
  const dir = (locale || "").toLowerCase().startsWith("ar") ? "rtl" : "ltr";
  const toast = useAppToast();
  const { toLatinDigits } = useNumberFormatter();
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploadedFile, setUploadedFile] = useState<any>(null);
  const [countries, setCountries] = useState<
    { id: number; name: string; iso2?: string }[]
  >([]);
  const [countriesLoading, setCountriesLoading] = useState(false);
  const [states, setStates] = useState<{ id: number; name: string }[]>([]);
  const [statesLoading, setStatesLoading] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const termsLang = dir === "rtl" ? "ar" : "en";
  const { data: terms = [], isLoading: termsLoading } = useQuery({
    queryKey: ["terms", termsLang],
    queryFn: () => fetchTerms(termsLang),
    enabled: isOpen,
    staleTime: 5 * 60 * 1000,
  });

  useEffect(() => {
    if (!isOpen) setAcceptedTerms(false);
  }, [isOpen]);

  const { register, handleSubmit, setValue, watch, reset } = useForm({
    defaultValues: {
      id_number: "",
      first_name: "",
      last_name: "",
      email: "",
      phone: "",
      gender: "male",
      country_id: "",
      state_id: "",
      // Account type: "principal" = the user acts for themselves, "agent" =
      // the user acts for a principal, whose full name and ID number go in
      // principal_name / principal_id_number.
      user_type: "principal",
      principal_name: "",
      principal_id_number: "",
    },
  });

  const locationChosen = useRef(false);
  const [detectedCountry, setDetectedCountry] = useState("");
  useEffect(() => {
    if (!isOpen || loginCountry) return;
    const controller = new AbortController();
    void detectLoginCountry(controller.signal).then((code) => {
      if (!controller.signal.aborted) setDetectedCountry(code || "");
    });
    return () => controller.abort();
  }, [isOpen, loginCountry, user?.phone]);
  const setContactPhone = useCallback(
    (phone: string) => setValue("phone", phone),
    [setValue],
  );
  const gender = watch("gender");
  const countryId = watch("country_id");
  const stateId = watch("state_id");
  const userType = watch("user_type");

  useEffect(() => {
    if (!isOpen || !user || typeof user !== "object") return;
    const u = user as any;
    const firstName =
      u.first_name ?? (u.name ? u.name.split(/\s+/)[0] : "") ?? "";
    const lastName =
      u.last_name ??
      (u.name && u.name.split(/\s+/).length > 1
        ? u.name.split(/\s+/).slice(1).join(" ")
        : "");
    const countryIdVal =
      u.country?.id != null
        ? String(u.country.id)
        : u.country_id != null
          ? String(u.country_id)
          : "";
    const stateIdVal =
      u.state?.id != null
        ? String(u.state.id)
        : u.state_id != null
          ? String(u.state_id)
          : "";
    const profileUrl =
      u.media_files?.profile?.url ??
      (typeof u.media_files?.profile === "string"
        ? u.media_files.profile
        : null);
    reset({
      id_number: u.id_number != null ? String(u.id_number) : "",
      first_name: firstName,
      last_name: lastName,
      email: u.email ?? "",
      phone: u.phone ?? "",
      gender: u.gender ?? "male",
      country_id: countryIdVal,
      state_id: stateIdVal,
      user_type: u.user_type === "agent" ? "agent" : "principal",
      principal_name: u.principal_name ?? "",
      principal_id_number:
        u.principal_id_number != null ? String(u.principal_id_number) : "",
    });
    if (profileUrl) {
      setPreview(profileUrl);
      setUploadedFile({ collection_name: "profile", url: profileUrl });
    } else {
      setPreview(null);
      setUploadedFile(null);
    }
  }, [isOpen, user, reset]);

  useEffect(() => {
    const loadCountries = async () => {
      try {
        setCountriesLoading(true);
        const data = await fetchCountries();
        setCountries(
          filterArabCountries(data).map((item: any) => {
            const match = defaultCountries
              .map(parseCountry)
              .find((c) =>
                [c.name, arabicCountryLabels[c.iso2]]
                  .filter(Boolean)
                  .some(
                    (name) =>
                      normalizeLocationName(name) ===
                      normalizeLocationName(item.name.replace(/^سلطنة\s+/, "")),
                  ),
              );
            return { ...item, iso2: match?.iso2 };
          }),
        );
      } catch (error) {
        console.error("Failed to load countries", error);
      } finally {
        setCountriesLoading(false);
      }
    };

    loadCountries();
  }, []);

  useEffect(() => {
    if (!isOpen || countryId || locationChosen.current) return;
    const match = countries.find(
      (c) => c.iso2 === (loginCountry || detectedCountry),
    );
    if (match) setValue("country_id", String(match.id));
  }, [isOpen, countryId, countries, loginCountry, detectedCountry, setValue]);

  useEffect(() => {
    if (!countryId) {
      setStates([]);
      return;
    }
    const controller = new AbortController();
    setStatesLoading(true);
    void (async () => {
      try {
        const res = await fetch(
          `${API_BASE_URL}/user/config/reference-data?states=1&country_id=${countryId}`,
          { signal: controller.signal },
        );
        if (!res.ok) throw new Error("Unable to load cities");
        const json = await res.json();
        const list = json?.data?.states || json?.data || [];
        if (!controller.signal.aborted)
          setStates(
            (Array.isArray(list) ? list : []).map((s: any) => ({
              id: Number(s.id),
              name: String(s.name),
            })),
          );
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Failed to load cities", error);
          setStates([]);
        }
      } finally {
        if (!controller.signal.aborted) setStatesLoading(false);
      }
    })();
    return () => controller.abort();
  }, [countryId]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPreview(URL.createObjectURL(file));

    try {
      const formData = new FormData();
      formData.append("model_name", "User");
      formData.append("media[profile]", file);

      const res = await uploadImage(formData);
      if (res?.success && Array.isArray(res.data) && res.data.length > 0) {
        const fileData = res.data[0];
        setUploadedFile({
          collection_name: fileData.collection_name,
          url: fileData.url,
        });
        toast.success(t("profile_image_uploaded"));
      } else {
        toast.error(t("profile_image_upload_failed"));
      }
    } catch {
      toast.error(t("profile_image_upload_failed"));
    }
  };

  const onSubmit = async (data: any) => {
    try {
      const firstName = (data.first_name || "").trim();
      const lastName = (data.last_name || "").trim();
      const email = (data.email || "").trim();
      const genderVal = (data.gender || "").trim();
      // Required by the backend for a complete profile. Arabic-Indic digits
      // and spaces are accepted and sent as plain Latin digits.
      const idNumber = toLatinDigits(data.id_number).replace(/\s+/g, "");

      if (!idNumber) {
        toast.error(t("id_number_required"));
        return;
      }
      if (!/^\d{8,15}$/.test(idNumber)) {
        toast.error(t("id_number_invalid"));
        return;
      }
      if (!firstName) {
        toast.error(t("fill_all_fields"));
        return;
      }
      if (!lastName) {
        toast.error(t("fill_all_fields"));
        return;
      }
      if (!email) {
        toast.error(t("fill_all_fields"));
        return;
      }
      if (!genderVal) {
        toast.error(t("fill_all_fields"));
        return;
      }
      if (!data.country_id) {
        toast.error(t("fill_all_fields"));
        return;
      }
      if (!data.state_id) {
        toast.error(t("state_required") || t("fill_all_fields"));
        return;
      }
      const isAgent = data.user_type === "agent";
      const principalName = (data.principal_name || "").trim();
      const principalIdNumber = toLatinDigits(data.principal_id_number).replace(
        /\s+/g,
        "",
      );
      if (isAgent && !principalName) {
        toast.error(t("principal_name_required"));
        return;
      }
      if (isAgent && !principalIdNumber) {
        toast.error(t("principal_id_number_required"));
        return;
      }
      if (isAgent && !/^\d{8,15}$/.test(principalIdNumber)) {
        toast.error(t("principal_id_number_invalid"));
        return;
      }
      if (!acceptedTerms) {
        toast.error(t("general_terms_required"));
        return;
      }

      if (!user?.phone && !/^\+[1-9][0-9]{7,14}$/.test(data.phone.trim())) {
        toast.error(
          dir === "rtl"
            ? "أدخل رقم الجوال مع مفتاح الدولة، مثال: +9665XXXXXXXX"
            : "Enter your phone with country code, e.g. +9665XXXXXXXX",
        );
        return;
      }
      setLoading(true);
      const payload: Record<string, unknown> = {
        id_number: idNumber,
        first_name: firstName || undefined,
        last_name: lastName || undefined,
        email: email || undefined,
        gender: genderVal || "male",
        country_id: data.country_id ? Number(data.country_id) : undefined,
        state_id: Number(data.state_id),
        user_type: isAgent ? "agent" : "principal",
      };
      if (!user?.phone) payload.phone = data.phone.trim();
      if (isAgent) {
        payload.principal_name = principalName;
        payload.principal_id_number = principalIdNumber;
      }
      if (uploadedFile?.url) {
        payload.media_files = [
          {
            collection_name: uploadedFile.collection_name || "profile",
            url: uploadedFile.url,
          },
        ];
      }
      Object.keys(payload).forEach((k) => {
        if (
          payload[k] === undefined ||
          payload[k] === null ||
          payload[k] === ""
        ) {
          delete payload[k];
        }
      });

      const res = await completeProfile(payload, token);
      if (res?.success) {
        reset();
        setUploadedFile(null);
        setPreview(null);
        await onSaved?.(payload);
        onClose();
      } else {
        toast.error(res?.message || t("profile_save_error"));
      }
    } catch {
      toast.error(t("profile_save_error"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      placement="center"
      title={t("complete_profile_title")}
      contentClassName="w-full max-w-[520px] rounded-2xl text-primary"
      isDismissable={false}
      isKeyboardDismissDisabled={completionRequired}
    >
      <form
        dir={dir}
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-6 text-start"
      >
        <div className="flex flex-col items-center space-y-3">
          <ProfileAvatar src={preview} alt={t("profile_image")} />

          <span className="text-sm font-medium text-slate-800">
            {t("profile_image")}
          </span>

          <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-800 border border-slate-300 transition">
            {t("choose_image")}
            <input
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            {...register("id_number")}
            label={t("id_number")}
            placeholder={t("id_number_placeholder")}
            description={t("id_number_hint")}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            size="lg"
            isRequired
          />
          <Select
            selectorIcon={
              <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
            }
            label={t("gender")}
            selectedKeys={gender ? [String(gender)] : []}
            onSelectionChange={(keys) => {
              const k = Array.from(keys)[0];
              setValue("gender", k != null ? String(k) : "male");
            }}
            size="lg"
            isRequired
          >
            <SelectItem key="male">{t("male")}</SelectItem>
            <SelectItem key="female">{t("female")}</SelectItem>
          </Select>
          <Input
            {...register("first_name")}
            label={t("first_name")}
            placeholder={t("first_name_placeholder")}
            size="lg"
            isRequired
          />
          <Input
            {...register("last_name")}
            label={t("last_name")}
            placeholder={t("last_name_placeholder")}
            size="lg"
            isRequired
          />
          {!user?.phone && (
            <div className="sm:col-span-2">
              <ContactPhoneField
                initialCountry={loginCountry || detectedCountry}
                arabic={dir === "rtl"}
                onChange={setContactPhone}
              />
            </div>
          )}
          {!user?.email && (
            <div className="sm:col-span-2">
              <Input
                {...register("email")}
                type="email"
                label={t("email")}
                variant="bordered"
                isRequired
              />
            </div>
          )}
          <div className="sm:col-span-2">
            <label className="text-sm font-semibold text-gray-700 mb-1 block">
              {t("country")}
            </label>
            <LocationSelect
              items={countries}
              value={countryId}
              label={t("country")}
              placeholder={t("country_placeholder")}
              arabic={dir === "rtl"}
              loading={countriesLoading}
              disabled={!countries.length}
              onChange={(id) => {
                locationChosen.current = true;
                setValue("country_id", id);
                setValue("state_id", "");
              }}
            />
          </div>

          <div className="sm:col-span-2">
            <label className="text-sm font-semibold text-gray-700 mb-1 block">
              {t("state")}
            </label>
            <LocationSelect
              items={states}
              value={stateId}
              label={t("state")}
              placeholder={
                !countryId ? t("select_country_first") : t("state_placeholder")
              }
              arabic={dir === "rtl"}
              loading={statesLoading}
              disabled={!countryId}
              onChange={(id) => setValue("state_id", id)}
            />
          </div>

          <RadioGroup
            label={t("user_type")}
            orientation="horizontal"
            value={userType}
            onValueChange={(v) =>
              setValue("user_type", v === "agent" ? "agent" : "principal")
            }
            description={
              userType === "agent" ? t("user_type_agent_hint") : undefined
            }
            classNames={{
              base: "sm:col-span-2",
              label: "text-sm font-semibold text-gray-700",
            }}
          >
            <Radio value="principal">{t("user_type_principal")}</Radio>
            <Radio value="agent">{t("user_type_agent")}</Radio>
          </RadioGroup>

          {userType === "agent" && (
            <>
              <Input
                {...register("principal_name")}
                label={t("principal_name")}
                placeholder={t("principal_name_placeholder")}
                size="lg"
                isRequired
              />
              <Input
                {...register("principal_id_number")}
                label={t("principal_id_number")}
                placeholder={t("id_number_placeholder")}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                size="lg"
                isRequired
              />
            </>
          )}
        </div>

        {/* General platform terms: shown on sign-up and must be accepted before saving. */}
        <div className="space-y-2">
          <p className="text-sm font-semibold text-gray-700">
            {t("general_terms_title")}
          </p>
          <div className="max-h-48 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700 space-y-3">
            {termsLoading ? (
              <p>{t("loading")}...</p>
            ) : terms.length ? (
              terms.map((item) => (
                <div key={item.id}>
                  <p className="font-bold text-slate-800">{item.title}</p>
                  <p className="whitespace-pre-line">{item.body}</p>
                </div>
              ))
            ) : (
              <a
                href={`/${locale}/term-conditions`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline"
              >
                {t("general_terms_title")}
              </a>
            )}
          </div>
          <label className="flex items-start gap-2 cursor-pointer text-sm text-slate-800">
            <input
              type="checkbox"
              checked={acceptedTerms}
              onChange={(e) => setAcceptedTerms(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0"
            />
            <span>{t("general_terms_accept")}</span>
          </label>
        </div>

        <DynamicButton
          onClick={handleSubmit(onSubmit)}
          fullWidth
          isDisabled={loading || !acceptedTerms}
          className={`py-2 rounded-lg px-4 flex items-center justify-center ${
            loading ? "bg-primary/70 cursor-not-allowed" : "bg-primary"
          } text-white transition`}
        >
          {loading ? (
            <>
              <Spinner color="white" size="sm" />
              <span className="ml-2">{t("saving")}...</span>
            </>
          ) : (
            t("saving") || t("save")
          )}
        </DynamicButton>
      </form>
    </BaseModal>
  );
}
