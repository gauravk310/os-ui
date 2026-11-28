"use client";

import { useState } from "react";

export const COUNTRY_CODES = [
  { code: "+91", label: "IN +91", name: "India (+91)" },
  { code: "+1", label: "US +1", name: "United States (+1)" },
  { code: "+44", label: "UK +44", name: "United Kingdom (+44)" },
  { code: "+971", label: "AE +971", name: "UAE (+971)" },
  { code: "+61", label: "AU +61", name: "Australia (+61)" },
  { code: "+65", label: "SG +65", name: "Singapore (+65)" },
  { code: "+49", label: "DE +49", name: "Germany (+49)" },
  { code: "+33", label: "FR +33", name: "France (+33)" },
  { code: "+81", label: "JP +81", name: "Japan (+81)" },
] as const;

export function isValidTenDigitPhone(digits: string): boolean {
  return /^\d{10}$/.test(digits);
}

interface PhoneInputProps {
  id: string;
  countryCode: string;
  onCountryCodeChange: (code: string) => void;
  phoneNumber: string;
  onPhoneNumberChange: (digits: string) => void;
  variant?: "muted" | "bordered";
}

export default function PhoneInput({
  id,
  countryCode,
  onCountryCodeChange,
  phoneNumber,
  onPhoneNumberChange,
  variant = "muted",
}: PhoneInputProps) {
  const [touched, setTouched] = useState(false);
  const showInvalid = touched && phoneNumber.length > 0 && !isValidTenDigitPhone(phoneNumber);

  const wrapperClass =
    variant === "bordered"
      ? `mt-1.5 flex w-full items-center overflow-hidden rounded-xl border bg-white transition-colors focus-within:border-slate-900 ${
          showInvalid ? "border-rose-400" : "border-slate-300"
        }`
      : `mt-1.5 flex w-full items-center overflow-hidden rounded-xl border bg-slate-100 transition-colors focus-within:border-blue-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-500/15 ${
          showInvalid ? "border-rose-400 bg-rose-50/40" : "border-transparent"
        }`;

  return (
    <div>
      <div className={wrapperClass}>
        <select
          aria-label="Country code"
          value={countryCode}
          onChange={(e) => onCountryCodeChange(e.target.value)}
          className="shrink-0 cursor-pointer border-r border-slate-200/80 bg-transparent py-2.5 pl-2.5 pr-1.5 text-xs font-medium text-slate-700 outline-none"
        >
          {COUNTRY_CODES.map((c) => (
            <option key={`${c.label}-${c.code}`} value={c.code}>
              {c.label}
            </option>
          ))}
        </select>
        <input
          id={id}
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          required
          maxLength={10}
          pattern="\d{10}"
          value={phoneNumber}
          onBlur={() => setTouched(true)}
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, "").slice(0, 10);
            onPhoneNumberChange(digits);
          }}
          placeholder="9876543210"
          className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none"
        />
      </div>
      {showInvalid && (
        <p className="mt-1 text-xs text-rose-600">
          Enter a valid 10-digit phone number.
        </p>
      )}
    </div>
  );
}
