// The PNG is used as a mask so the icon takes the text color (text-*),
// like the lucide icons it sits next to.
const MASK =
  "url('/images/icons/camel-footprint.png') center / contain no-repeat";

export default function CamelFootprintIcon({
  className,
}: {
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`block shrink-0 bg-current ${className ?? "w-6 h-6"}`}
      style={{ WebkitMask: MASK, mask: MASK }}
    />
  );
}
