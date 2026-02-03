"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Navigation } from "lucide-react";
import { cn } from "@/lib/utils";

interface DashboardNavbarProps {
  variant?: "dark" | "light";
}

export function DashboardNavbar({ variant = "dark" }: DashboardNavbarProps) {
  const pathname = usePathname();
  const isClientPage = pathname?.startsWith("/client");

  // Styles selon la variante
  const styles = {
    dark: {
      container: "bg-[#1e293b] border-gray-700",
      active: "bg-cyan-500/20 text-cyan-400 border-cyan-500/30",
      inactive: "text-gray-400 hover:text-gray-300 hover:bg-gray-800/50 border-gray-600",
      text: "text-white",
    },
    light: {
      container: "bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700",
      active: "bg-blue-500/20 text-blue-600 dark:text-blue-400 border-blue-500/30",
      inactive: "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 border-gray-300 dark:border-gray-600",
      text: "text-gray-900 dark:text-white",
    },
  };

  const currentStyles = styles[variant];

  return (
    <nav className={cn(
      "sticky top-0 z-50 border-b shadow-sm",
      currentStyles.container
    )}>
      <div className="container mx-auto px-4 py-3">
        <div className="flex items-center justify-between">
          {/* Logo et titre */}
          <Link href="/" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
            <div className={cn(
              "flex items-center gap-2 px-3 py-1.5 rounded-lg border",
              variant === "dark" 
                ? "bg-cyan-500/20 border-cyan-500/30" 
                : "bg-blue-500/20 border-blue-500/30"
            )}>
              <span className={cn(
                "font-bold text-lg tracking-wider",
                variant === "dark" ? "text-cyan-400" : "text-blue-600 dark:text-blue-400"
              )}>
                SOTU
              </span>
            </div>
            <span className={cn("font-semibold text-sm hidden sm:inline", currentStyles.text)}>
              {variant === "dark" ? "Dashboard Trafic" : "Assistant Trafic"}
            </span>
          </Link>

          {/* Navigation links */}
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-lg border transition-all",
                pathname === "/"
                  ? currentStyles.active
                  : currentStyles.inactive
              )}
            >
              <LayoutDashboard className="h-4 w-4" />
              <span className="hidden sm:inline">Dashboard</span>
              <span className="sm:hidden">Admin</span>
            </Link>
            <Link
              href="/client"
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-lg border transition-all",
                isClientPage
                  ? currentStyles.active
                  : currentStyles.inactive
              )}
            >
              <Navigation className="h-4 w-4" />
              <span className="hidden sm:inline">Client</span>
              <span className="sm:hidden">Nav</span>
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
}
