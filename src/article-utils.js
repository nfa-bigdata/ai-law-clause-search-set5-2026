export function normalizeText(value) {
  return String(value ?? "")
    .replace(/\f/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function filterArticles(articles, keyword) {
  const query = normalizeText(keyword).toLocaleLowerCase("ko-KR");
  if (!query) return articles;

  return articles.filter((article) => {
    const searchable = `${article.제목 ?? ""} ${article.본문 ?? ""}`.toLocaleLowerCase("ko-KR");
    return searchable.includes(query);
  });
}

export function makeSummary(body, maximumLength = 230) {
  const normalized = normalizeText(body);
  if (normalized.length <= maximumLength) return normalized;
  return `${normalized.slice(0, maximumLength).trimEnd()}…`;
}
