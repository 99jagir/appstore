const EMAIL_DOMAIN_TYPOS: Record<string, string> = {
  "gma.com": "gmail.com",
  "gmai.com": "gmail.com",
  "gmial.com": "gmail.com",
  "gmail.co": "gmail.com",
  "gmail.con": "gmail.com",
  "gamil.com": "gmail.com",
  "hotnail.com": "hotmail.com",
  "hotmai.com": "hotmail.com",
  "outlok.com": "outlook.com",
  "outloo.com": "outlook.com",
  "yahooo.com": "yahoo.com",
  "yaho.com": "yahoo.com",
};

export function isValidEmailAddress(value: string): boolean {
  const email = value.trim().toLowerCase().replace(/\s+/g, "");
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return false;
  const [, domain = ""] = email.split("@");
  if (domain.startsWith(".") || domain.endsWith(".") || domain.includes("..")) return false;
  const labels = domain.split(".");
  if (labels.length < 2) return false;
  return (
    labels.every((label) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)) &&
    /^[a-z]{2,63}$/i.test(labels[labels.length - 1])
  );
}

export function getEmailDomainSuggestion(value: string): string | null {
  const email = value.trim().toLowerCase().replace(/\s+/g, "");
  const match = /^([^@\s]+)@([^@\s]+)$/.exec(email);
  if (!match) return null;
  const domain = match[2];
  if (["gmail.com", "hotmail.com", "outlook.com", "yahoo.com"].includes(domain)) {
    return null;
  }
  const correctedDomain = EMAIL_DOMAIN_TYPOS[domain];
  if (correctedDomain) return `${match[1]}@${correctedDomain}`;

  const providers = ["gmail.com", "hotmail.com", "outlook.com", "yahoo.com"];
  const closest = providers
    .map((provider) => ({ provider, distance: editDistance(domain, provider) }))
    .sort((left, right) => left.distance - right.distance)[0];
  if (closest && closest.distance <= 2) return `${match[1]}@${closest.provider}`;
  return null;
}

function editDistance(left: string, right: string): number {
  const rows = Array.from({ length: left.length + 1 }, (_, index) => [index]);
  for (let column = 1; column <= right.length; column++) rows[0][column] = column;
  for (let row = 1; row <= left.length; row++) {
    for (let column = 1; column <= right.length; column++) {
      rows[row][column] = Math.min(
        rows[row - 1][column] + 1,
        rows[row][column - 1] + 1,
        rows[row - 1][column - 1] + (left[row - 1] === right[column - 1] ? 0 : 1),
      );
    }
  }
  return rows[left.length][right.length];
}
