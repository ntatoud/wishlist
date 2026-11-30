/** The site a link leads to, without its `www.`: "example.com". */
export const linkDomain = (url: string): string =>
  new URL(url).hostname.replace(/^www\./u, "");
