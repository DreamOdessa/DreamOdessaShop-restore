// Cache busting utility for forcing browser to reload assets
export const CACHE_BUSTER = Date.now().toString();

export function getCachedImageUrl(imagePath: string): string {
  return `${imagePath}?cb=${CACHE_BUSTER}`;
}