import type { Metadata } from "next";
import { SimulatorScreen } from "@/screens/SimulatorScreen";

export const metadata: Metadata = {
  title: "Recovery Simulator",
};

export default function SimulatorPage() {
  return <SimulatorScreen />;
}
