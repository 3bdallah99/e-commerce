import { AppearanceHeader } from "@/features/admin/appearance/views";

/** Pages inside still check for an admin themselves. */
export default function AppearanceLayout({
  children,
}: LayoutProps<"/admin/appearance">) {
  return (
    <>
      <AppearanceHeader />
      {children}
    </>
  );
}
