const HOSTS = ['meitudata.com', 'meitu.com', 'meitubase.com', 'meituyun.com', 'meipai.com'];

export function isWinkUrl(value: string): boolean {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return false;
    return HOSTS.some((h) => url.hostname === h || url.hostname.endsWith('.' + h));
  } catch {
    return false;
  }
}
