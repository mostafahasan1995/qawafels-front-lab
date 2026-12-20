"use client";

import Image from "next/image";

export default function RiyalIcon({
  className,
  alt = "SAR",
}: {
  className?: string;
  alt?: string;
}) {
  return (
    <Image
      src="/Riyal.svg"
      width={20}
      height={20}
      alt={alt}
      className={className ?? "w-4 h-4"}
    />
  );
}
