"use client";
import React, { useMemo, useState, useEffect, useRef } from "react";
import { BaseModal } from "@/components/modal";
import DynamicButton from "@/components/button";
import {
  InputOtp,
  Form,
  Spinner,
  Input,
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@heroui/react";
import {
  ARAB_COUNTRY_CODES,
  detectLoginCountry,
} from "@/lib/auth/login-country";
import CompleteProfileModal from "./completeModal";
import { phonelogin, phoneloginOtp } from "@/actions/auth/login";
import handleSuccessfulLogin from "@/utlis/handle-successful-login";
import { getOrRequestFcmTokenSafe } from "@/lib/firebase/messaging";

import {
  LoginContextProvider,
  useLoginContext,
} from "@/(pages)/login/login-context";
import useLastSession from "@/auth/use-last-session";
import { useSession, useSessionActions } from "@/auth/session-provider";
import { useSetAtom } from "jotai";
import { pendingLoginIntentAtom } from "@/components/state/loginAtom";
import { useAppToast } from "@/app/[lang]/providers";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { defaultCountries, parseCountry } from "react-international-phone";
import { arabicCountries, arabicCountryLabels } from "@/config/arabCountries";
import { normalizeContactPhone } from "@/lib/auth/contact-phone";
import { requiresProfileCompletion } from "@/lib/auth/login-profile";
import CountryFlag from "@/components/auth/country-flag";
import { handleArchivedAccount } from "@/lib/handle-archived-account";

// The "send code via WhatsApp" button is hidden at the client's request, so
// Saudi phone login uses SMS. International login uses email; WhatsApp stays dormant.
const WHATSAPP_LOGIN_ENABLED: boolean = false;

type CountryCodeOption = {
  iso2: string;
  dialCode: string;
  name: string;
  searchText: string;
};

const englishCountryNameByIso = new Map(
  defaultCountries.map((country) => {
    const parsed = parseCountry(country);
    return [parsed.iso2, parsed.name];
  }),
);

const normalizeCountrySearch = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/\+/g, "")
    .replace(/\s+/g, "");

function LoginModalContent({ onClose }: { onClose: () => void }) {
  const t = useTranslations("AUTH");
  const locale = useLocale();
  const router = useRouter();
  const { setSession } = useSessionActions();
  const session = useSession();
  const setPendingIntent = useSetAtom(pendingLoginIntentAtom);
  const [otp, setOtp] = useState("");
  const [loadingType, setLoadingType] = useState<"sms" | "whatsapp" | null>(
    null,
  );
  const [resendSeconds, setResendSeconds] = useState(0);
  const [tempToken, setTempToken] = useState<string | null>(null);
  const [tempUser, setTempUser] = useState<any>(null);
  const [loadingCodeOtp, setLoadingCodeOtp] = useState(false);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [selectedCountryIso, setSelectedCountryIso] = useState("");
  const [countrySearchValue, setCountrySearchValue] = useState("");
  const [isCountryCodeOpen, setIsCountryCodeOpen] = useState(false);
  const countryWasChosen = useRef(false);
  const [email, setEmail] = useState("");
  const emailOnly = selectedCountryIso !== "sa";
  const [localPhone, setLocalPhone] = useState("");
  const otpInputRef = useRef<HTMLInputElement>(null);
  const countrySearchInputRef = useRef<HTMLInputElement>(null);
  // Guards against the auto-submit effect, the form submit and the verify
  // button all firing handleOtpSubmit for the same 4-digit code.
  const otpInFlightRef = useRef(false);
  const toast = useAppToast();
  const isArabic = locale === "ar";
  const phoneInputDir: "rtl" | "ltr" = localPhone
    ? "ltr"
    : isArabic
      ? "rtl"
      : "ltr";
  const phoneInputAlignClass = localPhone
    ? "text-left"
    : isArabic
      ? "text-right"
      : "text-left";

  const { path, setPath, phoneNumber, setPhoneNumber } = useLoginContext();

  const countryCodeOptions: CountryCodeOption[] = useMemo(
    () =>
      (locale === "ar" ? arabicCountries : defaultCountries)
        .filter((country) => ARAB_COUNTRY_CODES.has(parseCountry(country).iso2))
        .map((country) => {
          const parsed = parseCountry(country);
          const englishName = englishCountryNameByIso.get(parsed.iso2) || "";
          const arabicName = arabicCountryLabels[parsed.iso2] || "";
          return {
            iso2: parsed.iso2,
            dialCode: parsed.dialCode,
            name: parsed.name,
            searchText: `${parsed.name} ${englishName} ${arabicName} ${parsed.dialCode} +${parsed.dialCode} ${parsed.iso2}`,
          };
        })
        .sort((a, b) => a.name.localeCompare(b.name, locale || "en")),
    [locale],
  );

  const getDialCodeByIso = (iso2: string) =>
    countryCodeOptions.find((option) => option.iso2 === iso2)?.dialCode ||
    "966";

  const selectedCountryOption = useMemo(
    () =>
      countryCodeOptions.find((option) => option.iso2 === selectedCountryIso) ||
      null,
    [countryCodeOptions, selectedCountryIso],
  );
  const filteredCountryCodeOptions = useMemo(() => {
    const normalizedSearch = normalizeCountrySearch(countrySearchValue);
    if (!normalizedSearch) return countryCodeOptions;

    return countryCodeOptions.filter((option) =>
      normalizeCountrySearch(option.searchText).includes(normalizedSearch),
    );
  }, [countryCodeOptions, countrySearchValue]);
  const countryCodeTriggerClass = `flex h-14 w-full items-center justify-between border-r border-slate-200 bg-transparent px-3 text-base shadow-none transition-colors focus:outline-none `;
  const countrySearchEmptyLabel = isArabic
    ? "لا توجد نتائج"
    : "No results found";

  useEffect(() => {
    // Restore a remembered number only. Echoing our own updates back into the
    // national input would insert the calling code again on every keystroke.
    if (countryWasChosen.current) return;
    const digits = (phoneNumber || "").replace(/\D/g, "");
    if (!digits) {
      setLocalPhone("");
      return;
    }

    const sortedOptions = [...countryCodeOptions].sort(
      (a, b) => b.dialCode.length - a.dialCode.length,
    );
    const matched = sortedOptions.find((opt) =>
      digits.startsWith(opt.dialCode),
    );

    if (matched && !countryWasChosen.current) {
      setSelectedCountryIso(matched.iso2);
      setLocalPhone(digits.slice(matched.dialCode.length));
    } else {
      setLocalPhone(digits);
    }
  }, [countryCodeOptions, phoneNumber]);

  useEffect(() => {
    const controller = new AbortController();
    void detectLoginCountry(controller.signal).then((country) => {
      if (!controller.signal.aborted && !countryWasChosen.current && country) {
        setSelectedCountryIso(country);
      }
    });
    return () => controller.abort();
  }, []);

  const handleCountryCodeChange = (key: React.Key | null) => {
    countryWasChosen.current = true;
    setOtp("");
    setEmail("");
    const selected = typeof key === "string" ? key : "sa";
    setSelectedCountryIso(selected);
    setIsCountryCodeOpen(false);
    setCountrySearchValue("");
    const dialCode = getDialCodeByIso(selected);
    const cleaned = localPhone.replace(/\D/g, "");
    setPhoneNumber(normalizeContactPhone(cleaned, dialCode));
  };

  const handleLocalPhoneChange = (value: string) => {
    countryWasChosen.current = true;
    const cleaned = value
      .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
      .replace(/\D/g, "")
      .slice(0, 10);
    setLocalPhone(cleaned);
    const dialCode = getDialCodeByIso(selectedCountryIso);
    setPhoneNumber(normalizeContactPhone(cleaned, dialCode));
  };

  const handlePhoneSubmit = async (type_message: "sms" | "whatsapp") => {
    if (resendSeconds > 0 || loadingType !== null) return;
    countryWasChosen.current = true;
    const cleaned = phoneNumber?.replace(/\D/g, "");
    if (!emailOnly && (!cleaned || cleaned.length < 9)) {
      return toast.warning(t("enter_valid_phone"));
    }
    const isSaudi = cleaned.startsWith("966");
    if (!emailOnly && type_message === "sms" && !isSaudi) {
      return toast.warning(t("sms_saudi_only"));
    }

    if (emailOnly && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return toast.warning(
        isArabic ? "أدخل بريدًا إلكترونيًا صحيحًا" : "Enter a valid email address",
      );
    }
    try {
      setLoadingType(type_message);
      const formData = new FormData();
      if (emailOnly) {
        formData.append("email", email.trim().toLowerCase());
      } else {
        formData.append(
          "phone",
          phoneNumber.startsWith("+") ? phoneNumber : `+${phoneNumber}`,
        );
      }
      if (!emailOnly) formData.append("type_message", type_message);
      const res = await phonelogin(formData);
      if (res?.success) {
        toast.success(t("code_sent"));
        setResendSeconds(60);
        setPath("phoneVerification");
      } else if ((res?.data as { is_archived?: boolean } | null)?.is_archived) {
        void handleArchivedAccount();
        onClose();
      } else {
        toast.error(res?.message || t("send_failed"));
      }
    } catch (err: any) {
      console.error("Login error:", err);
      toast.error(t("send_failed"));
    } finally {
      setLoadingType(null);
    }
  };

  const handleOtpSubmit = async (e?: React.FormEvent<HTMLFormElement>) => {
    if (e) e.preventDefault();
    if (otpInFlightRef.current) return;
    const code = otp.replace(/\D/g, "");
    if (code.length !== 4) {
      toast.warning(t("invalid_code"));
      return;
    }

    otpInFlightRef.current = true;
    setLoadingCodeOtp(true);
    try {
      const formData = new FormData();
      formData.append("user_type", "user");
      if (emailOnly) {
        formData.append("email", email.trim().toLowerCase());
      } else {
        formData.append(
          "phone",
          phoneNumber.startsWith("+") ? phoneNumber : `+${phoneNumber}`,
        );
      }
      formData.append("code", code);

      // Push-token registration must never block verification: the permission
      // prompt or service-worker setup can stall indefinitely. It runs with a
      // hard timeout and verification proceeds with whatever token is ready.
      const { token: fcmToken, reason: fcmReason } =
        await getOrRequestFcmTokenSafe();
      if (fcmToken) {
        formData.append("fcm_token", fcmToken);
      }
      console.log(
        "[loginModal] FCM token for OTP:",
        fcmToken ? "PRESENT" : "MISSING",
        fcmReason,
      );

      const res = await phoneloginOtp(formData);
      if (res?.success) {
        localStorage.setItem("qawafel_logged_in", "true");

        await handleSuccessfulLogin(res);

        const accessToken =
          (res?.data as any)?.access_token ?? (res?.data as any)?.token;
        if (requiresProfileCompletion(res?.data?.user)) {
          setShowCompleteModal(true);
          setTempToken(accessToken ?? null);
          setTempUser(res.data.user);
        } else {
          const user = res.data?.user;
          if (user && accessToken) {
            setSession({
              ...user,
              access_token: accessToken,
              token_type: res.data?.token_type ?? "Bearer",
              expires_in: res.data?.expires_in ?? 0,
            });
          }
          toast.success(t("login_success"));
          onClose();
          router.refresh();
        }
      } else if ((res?.data as { is_archived?: boolean } | null)?.is_archived) {
        void handleArchivedAccount();
        onClose();
      } else {
        toast.error(res?.message || t("invalid_code"));
        // Let the user retype a full code; the auto-submit effect fires again
        // only when the value reaches 4 digits once more.
        setOtp("");
        setTimeout(() => otpInputRef.current?.focus(), 0);
      }
    } catch (err: any) {
      console.error("OTP error:", err);
      toast.error(t("verify_failed"));
    } finally {
      otpInFlightRef.current = false;
      setLoadingCodeOtp(false);
    }
  };

  useEffect(() => {
    if (path === "phoneVerification" && otpInputRef.current) {
      setTimeout(() => otpInputRef.current?.focus(), 300);
    }
  }, [path]);

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const id = window.setInterval(() => {
      setResendSeconds((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [resendSeconds]);

  useEffect(() => {
    if (otp.replace(/\D/g, "").length !== 4) return;
    // The form submit, the verify button and this effect can all fire for the
    // same code; the ref guard makes only the first call run.
    if (otpInFlightRef.current || loadingCodeOtp) return;
    void handleOtpSubmit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otp]);

  // Closing the modal while still a guest drops any pending "continue what I
  // was doing" intent; after a successful login the intent survives so the
  // interrupted purchase can resume.
  const handleModalClose = () => {
    if (!session) setPendingIntent(null);
    onClose();
  };

  useEffect(() => {
    if (!isCountryCodeOpen) return;
    const timer = window.setTimeout(() => {
      countrySearchInputRef.current?.focus();
    }, 50);

    return () => window.clearTimeout(timer);
  }, [isCountryCodeOpen]);

  return (
    <>
      <BaseModal
        isOpen={!showCompleteModal}
        onClose={handleModalClose}
        title={path === "phoneLogin" ? t("login_title") : t("otp_title")}
        placement="center"
        contentClassName="w-full max-w-[450px] !py-0 rounded-xl space-y-1 text-primary"
      >
        {path === "phoneLogin" ? (
          <div className="space-y-4 text-start">
            <p className="text-sm text-gray-600">
              {emailOnly
                ? isArabic
                  ? "أدخل بريدك الإلكتروني لاستقبال رمز التحقق."
                  : "Enter your email address to receive a verification code."
                : t("login_description")}
            </p>

            <div className="space-y-2">
              <div
                className="grid grid-cols-[76px_minmax(0,1fr)] items-center overflow-visible rounded-xl border border-slate-200 bg-white "
                dir="ltr"
              >
                <div className="min-w-0">
                  <Popover
                    placement="bottom"
                    isOpen={isCountryCodeOpen}
                    onOpenChange={(open) => {
                      setIsCountryCodeOpen(open);
                      if (!open) {
                        setCountrySearchValue("");
                      }
                    }}
                  >
                    <PopoverTrigger>
                      <button
                        type="button"
                        className={countryCodeTriggerClass}
                        aria-label={`${isArabic ? "الدولة" : "Country"}: ${selectedCountryOption?.name ?? ""}`}
                        title={selectedCountryOption?.name}
                      >
                        {selectedCountryOption ? (
                          <div className="flex min-w-0 items-center gap-2">
                            <CountryFlag
                              iso2={selectedCountryOption.iso2}
                              size={28}
                              className="shrink-0 rounded-sm"
                            />
                          </div>
                        ) : (
                          <span className="truncate text-slate-400">🌐</span>
                        )}
                        <svg
                          className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${isCountryCodeOpen ? "rotate-180" : ""}`}
                          viewBox="0 0 20 20"
                          fill="currentColor"
                          aria-hidden="true"
                        >
                          <path
                            fillRule="evenodd"
                            d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.168l3.71-3.938a.75.75 0 1 1 1.08 1.04l-4.25 4.51a.75.75 0 0 1-1.08 0l-4.25-4.51a.75.75 0 0 1 .02-1.06Z"
                            clipRule="evenodd"
                          />
                        </svg>
                      </button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[320px] max-w-[calc(100vw-3rem)] rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
                      <div className="w-full space-y-2">
                        <Input
                          ref={countrySearchInputRef}
                          aria-label={t("country_code")}
                          placeholder={t("country_code")}
                          value={countrySearchValue}
                          onValueChange={setCountrySearchValue}
                          variant="bordered"
                          size="sm"
                          autoComplete="off"
                          classNames={{
                            inputWrapper:
                              "h-10 rounded-lg border border-slate-200 bg-white shadow-none data-[hover=true]:border-slate-300 data-[focus=true]:border-[#442518]",
                            input:
                              "text-sm text-slate-800 placeholder:text-slate-400",
                          }}
                        />
                        <div className="max-h-72 overflow-y-auto">
                          {filteredCountryCodeOptions.length ? (
                            <div className="space-y-1">
                              {filteredCountryCodeOptions.map((item) => {
                                const isSelected =
                                  item.iso2 === selectedCountryIso;

                                return (
                                  <button
                                    key={item.iso2}
                                    type="button"
                                    onClick={() =>
                                      handleCountryCodeChange(item.iso2)
                                    }
                                    className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-start transition-colors ${isSelected ? "bg-[#442518]/10" : "hover:bg-slate-100"}`}
                                  >
                                    <CountryFlag
                                      iso2={item.iso2}
                                      size={16}
                                      className="shrink-0 rounded-sm"
                                    />
                                    <span className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-800">
                                      {item.name}
                                    </span>
                                    <span
                                      dir="ltr"
                                      className="shrink-0 text-xs font-medium text-slate-500"
                                    >
                                      +{item.dialCode}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          ) : (
                            <div className="px-3 py-6 text-center text-sm text-slate-500">
                              {countrySearchEmptyLabel}
                            </div>
                          )}
                        </div>
                      </div>
                    </PopoverContent>
                  </Popover>
                </div>
                {emailOnly ? (
                  <Input
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    dir="ltr"
                    label={isArabic ? "البريد الإلكتروني" : "Email address"}
                    value={email}
                    onValueChange={(value) => {
                      countryWasChosen.current = true;
                      setEmail(value);
                    }}
                    variant="bordered"
                    classNames={{
                      inputWrapper:
                        "h-14 min-h-14 !border-0 !bg-transparent !shadow-none !ring-0 after:!hidden",
                    }}
                  />
                ) : (
                  <Input
                    type="tel"
                    maxLength={10}
                    startContent={
                      <span dir="ltr" className="text-slate-500">
                        +966
                      </span>
                    }
                    inputMode="numeric"
                    aria-label={t("phone_number")}
                    placeholder={t("phone_number")}
                    value={localPhone}
                    onValueChange={handleLocalPhoneChange}
                    variant="bordered"
                    size="sm"
                    dir={phoneInputDir}
                    className="min-w-0 text-start"
                    classNames={{
                      inputWrapper:
                        "h-14 min-h-14 !border-0 !bg-transparent !shadow-none !ring-0 after:!hidden",
                      input: `text-base tracking-wide text-start text-slate-800 [unicode-bidi:plaintext] ${phoneInputAlignClass}`,
                    }}
                  />
                )}
              </div>
            </div>

            <div className="flex flex-row gap-3 w-full">
              {!emailOnly && WHATSAPP_LOGIN_ENABLED && (
                <DynamicButton
                  fullWidth
                  isDisabled={loadingType !== null || resendSeconds > 0}
                  onClick={() => handlePhoneSubmit("whatsapp")}
                  className={`py-2 rounded-lg px-4 flex items-center justify-center ${
                    loadingType === "whatsapp"
                      ? "bg-green-500/70 cursor-not-allowed"
                      : "bg-green-600 hover:bg-green-700"
                  } text-white transition`}
                >
                  {loadingType === "whatsapp" ? (
                    <>
                      <Spinner color="white" size="sm" />
                      <span className="ml-2">{t("sending")}...</span>
                    </>
                  ) : resendSeconds > 0 ? (
                    `${t("via_whatsapp")} (${resendSeconds}s)`
                  ) : (
                    t("via_whatsapp")
                  )}
                </DynamicButton>
              )}

              {/* With WhatsApp hidden, SMS is shown for every number; non-Saudi
                  numbers get the sms_saudi_only warning from handlePhoneSubmit. */}
              {(!WHATSAPP_LOGIN_ENABLED ||
                phoneNumber.replace(/\D/g, "").startsWith("966")) && (
                <DynamicButton
                  fullWidth
                  isDisabled={loadingType !== null || resendSeconds > 0}
                  onClick={() => handlePhoneSubmit("sms")}
                  className={`py-2 rounded-lg px-4 flex items-center justify-center ${
                    loadingType === "sms"
                      ? "bg-primary/70 cursor-not-allowed"
                      : "bg-primary hover:bg-primary/80"
                  } text-white transition`}
                >
                  {loadingType === "sms" ? (
                    <>
                      <Spinner color="white" size="sm" />
                      <span className="ml-2">{t("sending")}...</span>
                    </>
                  ) : resendSeconds > 0 ? (
                    `${emailOnly ? t("email") : t("via_sms")} (${resendSeconds}s)`
                  ) : emailOnly ? (
                    isArabic ? (
                      "إرسال رمز التحقق إلى البريد"
                    ) : (
                      "Send email verification code"
                    )
                  ) : (
                    t("via_sms")
                  )}
                </DynamicButton>
              )}
            </div>
          </div>
        ) : (
          <Form
            className="flex w-full flex-col items-center gap-4 text-right"
            onSubmit={handleOtpSubmit}
          >
            <p className="text-sm">
              {t("otp_sent_to")}{" "}
              <strong dir="ltr">
                {emailOnly
                  ? email.trim()
                  : phoneNumber.startsWith("+")
                    ? phoneNumber
                    : `+${phoneNumber}`}
              </strong>
            </p>

            <InputOtp
              isRequired
              name="otp"
              aria-label="OTP input field"
              length={4}
              dir="ltr"
              ref={otpInputRef}
              value={otp}
              onValueChange={setOtp}
              placeholder="-"
            />

            <div className="flex flex-col gap-3 w-full">
              <div className="flex flex-row gap-3 w-full">
                <DynamicButton
                  fullWidth
                  onClick={handleOtpSubmit}
                  isDisabled={loadingCodeOtp}
                  className={`py-2 rounded-lg px-4 flex items-center justify-center ${
                    loadingCodeOtp
                      ? "bg-primary/70 cursor-not-allowed"
                      : "bg-primary hover:bg-primary/80"
                  } text-white transition`}
                >
                  {loadingCodeOtp ? (
                    <>
                      <Spinner color="white" size="sm" />
                      <span className="ml-2">{t("verifying")}...</span>
                    </>
                  ) : (
                    t("otp_next")
                  )}
                </DynamicButton>

                <DynamicButton
                  fullWidth
                  onClick={() => handlePhoneSubmit("sms")}
                  isDisabled={resendSeconds > 0 || loadingType !== null}
                  className="bg-slate-200 text-gray-600 py-2 px-4 rounded-lg"
                >
                  {resendSeconds > 0
                    ? `${t("otp_resend")} (${resendSeconds}s)`
                    : t("otp_resend")}
                </DynamicButton>
              </div>
              <DynamicButton
                fullWidth
                variant="bordered"
                onClick={() => setPath("phoneLogin")}
                isDisabled={loadingCodeOtp}
                className="border-slate-300 text-slate-600 py-2 px-4 rounded-lg hover:bg-slate-100"
              >
                {t("back_to_login")}
              </DynamicButton>
            </div>
          </Form>
        )}
      </BaseModal>

      {showCompleteModal && (
        <CompleteProfileModal
          isOpen={showCompleteModal}
          token={tempToken}
          user={tempUser}
          loginCountry={selectedCountryIso}
          completionRequired
          onSaved={async (payload) => {
            if (!tempToken)
              throw new Error("Missing profile completion session");
            const user = { ...tempUser, ...payload, profile_complete: true };
            await handleSuccessfulLogin({
              success: true,
              message: "",
              data: {
                user,
                access_token: tempToken,
                token_type: "Bearer",
                expires_in: 0,
              },
            });
            setSession({
              ...user,
              access_token: tempToken,
              token_type: "Bearer",
              expires_in: 0,
            });
            toast.success(t("login_success"));
            onClose();
            router.refresh();
          }}
          onClose={() => setShowCompleteModal(false)}
        />
      )}
    </>
  );
}

export default function LoginModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const lastSession = useLastSession();

  if (!open) return null;

  return (
    <LoginContextProvider lastSession={lastSession}>
      <LoginModalContent onClose={onClose} />
    </LoginContextProvider>
  );
}
