"use client";

import React from "react";
import { DEFAULT_LOGO_DATA_URI } from "@/lib/default-logo";

interface BrandCrestProps {
  logoUrl?: string | null;
  size?: number;
  className?: string;
}

export function BrandCrest({ logoUrl, size = 40, className = "" }: BrandCrestProps) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={logoUrl || DEFAULT_LOGO_DATA_URI}
      alt="eFootball Nepal Logo"
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`rounded-xl object-cover border border-hairline shrink-0 ${className}`}
    />
  );
}
