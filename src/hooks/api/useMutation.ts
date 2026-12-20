"use client";
import {
  MutationFunction,
  MutationKey,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { AxiosError } from "axios";
import { useRef } from "react";
import { toast } from "react-toastify";
import { useTranslations } from "next-intl";
import { CustomUseMutationOptions } from "@/types/api";

export const useCustomMutation = <TVariable = any, TData = any, TError = TData>(
  mutationKey: MutationKey,
  mutationFn: MutationFunction<TData, TVariable>,
  options?: CustomUseMutationOptions<TData, AxiosError<TError>, TVariable>
) => {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const toastId = useRef<any>(null);

  const notify = () =>
    (toastId.current = toast.loading(t("COMMON.PROCESSING"), {
      autoClose: 3000,
    }));

  const update = (type: "success" | "error") => {
    let message =
      type === "success"
        ? options?.promise?.message?.onSuccess
        : options?.promise?.message?.onError;

    if (!options?.promise?.withoutTranslation && message) message = t(message);

    return (
      toastId &&
      toast.update(toastId.current, {
        render: message,
        type,
        autoClose: 3000,
        isLoading: false,
      })
    );
  };

  const onMutate = async (variables: TVariable) => {
    if (
      !options?.withoutToastMessage &&
      options?.toastMessageType === "promise"
    )
      notify();

    /*     if (options?.onMutate) options.onMutate(variables);
     */
  };

  const onSuccess = async (data: any, variables: any, context: unknown) => {
    try {
      if (!options?.withoutToastMessage) {
        if (options?.toastMessageType === "promise") {
          update("success");
        } else if (data?.messages?.length) {
          const messages: string[] = data?.messages;
          messages.forEach((msg) => toast.success(msg));
        } else if (data?.message) {
          toast.success(data?.message);
        }
      }

      /*       if (options?.onSuccess) await options.onSuccess(data, variables, context);
       */
      if (options?.invalidateQueries)
        await queryClient.invalidateQueries({
          queryKey: options.invalidateQueries,
        });

      if (options?.refetchQueries)
        options.refetchQueries.map((rQ) =>
          queryClient.refetchQueries(rQ?.filters, rQ?.options)
        );
    } catch (errors) {
      console.error("🚀 ~ onSuccess error:", errors);
    }
  };

  const onError = async (
    error: AxiosError<any>,
    variables: any,
    context: unknown
  ): Promise<void> => {
    try {
      if (!options?.withoutToastMessage) {
        if (options?.toastMessageType === "promise") {
          update("error");
        } else if (error?.response?.data?.description) {
          toast.error(error.response.data.description);
        } else if (error?.response?.data?.message) {
          toast.error(error.response.data.message);
        }
      }

      /*       if (options?.onError) await options.onError(error, variables, context);
       */
    } catch (errors) {
      console.error("🚀 ~ onError:", errors);
    }
  };

  const mutation = useMutation<TData, AxiosError<TError>, TVariable>({
    mutationKey,
    mutationFn,
    ...options,
    onError,
    onSuccess,
    onMutate,
  });

  return mutation;
};
