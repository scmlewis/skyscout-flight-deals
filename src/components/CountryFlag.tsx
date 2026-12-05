"use client";

const COUNTRY_EN_TO_ISO2: Record<string, string> = {
  Japan: "jp",
  Vietnam: "vn",
  Thailand: "th",
  Singapore: "sg",
  Malaysia: "my",
  Indonesia: "id",
  Philippines: "ph",
  Taiwan: "tw",
  "South Korea": "kr",
  "United Kingdom": "gb",
  Italy: "it",
  France: "fr",
  Netherlands: "nl",
  Germany: "de",
  Finland: "fi",
  Spain: "es",
  Australia: "au",
  "New Zealand": "nz",
  Canada: "ca",
  "United States": "us",
  UAE: "ae",
  Qatar: "qa",
  Maldives: "mv",
  "Hong Kong": "hk",
  Macau: "mo",
  China: "cn",
};

interface CountryFlagProps {
  countryEn: string;
  size?: number;
  className?: string;
}

/**
 * Renders a crisp circular SVG national flag (using open-source circle-flags)
 * with a subtle ring so light flags (e.g. Japan, South Korea) remain sharp in both themes.
 */
export function CountryFlag({
  countryEn,
  size = 18,
  className = "",
}: CountryFlagProps) {
  const iso2 = COUNTRY_EN_TO_ISO2[countryEn];
  if (!iso2) return null;

  return (
    <img
      src={`https://hatscripts.github.io/circle-flags/flags/${iso2}.svg`}
      alt={countryEn}
      width={size}
      height={size}
      loading="lazy"
      className={`rounded-full object-cover shrink-0 ring-1 ring-black/10 dark:ring-white/15 ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
