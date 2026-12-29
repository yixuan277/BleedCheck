import type { Metadata } from "next";
import { DashboardScreen } from "@/screens/DashboardScreen";

export const metadata: Metadata = {
  title: "Leak X-Ray",
};

export default function DashboardPage() {
  return <DashboardScreen />;
}
