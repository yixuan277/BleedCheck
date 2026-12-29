import type { Metadata } from "next";
import { UploadScreen } from "@/screens/UploadScreen";

export const metadata: Metadata = {
  title: "Upload",
};

export default function UploadPage() {
  return <UploadScreen />;
}
