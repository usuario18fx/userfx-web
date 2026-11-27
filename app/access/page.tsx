import type { Metadata } from "next";
import AccessHub from "@/components/FX/AccessHub";

export const metadata: Metadata = {
  title: "USER FX — Private Access Hub",
  description: "Private Telegram identity verification and paid access to USER FX.",
};

export default function AccessPage() {
  return <AccessHub />;
}
