"use client";

import Image, { type ImageProps } from "next/image";
import { useEffect, useState } from "react";

interface SafeImageProps extends Omit<ImageProps, "src" | "onError"> {
  src: string;
  fallbackSrc?: string;
}

export default function SafeImage({
  src,
  fallbackSrc = "/walk_run.jpg",
  alt,
  ...rest
}: SafeImageProps) {
  const [currentSrc, setCurrentSrc] = useState(src || fallbackSrc);

  useEffect(() => {
    setCurrentSrc(src || fallbackSrc);
  }, [src, fallbackSrc]);

  const isApiFile = currentSrc.startsWith("/api/");

  return (
    <Image
      {...rest}
      src={currentSrc}
      alt={alt}
      unoptimized={isApiFile || rest.unoptimized}
      onError={() => {
        if (currentSrc !== fallbackSrc) {
          setCurrentSrc(fallbackSrc);
        } else if (currentSrc !== "/walk_run.jpg") {
          setCurrentSrc("/walk_run.jpg");
        }
      }}
    />
  );
}
