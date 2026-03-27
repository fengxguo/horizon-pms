"use client";

import { useState } from "react";
import Sidebar from "@/components/sidebar";
import Header from "@/components/header";

interface DashboardShellProps {
  user: {
    name: string;
    role: string;
    language: string;
  };
  children: React.ReactNode;
}

export default function DashboardShell({
  user,
  children,
}: DashboardShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-muted/50">
      <Sidebar
        user={user}
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
      />

      {/* Main area offset by sidebar width */}
      <div className="transition-all duration-300 lg:pl-[260px]">
        <Header
          user={user}
          onMobileMenuToggle={() => setSidebarOpen(!sidebarOpen)}
        />

        <main className="p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
