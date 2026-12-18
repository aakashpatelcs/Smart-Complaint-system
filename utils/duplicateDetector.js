function normalizeText(text = '') {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .sort()
    .join(' ');
}

function similarityScore(a = '', b = '') {
  const left = new Set(normalizeText(a).split(' '));
  const right = new Set(normalizeText(b).split(' '));

  if (!left.size || !right.size) return 0;

  const intersection = [...left].filter((word) => right.has(word)).length;
  const union = new Set([...left, ...right]).size;

  return union === 0 ? 0 : intersection / union;
}

function detectDuplicate(title, description, complaintHistory = []) {
  if (!complaintHistory.length) return null;

  const currentText = `${title} ${description}`;
  let bestMatch = null;

  for (const complaint of complaintHistory) {
    const previousText = `${complaint.title || ''} ${complaint.description || ''}`;
    const score = similarityScore(currentText, previousText);

    if (score > 0.45 && (!bestMatch || score > bestMatch.score)) {
      bestMatch = { complaint, score };
    }
  }

  return bestMatch;
}

module.exports = {
  normalizeText,
  similarityScore,
  detectDuplicate,
};
