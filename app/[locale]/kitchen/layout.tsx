import { StaffBar } from "@/components/StaffBar";

export default function KitchenLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-full bg-mist">
      <StaffBar area="kitchen" />
      {children}
    </div>
  );
}
