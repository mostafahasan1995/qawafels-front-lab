import { useId } from "react";

type FooterBrandLogoProps = {
  src: string;
  alt: string;
  className?: string;
  whiteArtwork: boolean;
};

/** Render the configured white-on-dark footer artwork as brown ink on sand. */
export default function FooterBrandLogo({
  src,
  alt,
  className,
  whiteArtwork,
}: FooterBrandLogoProps) {
  const filterId = "footer-ink-" + useId().replace(/:/g, "");
  return (
    <>
      {whiteArtwork && (
        <svg
          width="0"
          height="0"
          aria-hidden="true"
          focusable="false"
          style={{ position: "absolute" }}
        >
          <defs>
            <filter id={filterId} colorInterpolationFilters="sRGB">
              <feColorMatrix
                type="matrix"
                values="0 0 0 0 0.267  0 0 0 0 0.145  0 0 0 0 0.094  0.4252 1.4304 0.1444 0 -1"
              />
              <feComposite in2="SourceGraphic" operator="in" />
            </filter>
          </defs>
        </svg>
      )}
      <img
        src={src}
        alt={alt}
        width={128}
        height={96}
        className={className}
        style={whiteArtwork ? { filter: "url(#" + filterId + ")" } : undefined}
      />
    </>
  );
}
