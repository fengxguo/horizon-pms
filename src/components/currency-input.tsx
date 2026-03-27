"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { cn } from "@/lib/utils";

interface CurrencyInputProps {
  value: number; // cents
  onChange: (cents: number) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  id?: string;
}

function formatDollars(cents: number): string {
  if (cents === 0) return "";
  const dollars = Math.abs(cents) / 100;
  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(dollars);
  return cents < 0 ? `-${formatted}` : formatted;
}

function parseToCents(input: string): number {
  if (!input) return 0;
  const cleaned = input.replace(/[^0-9.\-]/g, "");
  const parsed = parseFloat(cleaned);
  if (isNaN(parsed)) return 0;
  return Math.round(parsed * 100);
}

export function CurrencyInput({
  value,
  onChange,
  placeholder = "0.00",
  disabled = false,
  className,
  id,
}: CurrencyInputProps) {
  const [displayValue, setDisplayValue] = useState(() =>
    formatDollars(value)
  );
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Sync display when value prop changes externally and input is not focused
  useEffect(() => {
    if (!isFocused) {
      setDisplayValue(formatDollars(value));
    }
  }, [value, isFocused]);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const raw = e.target.value;
      // Allow only digits, dots, commas, and minus
      const filtered = raw.replace(/[^0-9.,-]/g, "");
      setDisplayValue(filtered);

      const cents = parseToCents(filtered);
      onChange(cents);
    },
    [onChange]
  );

  const handleFocus = useCallback(() => {
    setIsFocused(true);
    // Show raw number on focus for easier editing
    if (value !== 0) {
      const dollars = (Math.abs(value) / 100).toFixed(2);
      setDisplayValue(value < 0 ? `-${dollars}` : dollars);
    }
  }, [value]);

  const handleBlur = useCallback(() => {
    setIsFocused(false);
    // Format on blur
    const cents = parseToCents(displayValue);
    onChange(cents);
    setDisplayValue(formatDollars(cents));
  }, [displayValue, onChange]);

  return (
    <div className="relative">
      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
        $
      </span>
      <input
        ref={inputRef}
        id={id}
        type="text"
        inputMode="decimal"
        value={displayValue}
        onChange={handleChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        placeholder={placeholder}
        disabled={disabled}
        className={cn(
          "flex h-10 w-full rounded-md border border-input bg-background pl-7 pr-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
      />
    </div>
  );
}
