import type { IconName } from "../../types/store";

export const categoryIconPresets: {
  icon: IconName;
  label: string;
  artwork: string;
}[] = [
  { icon: "leaf", label: "Groceries", artwork: "🛒" },
  { icon: "sprout", label: "Organic Products", artwork: "🌱" },
  { icon: "utensils", label: "Kitchen", artwork: "🍳" },
  { icon: "gift", label: "Gifts", artwork: "🎁" },
  { icon: "flame", label: "Pooja Store", artwork: "🪔" },
  { icon: "book", label: "Stationery", artwork: "📚" },
  { icon: "heart", label: "Fancy Items", artwork: "💎" },
  { icon: "party", label: "Decorations", artwork: "🎉" },
  { icon: "electronics", label: "Electronics", artwork: "📱" },
  { icon: "toys", label: "Toys", artwork: "🧸" },
];

export function CategoryIcon({ icon, size = 27 }: { icon: IconName; size?: number }) {
  const artwork = categoryIconPresets.find((preset) => preset.icon === icon)?.artwork ?? "🛍️";

  return (
    <span
      aria-hidden="true"
      className="inline-block leading-none"
      style={{
        fontSize: size,
        filter: "drop-shadow(0 3px 2px rgba(3, 68, 74, 0.2))",
        transform: "perspective(80px) rotateX(-8deg) rotateY(-8deg)",
      }}
    >
      {artwork}
    </span>
  );
}
