"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Upload,
  Users,
  Briefcase,
  GitCompare,
  FileText,
} from "lucide-react";

const navItems = [
  {
    title: "概览",
    href: "/",
    icon: LayoutDashboard,
    shortcut: "G",
  },
  {
    title: "上传简历",
    href: "/upload",
    icon: Upload,
    shortcut: "U",
  },
  {
    title: "候选人管理",
    href: "/candidates",
    icon: Users,
    shortcut: "C",
  },
  {
    title: "岗位管理",
    href: "/jobs",
    icon: Briefcase,
    shortcut: "J",
  },
  {
    title: "候选人对比",
    href: "/compare",
    icon: GitCompare,
    shortcut: "M",
  },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden w-64 shrink-0 border-r bg-card lg:block">
      <div className="flex h-full flex-col">
        {/* Logo */}
        <div className="flex h-16 items-center gap-2 border-b px-6">
          <FileText className="h-6 w-6 text-primary" />
          <span className="text-lg font-bold">智能简历分析</span>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 p-4">
          {navItems.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
                  isActive
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                )}
              >
                <div className="flex items-center gap-3">
                  <item.icon className="h-5 w-5" />
                  {item.title}
                </div>
                <kbd className="kbd text-[9px] opacity-60">
                  Shift+{item.shortcut}
                </kbd>
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="border-t p-4">
          <p className="text-xs text-muted-foreground">
            AI 驱动的智能简历分析平台
          </p>
        </div>
      </div>
    </aside>
  );
}
