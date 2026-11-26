import { AppFooter } from "@/components/app-footer";
import { AppHeader } from "@/components/app-header";

export default function AppGroupLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <AppHeader />
      <div className="flex-1">{children}</div>
      <AppFooter />
    </div>
  );
}
