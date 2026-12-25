export const BRAND_NAME = "QERIS Technologies";
export const BRAND_PRIMARY = "QERIS";
export const BRAND_SECONDARY = "TECHNOLOGIES";

/** Never exposes the literal [COMPANY_NAME] placeholder as public visible branding. */
export function isConfiguredBrand(companyName: string): boolean {
  return Boolean(companyName) && companyName !== "[COMPANY_NAME]";
}

export function displayBrandName(companyName: string): string {
  if (!isConfiguredBrand(companyName)) return BRAND_NAME;
  return companyName.trim();
}

export function brandParts(companyName: string): { primary: string; secondary: string } {
  if (!isConfiguredBrand(companyName)) {
    return { primary: BRAND_PRIMARY, secondary: BRAND_SECONDARY };
  }
  const words = companyName.trim().split(/\s+/);
  const primary = words[0] ?? BRAND_PRIMARY;
  return {
    primary: primary.toUpperCase(),
    secondary: words.slice(1).join(" ").toUpperCase(),
  };
}
