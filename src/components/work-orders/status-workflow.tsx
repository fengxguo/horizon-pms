"use client";

import { cn } from "@/lib/utils";

const STEPS = [
  { key: "created", label: "Created" },
  { key: "scheduled", label: "Scheduled" },
  { key: "in_progress", label: "In Progress" },
  { key: "executed", label: "Executed" },
  { key: "completed", label: "Completed" },
];

const STEP_COLORS: Record<string, { active: string; completed: string }> = {
  created: {
    active: "bg-gray-500 text-white",
    completed: "bg-gray-500 text-white",
  },
  scheduled: {
    active: "bg-blue-500 text-white",
    completed: "bg-blue-500 text-white",
  },
  in_progress: {
    active: "bg-yellow-500 text-white",
    completed: "bg-yellow-500 text-white",
  },
  executed: {
    active: "bg-orange-500 text-white",
    completed: "bg-orange-500 text-white",
  },
  completed: {
    active: "bg-green-500 text-white",
    completed: "bg-green-500 text-white",
  },
};

interface StatusWorkflowProps {
  currentStatus: string;
  onStatusChange: (status: string) => void;
}

export function StatusWorkflow({
  currentStatus,
  onStatusChange,
}: StatusWorkflowProps) {
  const currentIndex = STEPS.findIndex((s) => s.key === currentStatus);

  return (
    <div className="flex items-center justify-between rounded-lg border p-4">
      {STEPS.map((step, index) => {
        const isCompleted = index < currentIndex;
        const isCurrent = index === currentIndex;
        const isFuture = index > currentIndex;

        return (
          <div key={step.key} className="flex items-center flex-1 last:flex-none">
            {/* Step circle + label */}
            <button
              onClick={() => onStatusChange(step.key)}
              className="flex flex-col items-center gap-1 group"
              title={`Set status to ${step.label}`}
            >
              <div
                className={cn(
                  "flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold transition-colors",
                  isCurrent && STEP_COLORS[step.key]?.active,
                  isCompleted && STEP_COLORS[step.key]?.completed,
                  isFuture &&
                    "border-2 border-muted-foreground/30 bg-background text-muted-foreground",
                  !isCurrent &&
                    !isCompleted &&
                    !isFuture &&
                    "bg-muted text-muted-foreground",
                  "group-hover:ring-2 group-hover:ring-ring group-hover:ring-offset-2"
                )}
              >
                {isCompleted ? (
                  <svg
                    className="h-4 w-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={3}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                ) : (
                  index + 1
                )}
              </div>
              <span
                className={cn(
                  "text-xs font-medium",
                  isCurrent && "text-foreground",
                  isCompleted && "text-foreground",
                  isFuture && "text-muted-foreground"
                )}
              >
                {step.label}
              </span>
            </button>

            {/* Connecting line */}
            {index < STEPS.length - 1 && (
              <div className="flex-1 mx-2">
                <div
                  className={cn(
                    "h-0.5 w-full",
                    index < currentIndex
                      ? "bg-primary"
                      : "bg-muted-foreground/20"
                  )}
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
