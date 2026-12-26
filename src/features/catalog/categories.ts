export const SERVICE_TYPES = [
  "topup",
  "game",
  "rental",
  "subscription",
] as const;

export type ServiceType = (typeof SERVICE_TYPES)[number];

export const SERVICE_LABELS: Record<ServiceType, string> = {
  topup: "شحن العملات",
  game: "ألعاب رقمية",
  rental: "تأجير الحسابات",
  subscription: "اشتراكات وبطاقات",
};

export const SERVICE_BADGES: Record<ServiceType, string> = {
  topup: "شحن فوري",
  game: "لعبة كاملة",
  rental: "تأجير حساب",
  subscription: "اشتراك رقمي",
};

export const SERVICE_CTA_LABELS: Record<ServiceType, string> = {
  topup: "اطلب الشحن الآن",
  game: "اشترِ اللعبة الآن",
  rental: "استأجر الحساب الآن",
  subscription: "فعّل الاشتراك الآن",
};

export const SERVICE_BADGE_STYLES: Record<ServiceType, string> = {
  topup: "bg-sky-500/20 text-sky-200 ring-1 ring-sky-400/35",
  game: "bg-indigo-500/20 text-indigo-200 ring-1 ring-indigo-400/35",
  rental: "bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/40",
  subscription: "bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/35",
};

export function isServiceType(value: string): value is ServiceType {
  return (SERVICE_TYPES as readonly string[]).includes(value);
}

export function getServiceLabel(type: string): string {
  return isServiceType(type) ? SERVICE_LABELS[type] : SERVICE_LABELS.game;
}

export function getServiceBadge(type: string): string {
  return isServiceType(type) ? SERVICE_BADGES[type] : SERVICE_BADGES.game;
}

export function getServiceBadgeStyle(type: string): string {
  return isServiceType(type)
    ? SERVICE_BADGE_STYLES[type]
    : SERVICE_BADGE_STYLES.game;
}

export function getServiceCtaLabel(type: string): string {
  return isServiceType(type)
    ? SERVICE_CTA_LABELS[type]
    : SERVICE_CTA_LABELS.game;
}
