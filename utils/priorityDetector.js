function detectPriority(title = '', description = '') {
  const text = `${title} ${description}`.toLowerCase();

  const highKeywords = ['electricity', 'power', 'fire', 'security', 'safety', 'water', 'leak', 'flood', 'broken gate', 'theft', 'harassment', 'medical', 'accident'];
  const mediumKeywords = ['wifi', 'internet', 'projector', 'lab', 'classroom', 'washroom', 'toilet', 'fan', 'parking', 'gate', 'dust', 'cleanliness'];
  const lowKeywords = ['late', 'delay', 'lighting', 'noise', 'minor', 'small'];

  const score = {
    HIGH: 0,
    MEDIUM: 0,
    LOW: 0,
  };

  highKeywords.forEach((keyword) => {
    if (text.includes(keyword)) score.HIGH += 2;
  });

  mediumKeywords.forEach((keyword) => {
    if (text.includes(keyword)) score.MEDIUM += 1;
  });

  lowKeywords.forEach((keyword) => {
    if (text.includes(keyword)) score.LOW += 1;
  });

  if (score.HIGH >= 2 || /\b(emergency|urgent|danger|unsafe|leak|no water|no power)\b/.test(text)) {
    return { priority: 'HIGH', reason: 'Critical infrastructure or safety issue.' };
  }

  if (score.MEDIUM >= 1 || /\b(important|cannot|unable|issue|problem)\b/.test(text)) {
    return { priority: 'MEDIUM', reason: 'Needs timely attention but is not critical.' };
  }

  return { priority: 'LOW', reason: 'Low-impact issue or minor inconvenience.' };
}

module.exports = {
  detectPriority,
};
