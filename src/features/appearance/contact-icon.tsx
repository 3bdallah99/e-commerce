import type { SVGProps } from "react";
import type { ContactLink } from "./contact";

const PATHS: Record<ContactLink["key"], string[]> = {
  whatsapp: [
    "M3.5 20.5l1.3-4.4A8.5 8.5 0 1 1 8 19.3z",
    "M8.8 8.6c0 3.6 3 6.6 6.6 6.6l.9-1.9-2.3-1.1-1 1a6 6 0 0 1-2.2-2.2l1-1-1.1-2.3z",
  ],
  phone: [
    "M5 3.5h3.6l1.8 4.6-2.3 1.6a12 12 0 0 0 6.2 6.2l1.6-2.3 4.6 1.8V19a1.6 1.6 0 0 1-1.7 1.6A16.8 16.8 0 0 1 3.4 5.2 1.6 1.6 0 0 1 5 3.5z",
  ],
  email: ["M3.5 6h17v12.5h-17z", "M4 6.5l8 6.5 8-6.5"],
};

export function ContactIcon({
  name,
  ...props
}: { name: ContactLink["key"] } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {PATHS[name].map((path) => (
        <path key={path} d={path} />
      ))}
    </svg>
  );
}
