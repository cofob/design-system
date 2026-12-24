import {
  formatBytes,
  formatDate,
  formatDateTime,
  formatDuration,
  formatNumber,
  type DateInput,
} from "@cofob/design-system-css";
import { FormatBytes, FormatNumber, RelativeTime } from "@cofob/design-system-react";
import { useMemo } from "react";
import { useSettings } from "../store/store";

/** Formatters with the language and the time zone from the account page. */
export function useFormat() {
  const { locale, timeZone } = useSettings();
  return useMemo(
    () => ({
      number: (value: number, options?: Intl.NumberFormatOptions) =>
        formatNumber(value, { locale, ...options }),
      compact: (value: number) =>
        formatNumber(value, { locale, notation: "compact", maximumFractionDigits: 1 }),
      percent: (value: number, digits = 2) =>
        formatNumber(value, {
          locale,
          style: "percent",
          minimumFractionDigits: digits,
          maximumFractionDigits: digits,
        }),
      bytes: (value: number) => formatBytes(value, { locale }),
      memory: (megabytes: number) => formatBytes(megabytes * 1024 ** 2, { locale, units: "binary" }),
      duration: (milliseconds: number) => formatDuration(milliseconds, { locale }),
      date: (value: DateInput) => formatDate(value, { locale, timeZone, day: "numeric", month: "short" }),
      day: (value: DateInput) => formatDate(value, { locale, timeZone, day: "numeric", month: "long" }),
      time: (value: DateInput) => formatDate(value, { locale, timeZone, hour: "2-digit", minute: "2-digit" }),
      dateTime: (value: DateInput) => formatDateTime(value, { locale, timeZone }),
    }),
    [locale, timeZone],
  );
}

export function Num({ value, format }: { value: number; format?: Intl.NumberFormatOptions }) {
  const { locale } = useSettings();
  return <FormatNumber value={value} format={format} locale={locale} lang={locale} />;
}

export function Bytes({ value }: { value: number }) {
  const { locale } = useSettings();
  return <FormatBytes value={value} locale={locale} lang={locale} />;
}

export function Ago({ value }: { value: number }) {
  const { locale, timeZone } = useSettings();
  return <RelativeTime value={value} locale={locale} timeZone={timeZone} lang={locale} />;
}
