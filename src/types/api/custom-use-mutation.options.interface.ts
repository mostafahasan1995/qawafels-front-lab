import { MutationOptions } from "@tanstack/react-query";
import { AxiosError } from "axios";

export interface CustomUseMutationOptions<
  TData = unknown,
  TError = AxiosError,
  TVariables = void,
  TContext = unknown
> extends MutationOptions<TData, TError, TVariables, TContext> {
  toastMessageType?: "promise" | "normal";
  withoutToastMessage?: boolean;

  promise?: {
    message?: {
      onSuccess?: string;
      onError?: string;
    };
    withoutTranslation?: boolean;
  };
  invalidateQueries?: string[];
  refetchQueries?: {
    filters: any;
    options?: any;
  }[];
}
