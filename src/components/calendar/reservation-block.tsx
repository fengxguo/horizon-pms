"use client";

import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

interface ReservationBlockProps {
  id: string;
  guestName: string;
  nights: number;
  color: string;
  status: string;
  type: string;
  integratorName: string | null;
  /** How many columns this block spans */
  span: number;
  /** Offset from the start column (0 means starts at this cell) */
  offset: number;
}

export function ReservationBlock({
  id,
  guestName,
  nights,
  color,
  status,
  type,
  integratorName,
  span,
}: ReservationBlockProps) {
  const router = useRouter();

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    router.push(`/reservations/${id}`);
  };

  const isOwner = type === "OWNER_BOOKING" || type === "OWNER_STAYING";
  const isTentative = status === "TENTATIVE";

  return (
    <div
      className={cn(
        "absolute top-1 left-0 h-[calc(100%-8px)] rounded-md px-2 py-0.5 cursor-pointer",
        "flex items-center gap-1 overflow-hidden text-white text-xs font-medium",
        "hover:opacity-90 transition-opacity shadow-sm",
        "z-10",
        isTentative && "opacity-70 border-2 border-dashed border-white/50"
      )}
      style={{
        backgroundColor: color,
        width: `calc(${span * 100}% - 4px)`,
      }}
      onClick={handleClick}
      title={`${guestName} - ${nights}N${integratorName ? ` (${integratorName})` : ""}${isOwner ? " [Owner]" : ""}`}
    >
      <span className="truncate">
        {guestName}
      </span>
      <span className="flex-shrink-0 opacity-80">
        {nights}N
      </span>
    </div>
  );
}
