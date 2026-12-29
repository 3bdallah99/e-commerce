import { NotFoundNotice } from "@/features/catalog/not-found-notice";
import { StoreShell } from "@/features/catalog/store-shell";

/** For addresses that match no page, which no other layout covers. */
export default function NotFound() {
  return (
    <StoreShell>
      <NotFoundNotice />
    </StoreShell>
  );
}
