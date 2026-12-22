/**
 * Site feature flags.
 *
 * These are evaluated at build time (static site). To change them, set the
 * GitHub Actions variable that .github/workflows/pages.yml reads (Settings →
 * Secrets and variables → Actions → Variables) and publish the site again.
 */

/**
 * When active, ALL routes display the "Coming Soon" screen, and no other
 * pages can be accessed. It is enabled via PUBLIC_COMING_SOON="true".
 */
export const comingSoon = import.meta.env.PUBLIC_COMING_SOON === "true";
