import { type Contact, SOCIAL_KEYS, type SocialKey } from "./settings";

/** The places a link may lead to, and how a name becomes a link there. */
export const SOCIALS: Record<
  SocialKey,
  { label: string; hosts: string[]; profile: string }
> = {
  instagram: {
    label: "إنستغرام",
    hosts: ["instagram.com"],
    profile: "https://www.instagram.com/",
  },
  tiktok: {
    label: "تيك توك",
    hosts: ["tiktok.com"],
    profile: "https://www.tiktok.com/@",
  },
  snapchat: {
    label: "سناب شات",
    hosts: ["snapchat.com"],
    profile: "https://www.snapchat.com/add/",
  },
  x: {
    label: "إكس",
    hosts: ["x.com", "twitter.com"],
    profile: "https://x.com/",
  },
  youtube: {
    label: "يوتيوب",
    hosts: ["youtube.com", "youtu.be"],
    profile: "https://www.youtube.com/@",
  },
  telegram: {
    label: "تيليجرام",
    hosts: ["t.me", "telegram.me"],
    profile: "https://t.me/",
  },
  facebook: {
    label: "فيسبوك",
    hosts: ["facebook.com", "fb.com"],
    profile: "https://www.facebook.com/",
  },
  discord: {
    label: "ديسكورد",
    hosts: ["discord.gg", "discord.com"],
    profile: "https://discord.gg/",
  },
};

export type ContactLink = {
  key: "whatsapp" | "phone" | "email";
  label: string;
  /** The number or address itself, to read or copy. */
  value: string;
  href: string;
};

/**
 * The direct ways to reach the store, without the ones left empty. A message
 * on WhatsApp starts with `message`, such as the number of an order.
 */
export function directContacts(contact: Contact, message = ""): ContactLink[] {
  const { whatsapp, phone, email } = contact;
  const links: ContactLink[] = [];
  if (whatsapp) {
    links.push({
      key: "whatsapp",
      label: "واتساب",
      value: `+${whatsapp}`,
      href: `https://wa.me/${whatsapp}${message ? `?text=${encodeURIComponent(message)}` : ""}`,
    });
  }
  if (phone) {
    links.push({
      key: "phone",
      label: "اتصال",
      value: `+${phone}`,
      href: `tel:+${phone}`,
    });
  }
  if (email) {
    links.push({
      key: "email",
      label: "البريد الإلكتروني",
      value: email,
      href: `mailto:${email}${message ? `?subject=${encodeURIComponent(message)}` : ""}`,
    });
  }
  return links;
}

export function socialLinks(contact: Contact) {
  return SOCIAL_KEYS.flatMap((key) => {
    const href = contact.social[key];
    return href ? [{ key, label: SOCIALS[key].label, href }] : [];
  });
}

export function hasContact(contact: Contact): boolean {
  return directContacts(contact).length > 0 || socialLinks(contact).length > 0;
}
