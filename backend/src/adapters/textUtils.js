/**
 * Clean provider payload text. NewsAPI and GNews truncate article bodies with
 * markers like "… [+13428 chars]" and return mixed line endings.
 */
export function cleanProviderText(text) {
  return String(text || '')
    .replace(/\s*(?:…|\.\.\.)\s*\[\+\d+\s*chars\]\s*$/i, '')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Prefer whichever of content/description is more substantial after cleaning,
 * then append the description when it adds distinct context.
 */
export function composeBody(content, description) {
  const cleanedContent = cleanProviderText(content);
  const cleanedDescription = cleanProviderText(description);

  if (!cleanedContent) return cleanedDescription;
  if (!cleanedDescription) return cleanedContent;

  const contentHasDescription = cleanedContent
    .toLowerCase()
    .includes(cleanedDescription.toLowerCase().slice(0, 60));
  if (contentHasDescription) return cleanedContent;

  return `${cleanedDescription}\n\n${cleanedContent}`;
}
