const relevantPathMatcher = new RegExp('/*(?<path>.*)/*');

export const baseUrl = new URL('/', self.location.href);

export const amend = (path: string): URL => {
  const result = new URL(baseUrl);
  result.pathname = path;

  return result;
};

export const getSegments = (path: string): string[] => {
  const relevantPath = relevantPathMatcher.exec(path)?.groups?.path;
  if (!relevantPath?.length) return [];
  return relevantPath.split('/').map((segment) => decodeURIComponent(segment));
};

export const getPath = (segments: string[]): string =>
  `/${segments.map((segment) => encodeURIComponent(segment)).join('/')}`;
