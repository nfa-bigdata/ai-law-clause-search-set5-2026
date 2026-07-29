import { useEffect, useMemo, useState } from "react";
import { filterArticles, makeSummary, normalizeText } from "./article-utils.js";

const CARD_NEWS = [
  { file: "카드뉴스1.png", alt: "AI 기본법 핵심 내용을 5장으로 안내하는 카드뉴스" },
  { file: "카드뉴스2.png", alt: "고영향 인공지능의 안전 의무를 안내하는 카드뉴스" },
  { file: "카드뉴스3.png", alt: "인공지능 정책에 관한 국가의 책무를 안내하는 카드뉴스" },
  { file: "카드뉴스4.png", alt: "인공지능과 국민의 권리를 안내하는 카드뉴스" },
  { file: "카드뉴스5.png", alt: "인공지능 기본법의 벌칙 체계를 안내하는 카드뉴스" },
];

function getInitialKeyword() {
  return new URLSearchParams(window.location.search).get("q") ?? "";
}

function ArticleCard({ article, index }) {
  const body = normalizeText(article.본문);
  const summary = makeSummary(body);
  const hasMore = summary !== body;

  return (
    <article className="article-card">
      <div className="article-card__heading">
        <span className="article-card__number">{article.조}</span>
        <span className="article-card__sequence">자료 {String(index + 1).padStart(2, "0")}</span>
      </div>
      <h3>{article.제목}</h3>
      <p className="article-card__summary">{summary}</p>
      {hasMore && (
        <details>
          <summary>전체 본문 보기</summary>
          <p>{body}</p>
        </details>
      )}
    </article>
  );
}

export default function App() {
  const [articles, setArticles] = useState([]);
  const [keyword, setKeyword] = useState(getInitialKeyword);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    const controller = new AbortController();

    fetch("./data/조항데이터.json", { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`조항 데이터를 불러오지 못했습니다. (${response.status})`);
        return response.json();
      })
      .then((data) => {
        if (!Array.isArray(data)) throw new Error("조항 데이터 형식이 올바르지 않습니다.");
        setArticles(data);
        setStatus("ready");
      })
      .catch((error) => {
        if (error.name !== "AbortError") {
          console.error(error);
          setStatus("error");
        }
      });

    return () => controller.abort();
  }, []);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (keyword.trim()) url.searchParams.set("q", keyword.trim());
    else url.searchParams.delete("q");
    window.history.replaceState({}, "", url);
  }, [keyword]);

  const results = useMemo(() => filterArticles(articles, keyword), [articles, keyword]);

  return (
    <>
      <header className="hero" id="top">
        <nav className="nav shell" aria-label="주요 메뉴">
          <a className="brand" href="#top" aria-label="AI 기본법 조항 검색 홈">
            AI LAW 2026
          </a>
          <div className="nav__links">
            <a href="#card-news">핵심 카드뉴스</a>
            <a href="#search">조항 검색</a>
          </div>
        </nav>

        <div className="hero__content shell">
          <div>
            <p className="eyebrow">2026. 1. 22. 시행</p>
            <h1>
              인공지능 기본법을
              <br />
              필요한 조항부터 찾으세요.
            </h1>
            <p className="hero__description">
              조 번호·제목·본문 요약을 한눈에 살펴보고, 궁금한 키워드로 50개 조항 자료를
              빠르게 검색할 수 있습니다.
            </p>
            <a className="hero__button" href="#search">
              조항 검색 시작
              <span aria-hidden="true">↓</span>
            </a>
          </div>

          <dl className="hero__stats" aria-label="페이지 구성 정보">
            <div>
              <dt>조항 자료</dt>
              <dd>50건</dd>
            </div>
            <div>
              <dt>카드뉴스</dt>
              <dd>5장</dd>
            </div>
            <div>
              <dt>검색 범위</dt>
              <dd>제목 + 본문</dd>
            </div>
          </dl>
        </div>
      </header>

      <main>
        <section className="news-section shell" id="card-news" aria-labelledby="news-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow eyebrow--dark">한눈에 보는 핵심</p>
              <h2 id="news-title">AI 기본법 카드뉴스</h2>
            </div>
            <p>안전 의무, 국가 책무, 국민의 권리와 벌칙 체계를 5장의 이미지로 확인하세요.</p>
          </div>

          <div className="news-gallery" aria-label="AI 기본법 카드뉴스 모음">
            {CARD_NEWS.map((image, index) => (
              <figure className="news-card" key={image.file}>
                <img
                  src={`./images/${image.file}`}
                  alt={image.alt}
                  width="1080"
                  height="1080"
                  loading="eager"
                />
                <figcaption>{String(index + 1).padStart(2, "0")} / 05</figcaption>
              </figure>
            ))}
          </div>
        </section>

        <section className="search-section" id="search" aria-labelledby="search-title">
          <div className="shell">
            <div className="section-heading section-heading--search">
              <div>
                <p className="eyebrow eyebrow--dark">법령 조항 탐색</p>
                <h2 id="search-title">키워드로 조항 검색</h2>
              </div>
              <p>
                같은 조 번호가 반복되는 경우는 개정 이력을 포함한 원본 데이터의 각 항목을
                그대로 표시합니다.
              </p>
            </div>

            <div className="search-panel">
              <label htmlFor="keyword">찾고 싶은 키워드</label>
              <div className="search-box">
                <svg aria-hidden="true" viewBox="0 0 24 24">
                  <path d="m21 21-4.3-4.3m2.3-5.2a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Z" />
                </svg>
                <input
                  id="keyword"
                  type="search"
                  value={keyword}
                  onChange={(event) => setKeyword(event.target.value)}
                  placeholder="예: 고영향, 안전, 투명성"
                  autoComplete="off"
                />
                {keyword && (
                  <button type="button" onClick={() => setKeyword("")} aria-label="검색어 지우기">
                    지우기
                  </button>
                )}
              </div>
              <p className="search-hint">제목 또는 본문에 키워드가 포함된 조항을 찾습니다.</p>
            </div>

            <div className="result-heading">
              <p aria-live="polite" aria-atomic="true">
                {status === "ready" ? (
                  <>
                    결과 <strong>{results.length}</strong>건
                  </>
                ) : status === "loading" ? (
                  "조항 데이터를 불러오는 중입니다."
                ) : (
                  "조항 데이터를 불러오지 못했습니다."
                )}
              </p>
              {keyword.trim() && status === "ready" && (
                <span>
                  검색어 <strong>“{keyword.trim()}”</strong>
                </span>
              )}
            </div>

            {status === "ready" && results.length > 0 && (
              <div className="article-grid">
                {results.map((article, index) => (
                  <ArticleCard
                    article={article}
                    index={articles.indexOf(article)}
                    key={`${article.조}-${article.제목}-${articles.indexOf(article)}`}
                  />
                ))}
              </div>
            )}

            {status === "ready" && results.length === 0 && (
              <div className="empty-state" role="status">
                <span aria-hidden="true">⌕</span>
                <h3>일치하는 조항이 없습니다.</h3>
                <p>검색어를 줄이거나 다른 표현으로 다시 검색해 보세요.</p>
                <button type="button" onClick={() => setKeyword("")}>
                  전체 조항 보기
                </button>
              </div>
            )}
          </div>
        </section>
      </main>

      <footer>
        <div className="shell footer__content">
          <div>
            <strong>AI LAW 2026</strong>
            <p>첨부된 인공지능 기본법 조항 데이터를 기반으로 제작했습니다.</p>
          </div>
          <a href="#top">맨 위로 ↑</a>
        </div>
      </footer>
    </>
  );
}
