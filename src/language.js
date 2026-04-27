export function getPreferredInterfaceLanguage(languages, fallbackLanguage = "") {
  const candidates =
    Array.isArray(languages) && languages.length > 0 ? languages : [fallbackLanguage];

  for (const language of candidates) {
    const normalized = String(language ?? "").toLowerCase();

    if (normalized.startsWith("zh")) {
      return "zh";
    }

    if (normalized.startsWith("en")) {
      return "en";
    }
  }

  return "en";
}
