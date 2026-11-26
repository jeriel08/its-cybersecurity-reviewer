import { AppHeader } from "@/components/app-header";

export default function AppGroupLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      {children}
    </div>
  );
}
