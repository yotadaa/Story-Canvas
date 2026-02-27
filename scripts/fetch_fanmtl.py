import asyncio
from playwright.async_api import async_playwright
from bs4 import BeautifulSoup
import os
import re


class FanMTLFetcher:
    def __init__(self, novel_id, start_chapter, end_chapter):
        self.novel_id = novel_id
        self.start_chapter = start_chapter
        self.end_chapter = end_chapter
        self.output_dir = f"output/fanmtl_{novel_id}"
        os.makedirs(self.output_dir, exist_ok=True)

    def get_url(self, chapter):
        return f"https://www.fanmtl.com/novel/{self.novel_id}_{chapter}.html"

    async def fetch_chapter(self, page, chapter_num):
        url = self.get_url(chapter_num)
        print(f"Fetching Chapter {chapter_num} from {url}...")
        try:
            await page.goto(url, wait_until="domcontentloaded", timeout=60000)
            # FanMTL often has dynamic content, wait for it
            await asyncio.sleep(5)

            content = await page.content()
            soup = BeautifulSoup(content, "html.parser")

            article = soup.find("article", id="chapter-article")
            if not article:
                print(
                    f"Error: Could not find article container for Chapter {chapter_num}"
                )
                return False

            header = article.find("h2")
            title = header.text.strip() if header else f"Chapter {chapter_num}"

            # Extract content - it's usually in p tags inside the article
            # Avoid the header and nav buttons
            content_wrap = soup.find("section", class_="page-in content-wrap")
            if not content_wrap:
                content_wrap = article  # Fallback

            paragraphs = content_wrap.find_all("p")
            text_content = []
            for p in paragraphs:
                text = p.get_text().strip()
                # Filter out obvious ads or noise if needed
                if text and len(text) > 10:  # Rough filter for legitimate paragraphs
                    text_content.append(text)

            if not text_content:
                # Fallback: try searching for some known text if above failed
                # This is just in case the structure is different
                print(
                    f"Warning: No paragraphs found for Chapter {chapter_num}, trying fallback..."
                )
                divs = content_wrap.find_all("div")
                for div in divs:
                    if len(div.get_text(strip=True)) > 100 and not div.find("p"):
                        text_content.append(div.get_text().strip())
                        break

            if text_content:
                markdown_text = f"# {title}\n\n" + "\n\n".join(text_content)
                filename = f"chapter_{chapter_num:03d}.md"
                filepath = os.path.join(self.output_dir, filename)
                with open(filepath, "w", encoding="utf-8") as f:
                    f.write(markdown_text)
                print(f"Saved {filename}")
                return True
            else:
                print(f"Error: No content found for Chapter {chapter_num}")
                return False

        except Exception as e:
            print(f"Exception fetching Chapter {chapter_num}: {e}")
            return False

    async def run(self, limit=None):
        async with async_playwright() as p:
            browser = await p.chromium.launch(headless=True)
            context = await browser.new_context(
                user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
            )
            page = await context.new_page()

            chapters = range(self.start_chapter, self.end_chapter + 1)
            if limit:
                chapters = chapters[:limit]

            for num in chapters:
                success = await self.fetch_chapter(page, num)
                if success:
                    await asyncio.sleep(2)  # Be reasonable
                else:
                    await asyncio.sleep(5)  # Give it more time on failure

            await browser.close()


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser()
    parser.add_argument("--limit", type=int, default=None)
    args = parser.parse_args()

    fetcher = FanMTLFetcher("i-became-the-patron-of-villains", 1, 100)
    asyncio.run(fetcher.run(limit=args.limit))
