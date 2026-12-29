import type { SVGProps } from "react";
import type { CategoryIcon as CategoryIconName } from "@/db/schema";
import {
  BoltIcon,
  CardIcon,
  ClockTimerIcon,
  CrownIcon,
  GamepadIcon,
  GiftIcon,
  KeyIcon,
  ScreenIcon,
  ShieldCheckIcon,
  StarIcon,
} from "./icons";

type IconProps = SVGProps<SVGSVGElement>;

/** The icons an admin can choose from for a category. */
export const CATEGORY_ICONS: Record<
  CategoryIconName,
  { label: string; Icon: (props: IconProps) => React.ReactNode }
> = {
  bolt: { label: "برق", Icon: BoltIcon },
  gamepad: { label: "يد تحكم", Icon: GamepadIcon },
  clock: { label: "ساعة", Icon: ClockTimerIcon },
  shield: { label: "درع", Icon: ShieldCheckIcon },
  gift: { label: "هدية", Icon: GiftIcon },
  card: { label: "بطاقة", Icon: CardIcon },
  key: { label: "مفتاح", Icon: KeyIcon },
  star: { label: "نجمة", Icon: StarIcon },
  crown: { label: "تاج", Icon: CrownIcon },
  screen: { label: "شاشة", Icon: ScreenIcon },
};

export function CategoryIcon({
  name,
  ...props
}: { name: CategoryIconName } & IconProps) {
  const { Icon } = CATEGORY_ICONS[name];
  return <Icon {...props} />;
}
