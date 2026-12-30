"use client";

import React from "react";
import { Sidebar } from "@/components/Sidebar";
import { Navbar } from "@/components/Navbar";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#07111F] text-[#F5F8FC]">
      <Sidebar />
      <div className="flex min-h-screen flex-col lg:pl-64">
        <Navbar />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-[1440px]">{children}</div>
        </main>
        <footer className="border-t border-white/[0.06] bg-[#07111F]/90 px-4 py-4 sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-2 text-xs text-[#8FA4B9] sm:flex-row">
            <span>
              SmartLab AI · Intelligent Laboratory Equipment Detection System
            </span>
            <span className="font-mono text-[11px] text-[#8FA4B9]/80">
              Next.js App Router · Roboflow Workflow laboratory-vgds4
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}
