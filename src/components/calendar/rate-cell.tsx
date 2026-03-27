"use client";

import { useState, useRef, useEffect } from "react";
import { formatCents, parseCents } from "@/lib/utils";
import { cn } from "@/lib/utils";

interface RateCellProps {
  date: string;
  propertyId: string;
  rate: number; // in cents
  minNights: number;
  editable: boolean;
  onRateChange?: (date: string, propertyId: string, newRate: number) => void;
}

export function RateCell({
  date,
  propertyId,
  rate,
  minNights,
  editable,
  onRateChange,
}: RateCellProps) {
  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);

  const handleClick = () => {
    if (!editable) return;
    setEditValue((rate / 100).toFixed(2));
    setEditing(true);
  };

  const handleSave = () => {
    const newRate = parseCents(editValue);
    if (newRate !== rate) {
      onRateChange?.(date, propertyId, newRate);
    }
    setEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSave();
    } else if (e.key === "Escape") {
      setEditing(false);
    }
  };

  if (editing) {
    return (
      <input
        ref={inputRef}
        type="text"
        value={editValue}
        onChange={(e) => setEditValue(e.target.value)}
        onBlur={handleSave}
        onKeyDown={handleKeyDown}
        className="w-full h-full text-center text-xs bg-white border border-blue-400 rounded px-1 outline-none"
      />
    );
  }

  return (
    <div
      className={cn(
        "text-[10px] text-muted-foreground leading-tight",
        editable && "cursor-pointer hover:text-foreground hover:font-medium",
        rate === 0 && "text-red-400"
      )}
      onClick={handleClick}
    >
      {rate > 0 ? formatCents(rate) : "--"}
      {minNights > 1 && (
        <span className="block text-[9px] opacity-60">{minNights}N min</span>
      )}
    </div>
  );
}
