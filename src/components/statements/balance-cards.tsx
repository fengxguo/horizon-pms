"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCents } from "@/lib/utils";
import { cn } from "@/lib/utils";
import {
  ArrowLeftRight,
  TrendingUp,
  Wallet,
  Banknote,
} from "lucide-react";

interface BalanceCardsProps {
  previousBalance: number;
  currentBalance: number;
  totalBalance: number;
  availableWithdrawal: number;
}

export function BalanceCards({
  previousBalance,
  currentBalance,
  totalBalance,
  availableWithdrawal,
}: BalanceCardsProps) {
  const cards = [
    {
      title: "Previous Balance",
      value: previousBalance,
      icon: ArrowLeftRight,
      colorClass: "text-foreground",
    },
    {
      title: "Current Month",
      value: currentBalance,
      icon: TrendingUp,
      colorClass:
        currentBalance > 0
          ? "text-emerald-600"
          : currentBalance < 0
            ? "text-red-600"
            : "text-foreground",
    },
    {
      title: "Total Balance",
      value: totalBalance,
      icon: Wallet,
      colorClass:
        totalBalance > 0
          ? "text-emerald-600"
          : totalBalance < 0
            ? "text-red-600"
            : "text-foreground",
    },
    {
      title: "Available Withdrawal",
      value: availableWithdrawal,
      icon: Banknote,
      colorClass: "text-blue-600",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => (
        <Card key={card.title}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              {card.title}
            </CardTitle>
            <card.icon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className={cn("text-2xl font-bold", card.colorClass)}>
              {formatCents(card.value)}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
