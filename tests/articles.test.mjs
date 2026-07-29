import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { filterArticles, makeSummary, normalizeText } from "../src/article-utils.js";

const dataUrl = new URL("../public/data/조항데이터.json", import.meta.url);
const articles = JSON.parse(await readFile(dataUrl, "utf8"));

test("조항 JSON은 50개 항목과 필수 필드를 가진다", () => {
  assert.equal(articles.length, 50);
  for (const article of articles) {
    assert.deepEqual(Object.keys(article).sort(), ["본문", "제목", "조"]);
    for (const field of ["조", "제목", "본문"]) {
      assert.ok(normalizeText(article[field]).length > 0);
    }
  }
});

test("검색은 제목과 본문을 모두 대상으로 한다", () => {
  const keyword = "고영향";
  const expected = articles.filter((article) =>
    `${article.제목} ${article.본문}`.toLocaleLowerCase("ko-KR").includes(keyword),
  );
  assert.deepEqual(filterArticles(articles, keyword), expected);
  assert.ok(expected.length > 0);
});

test("본문 요약은 공백을 정리하고 최대 길이를 지킨다", () => {
  assert.equal(normalizeText("가\n\n나\f다"), "가 나 다");
  assert.equal(makeSummary("가".repeat(20), 10), `${"가".repeat(10)}…`);
  assert.equal(makeSummary("짧은 본문", 20), "짧은 본문");
});
