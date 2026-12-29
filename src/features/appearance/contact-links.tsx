import { directContacts, hasContact, socialLinks } from "./contact";
import { ContactIcon } from "./contact-icon";
import type { Contact } from "./settings";

/** Every way to reach the store that the admin filled in. */
export function ContactLinks({
  contact,
  message,
}: {
  contact: Contact;
  /** What a message to the store starts with. */
  message?: string;
}) {
  if (!hasContact(contact)) return null;
  const socials = socialLinks(contact);

  return (
    <div className="space-y-3 text-sm text-bone/75">
      <ul className="space-y-2.5">
        {directContacts(contact, message).map((link) => (
          <li key={link.key}>
            <a
              href={link.href}
              className="inline-flex min-w-0 max-w-full items-center gap-2.5 transition-colors hover:text-lilac"
            >
              <ContactIcon
                name={link.key}
                className="h-4 w-4 shrink-0 text-lilac"
              />
              <span className="shrink-0">{link.label}</span>
              <bdi dir="ltr" className="min-w-0 truncate font-semibold">
                {link.value}
              </bdi>
            </a>
          </li>
        ))}
      </ul>
      {contact.hours && <p className="text-xs text-bone/60">{contact.hours}</p>}
      {socials.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {socials.map((link) => (
            <li key={link.key}>
              <a
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-8 items-center rounded border-2 border-bone/20 px-2.5 text-xs text-bone/80 transition-colors hover:border-lilac hover:text-lilac"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
