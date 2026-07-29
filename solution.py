import csv
import json
import sys
from pathlib import Path


FIELDS = ("조", "제목", "본문")
INVALID_FILENAME_CHARS = '<>:"/\\|?*'


def make_safe_filename(keyword):
    safe_keyword = "".join(
        "_" if character in INVALID_FILENAME_CHARS or ord(character) < 32 else character
        for character in keyword
    ).strip(" .")
    return f"결과_{safe_keyword or '검색'}.csv"


def load_articles(path):
    with path.open("r", encoding="utf-8-sig") as source:
        articles = json.load(source)

    if not isinstance(articles, list):
        raise ValueError("조항데이터.json의 최상위 값은 배열이어야 합니다.")

    for index, article in enumerate(articles, start=1):
        if not isinstance(article, dict) or any(field not in article for field in FIELDS):
            raise ValueError(f"{index}번째 조항에 필수 필드(조, 제목, 본문)가 없습니다.")

    return articles


def main():
    if len(sys.argv) != 2 or not sys.argv[1].strip():
        print('사용법: python solution.py "키워드"', file=sys.stderr)
        return 2

    keyword = sys.argv[1].strip()
    base_dir = Path(__file__).resolve().parent
    data_path = base_dir / "조항데이터.json"
    output_path = base_dir / make_safe_filename(keyword)

    try:
        articles = load_articles(data_path)
        folded_keyword = keyword.casefold()
        matches = [
            article
            for article in articles
            if folded_keyword in str(article.get("본문", "")).casefold()
        ]

        with output_path.open("w", encoding="utf-8", newline="") as destination:
            writer = csv.DictWriter(destination, fieldnames=FIELDS, extrasaction="ignore")
            writer.writeheader()
            writer.writerows(matches)
    except (OSError, json.JSONDecodeError, ValueError) as error:
        print(f"[ERROR] {error}", file=sys.stderr)
        return 1

    print(f"[OK] {len(matches)}건 저장 → {output_path.name}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
