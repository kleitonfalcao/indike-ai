'use client';

import Image from 'next/image';
import { useTheme } from '@/components/ui/ThemeProvider';

interface BrandLogoProps {
  variant?: 'wordmark' | 'icon';
  tenantName?: string;
  heightClass?: string;
  priority?: boolean;
}

/**
 * Renders the transparent Indike logo (light/dark) using next/image.
 * Automatically falls back to text branding when a White-Label tenant renames the operation.
 */
export function BrandLogo({
  variant = 'wordmark',
  tenantName = 'Indike',
  heightClass,
  priority = false,
}: BrandLogoProps) {
  const { theme } = useTheme();
  const isDefaultBrand = tenantName.trim().toLowerCase() === 'indike';

  if (!isDefaultBrand) {
    return (
      <span className="text-lg font-bold tracking-tight text-[var(--color-text)]">
        {tenantName}
      </span>
    );
  }

  if (variant === 'icon') {
    const src =
      theme === 'dark'
        ? '/brand/indike-icon-dark.png'
        : '/brand/indike-icon-light.png';
    return (
      <Image
        src={src}
        alt="Indike"
        width={536}
        height={494}
        priority={priority}
        className={`${heightClass ?? 'h-9'} w-auto object-contain`}
      />
    );
  }

  const src =
    theme === 'dark'
      ? '/brand/indike-logo-dark.png'
      : '/brand/indike-logo-light.png';
  return (
    <Image
      src={src}
      alt="Indike"
      width={656}
      height={187}
      priority={priority}
      className={`${heightClass ?? 'h-8'} w-auto object-contain`}
    />
  );
}
