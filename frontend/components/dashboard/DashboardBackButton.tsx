import { ChevronLeft } from "lucide-react";
import { Link } from "react-router-dom";

export default function DashboardBackButton() {
  return (
    <Link
      to="/dashboard"
      aria-label="Back to dashboard"
      title="Back to dashboard"
      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-orange-200 bg-white text-[#ff9900] hover:bg-orange-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff9900] focus-visible:ring-offset-2"
    >
      <ChevronLeft size={20} strokeWidth={2.5} aria-hidden="true" />
    </Link>
  );
}