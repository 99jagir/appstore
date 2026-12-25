export function capitalizeWords(value: string): string {
  return value
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase()
    .replace(
      /(^|[\s'’./-])(\p{L})/gu,
      (_match, separator: string, letter: string) => `${separator}${letter.toUpperCase()}`,
    );
}
