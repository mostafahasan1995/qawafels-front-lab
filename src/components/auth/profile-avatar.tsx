"use client";
import { useState } from "react";

/** The fallback is presentation only; it is never attached as uploaded user media. */
export default function ProfileAvatar({
  src,
  alt,
  size = 96,
}: {
  src?: string | null;
  alt: string;
  size?: number;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const hasPhoto = !!src && failedSrc !== src;
  return (
    <div
      className="flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-slate-100"
      style={{ width: size, height: size }}
    >
      {hasPhoto ? (
        <img
          src={src!}
          alt={alt}
          className="h-full w-full object-cover"
          onError={() => setFailedSrc(src!)}
        />
      ) : (
        <img
          src="/logo-tight.png"
          alt={alt}
          className="h-[72%] w-[72%] object-contain grayscale opacity-45"
        />
      )}
    </div>
  );
}
