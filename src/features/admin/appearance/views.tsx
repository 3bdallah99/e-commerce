import Link from "next/link";
import { resolveAdminPageAccess } from "../auth";
import { ContactEditor } from "./contact-editor";
import { FooterEditor } from "./footer-editor";
import { GamesEditor } from "./games-editor";
import { HomeEditor } from "./home-editor";
import { IdentityEditor } from "./identity-editor";
import {
  countProductsByGame,
  getSettingsForAdmin,
  listFeaturedChoices,
} from "./queries";
import { AppearanceTabs } from "./tabs";
import { TickerEditor } from "./ticker-editor";

/** The title and tabs above every part of the store's look. */
export function AppearanceHeader() {
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-bold">شكل المتجر</h1>
        <Link href="/" className="text-sm font-bold text-lilac hover:underline">
          عرض المتجر
        </Link>
      </div>
      <AppearanceTabs />
    </>
  );
}

export async function IdentityView() {
  const access = await resolveAdminPageAccess();
  if (access.kind === "forbidden") return null;
  const { identity } = await getSettingsForAdmin();
  return <IdentityEditor identity={identity} />;
}

export async function HomeView() {
  const access = await resolveAdminPageAccess();
  if (access.kind === "forbidden") return null;
  const [{ home }, products] = await Promise.all([
    getSettingsForAdmin(),
    listFeaturedChoices(),
  ]);
  return <HomeEditor home={home} products={products} />;
}

export async function TickerView() {
  const access = await resolveAdminPageAccess();
  if (access.kind === "forbidden") return null;
  const { ticker } = await getSettingsForAdmin();
  return <TickerEditor ticker={ticker} />;
}

export async function GamesView() {
  const access = await resolveAdminPageAccess();
  if (access.kind === "forbidden") return null;
  const { games } = await getSettingsForAdmin();
  const counts = await countProductsByGame(games.list);
  return <GamesEditor games={games.list} counts={counts} />;
}

export async function FooterView() {
  const access = await resolveAdminPageAccess();
  if (access.kind === "forbidden") return null;
  const { footer } = await getSettingsForAdmin();
  return <FooterEditor footer={footer} />;
}

export async function ContactView() {
  const access = await resolveAdminPageAccess();
  if (access.kind === "forbidden") return null;
  const { contact } = await getSettingsForAdmin();
  return <ContactEditor contact={contact} />;
}
