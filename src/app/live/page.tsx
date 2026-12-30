import { LiveCamera } from "@/components/LiveCamera";

export const metadata = {
  title: "Live Detection Studio — SmartLab AI",
};

export default function LivePage() {
  return (
    <div className="space-y-2">
      <LiveCamera />
    </div>
  );
}
