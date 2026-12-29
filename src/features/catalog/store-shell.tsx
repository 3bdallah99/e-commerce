import { StoreFooter } from "./store-footer";
import { StoreHeader } from "./store-header";

/** The header and footer around every page customers see. */
export function StoreShell({ children }: { children: React.ReactNode }) {
  return (
    // Room for the bottom menu on phones.
    <div className="flex min-h-full flex-1 flex-col pb-18 lg:pb-0">
      <StoreHeader />
      <div className="flex-1">{children}</div>
      <StoreFooter />
    </div>
  );
}
