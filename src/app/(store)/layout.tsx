import { StoreShell } from "@/features/catalog/store-shell";

export default function StoreLayout({ children }: LayoutProps<"/">) {
  return <StoreShell>{children}</StoreShell>;
}
