const BACKGROUND_PATH = '/assets/';
const BACKGROUND_EXTENSION = '.png';

const camelCase = new RegExp('[A-Z]', 'g');

export const getBackground = (identifier: string): string => {
  const baseName = encodeURIComponent(
    identifier.replaceAll(camelCase, (letter) => `-${letter.toLowerCase()}`),
  );

  return [BACKGROUND_PATH, baseName, BACKGROUND_EXTENSION].join('');
};
