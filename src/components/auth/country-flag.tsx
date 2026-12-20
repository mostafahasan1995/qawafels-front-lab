import { FlagImage } from "react-international-phone";

/** Syria is drawn locally so OS and dependency flag versions cannot show the old design. */
export default function CountryFlag({
  iso2,
  size = 28,
  className = "",
}: {
  iso2: string;
  size?: number;
  className?: string;
}) {
  if (iso2.toLowerCase() !== "sy")
    return <FlagImage iso2={iso2} size={size} className={className} />;
  return (
    <svg
      width={size}
      height={(size * 2) / 3}
      viewBox="0 0 90 60"
      aria-hidden="true"
      className={className}
    >
      <path fill="#007a3d" d="M0 0h90v20H0z" />
      <path fill="#fff" d="M0 20h90v20H0z" />
      <path fill="#000" d="M0 40h90v20H0z" />
      {[22.5, 45, 67.5].map((x) => (
        <polygon
          key={x}
          fill="#ce1126"
          transform={`translate(${x} 30)`}
          points="0,-7 1.65,-2.3 6.65,-2.16 2.66,0.86 4.1,5.66 0,2.8 -4.1,5.66 -2.66,0.86 -6.65,-2.16 -1.65,-2.3"
        />
      ))}
    </svg>
  );
}
