"use client";

const COUNTRY_TO_ISO2: Record<string, string> = {
  // East & Southeast Asia
  japan: "jp", 日本: "jp",
  china: "cn", 中國: "cn", 中国: "cn",
  "hong kong": "hk", 香港: "hk",
  macau: "mo", macao: "mo", 澳門: "mo", 澳门: "mo",
  taiwan: "tw", 台灣: "tw", 臺灣: "tw", 台湾: "tw",
  "south korea": "kr", korea: "kr", 韓國: "kr", 南韓: "kr", 韩国: "kr", 南韩: "kr",
  vietnam: "vn", 越南: "vn",
  thailand: "th", 泰國: "th", 泰国: "th",
  singapore: "sg", 新加坡: "sg",
  malaysia: "my", 馬來西亞: "my", 马来西亚: "my",
  indonesia: "id", 印尼: "id", 印度尼西亞: "id", 印度尼西亚: "id",
  philippines: "ph", 菲律賓: "ph", 菲律宾: "ph",
  cambodia: "kh", 柬埔寨: "kh",
  laos: "la", 寮國: "la", 老撾: "la", 老挝: "la",
  myanmar: "mm", 緬甸: "mm", 缅甸: "mm",
  brunei: "bn", 汶萊: "bn", 文萊: "bn", 文莱: "bn",
  mongolia: "mn", 蒙古: "mn",
  // South & Central Asia
  india: "in", 印度: "in",
  maldives: "mv", 馬爾代夫: "mv", 馬爾地夫: "mv", 马尔代夫: "mv",
  "sri lanka": "lk", 斯里蘭卡: "lk", 斯里兰卡: "lk",
  nepal: "np", 尼泊爾: "np", 尼泊尔: "np",
  bangladesh: "bd", 孟加拉: "bd",
  pakistan: "pk", 巴基斯坦: "pk",
  kazakhstan: "kz", 哈薩克: "kz", 哈萨克斯坦: "kz",
  uzbekistan: "uz", 烏茲別克: "uz", 乌兹别克斯坦: "uz",
  // Europe
  "united kingdom": "gb", uk: "gb", 英國: "gb", 英国: "gb",
  italy: "it", 意大利: "it", 義大利: "it",
  france: "fr", 法國: "fr", 法国: "fr",
  netherlands: "nl", 荷蘭: "nl", 荷兰: "nl",
  germany: "de", 德國: "de", 德国: "de",
  finland: "fi", 芬蘭: "fi", 芬兰: "fi",
  spain: "es", 西班牙: "es",
  portugal: "pt", 葡萄牙: "pt",
  switzerland: "ch", 瑞士: "ch",
  austria: "at", 奧地利: "at", 奥地利: "at",
  belgium: "be", 比利時: "be", 比利时: "be",
  ireland: "ie", 愛爾蘭: "ie", 爱尔兰: "ie",
  sweden: "se", 瑞典: "se",
  norway: "no", 挪威: "no",
  denmark: "dk", 丹麥: "dk", 丹麦: "dk",
  iceland: "is", 冰島: "is", 冰岛: "is",
  greece: "gr", 希臘: "gr", 希腊: "gr",
  turkey: "tr", türkiye: "tr", 土耳其: "tr",
  poland: "pl", 波蘭: "pl", 波兰: "pl",
  czechia: "cz", "czech republic": "cz", 捷克: "cz",
  hungary: "hu", 匈牙利: "hu",
  croatia: "hr", 克羅地亞: "hr", 克羅埃西亞: "hr",
  // Oceania & Americas
  australia: "au", 澳洲: "au", 澳大利亞: "au", 澳大利亚: "au",
  "new zealand": "nz", 紐西蘭: "nz", 新西蘭: "nz", 新西兰: "nz",
  canada: "ca", 加拿大: "ca",
  "united states": "us", usa: "us", 美國: "us", 美国: "us",
  mexico: "mx", 墨西哥: "mx",
  brazil: "br", 巴西: "br",
  // Middle East & Africa
  uae: "ae", "united arab emirates": "ae", 阿聯酋: "ae", 阿拉伯聯合大公國: "ae", 阿联酋: "ae",
  qatar: "qa", 卡塔爾: "qa", 卡達: "qa", 卡塔尔: "qa",
  "saudi arabia": "sa", 沙地阿拉伯: "sa", 沙烏地阿拉伯: "sa", 沙特阿拉伯: "sa",
  oman: "om", 阿曼: "om",
  jordan: "jo", 約旦: "jo", 约旦: "jo",
  israel: "il", 以色列: "il",
  egypt: "eg", 埃及: "eg",
  "south africa": "za", 南非: "za",
  morocco: "ma", 摩洛哥: "ma",
  kenya: "ke", 肯雅: "ke", 肯亞: "ke", 肯尼亚: "ke",
  mauritius: "mu", 毛里求斯: "mu", 模里西斯: "mu",
  ethiopia: "et", 埃塞俄比亞: "et", 衣索比亞: "et",
  tanzania: "tz", 坦桑尼亞: "tz", 坦尚尼亞: "tz",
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
  const key = countryEn.trim().toLowerCase();
  const iso2 = COUNTRY_TO_ISO2[key] ?? COUNTRY_TO_ISO2[countryEn.trim()];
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
