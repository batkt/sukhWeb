"use client";

import PermissionGuard from "@/components/PermissionGuard";

export default function SankhuuLayout({ children }: { children: React.ReactNode }) {
  return (
    <PermissionGuard
      paths={[
        "sankhuu",
        "/sankhuu",
        "sankhuu.shilenDans",
        "sankhuu.guilgee",
        "sankhuu.tailan",
        "sankhuu.tsalin",
        "sankhuu.ndsh",
        "sankhuu.hhoat",
      ]}
    >
      {children}
    </PermissionGuard>
  );
}
