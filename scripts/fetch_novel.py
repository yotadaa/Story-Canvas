import asyncio
from playwright.async_api import async_playwright
import os
import re
from bs4 import BeautifulSoup
import time


class NovelFetcher:
    def __init__(self, base_url, novel_id):
        self.base_url = "https://noveltrust.com"
        self.novel_id = novel_id
        self.book_url = f"{self.base_url}/book/{novel_id}"
        self.output_dir = f"output/{novel_id}"
        os.makedirs(self.output_dir, exist_ok=True)
        self.chapters = []

    async def wait_for_cloudflare(self, page, timeout=30000):
        try:
            for _ in range(int(timeout / 1000)):
                title = await page.title()
                content = await page.content()
                if (
                    "Just a moment" not in title
                    and "security verification" not in content.lower()
                ):
                    return True
                await asyncio.sleep(1)
            return False
        except Exception:
            return False

    async def fetch_chapter_list(self, page):
        print(f"Fetching chapter list from {self.book_url}...")
        try:
            await page.goto(self.book_url, wait_until="domcontentloaded", timeout=60000)
            await self.wait_for_cloudflare(page)
            await asyncio.sleep(3)

            # Click the 'CHAPTER LIST' button to ensure all chapters are loaded
            chapter_list_btn = page.locator("text=CHAPTER LIST").first
            if await chapter_list_btn.is_visible():
                await chapter_list_btn.click()
                await asyncio.sleep(2)

            all_chapter_links = []
            while True:
                soup = BeautifulSoup(await page.content(), "html.parser")
                links = soup.find_all(
                    "a", href=re.compile(rf"/book/{self.novel_id}/chapter-\d+")
                )

                new_found = 0
                for link in links:
                    title = link.text.strip()
                    if title.lower() in [
                        "first",
                        "last",
                        "next",
                        "previous",
                        "read first",
                        "none",
                        "read now",
                    ]:
                        continue
                    href = link.get("href")
                    if href:
                        full_url = (
                            href
                            if href.startswith("http")
                            else "https://noveltrust.com" + href
                        )
                        if full_url not in [l["href"] for l in all_chapter_links]:
                            all_chapter_links.append({"title": title, "href": full_url})
                            new_found += 1

                print(
                    f"Found {new_found} new chapters. Total: {len(all_chapter_links)}"
                )

                next_page_link = soup.find("a", string=re.compile(r"Next", re.I))
                if next_page_link and next_page_link.get("href"):
                    next_url = next_page_link.get("href")
                    if not next_url.startswith("http"):
                        next_url = "https://noveltrust.com" + next_url
                    await page.goto(
                        next_url, wait_until="domcontentloaded", timeout=60000
                    )
                    await self.wait_for_cloudflare(page)
                    await asyncio.sleep(2)
                else:
                    break

            self.chapters = sorted(
                all_chapter_links, key=lambda x: self.extract_chapter_num(x["href"])
            )
            print(f"Total chapters found: {len(self.chapters)}")
        except Exception as e:
            print(f"Error fetching chapter list: {e}")

    def extract_chapter_num(self, href):
        match = re.search(r"chapter-(\d+)", href)
        return int(match.group(1)) if match else 0

    async def fetch_chapter_direct(self, page, chapter):
        """Try fetching by clicking on the book page if possible, otherwise goto."""
        print(f"Fetching {chapter['title']}...")
        try:
            # First try direct navigation as it's cleaner
            await page.goto(
                chapter["href"], wait_until="domcontentloaded", timeout=45000
            )
            await self.wait_for_cloudflare(page, timeout=15000)
            await asyncio.sleep(3)

            # Check if still blocked
            content = await page.content()
            if (
                "Performing security verification" in content
                or "Just a moment" in await page.title()
            ):
                print("Blocked by Cloudflare, attempting to wait longer...")
                await asyncio.sleep(10)  # Heavy wait

            soup = BeautifulSoup(await page.content(), "html.parser")

            selectors = [
                "div.chapter-content",
                "div.content-inner",
                "div.chr-content",
                "div.read-content",
                "div.entry-content",
                "div#chapter-content",
                "div#content",
                "div.chapter-text",
            ]

            content_div = None
            for sel in selectors:
                if "." in sel:
                    tag, name = sel.split(".")
                    content_div = soup.find(tag, class_=name)
                else:
                    tag, name = sel.split("#")
                    content_div = soup.find(tag, id=name)
                if content_div and len(content_div.find_all("p")) > 2:
                    break

            if not content_div:
                divs = soup.find_all("div")
                if divs:
                    content_div = max(divs, key=lambda d: len(d.find_all("p")))
                    if (
                        content_div and len(content_div.find_all("p")) < 5
                    ):  # Content should have more than 5 paragraphs
                        content_div = None

            if content_div:
                paragraphs = content_div.find_all(["p", "div", "h1", "h2", "h3"])
                text_content = []
                for p in paragraphs:
                    if p.name == "p" or (p.name == "div" and not p.find("p")):
                        text = p.get_text().strip()
                        if text and text not in text_content:
                            text_content.append(text)
                    elif p.name.startswith("h"):
                        text_content.append(f"## {p.get_text().strip()}")

                markdown_text = f"# {chapter['title']}\n\n" + "\n\n".join(text_content)
                filename = f"{re.sub(r'[\\/*?:\u0022<>|]', '', chapter['title'])}.md"
                filepath = os.path.join(self.output_dir, filename)

                with open(filepath, "w", encoding="utf-8") as f:
                    f.write(markdown_text)
                print(f"Saved {filename}")
                return True
            else:
                print(f"Could not find content for {chapter['title']}")
                await page.screenshot(
                    path=os.path.join(
                        self.output_dir, f"error_{chapter['title'][:20]}.png"
                    )
                )
                return False
        except Exception as e:
            print(f"Error fetching {chapter['title']}: {e}")
            return False

    async def run(self, limit=None):
        async with async_playwright() as p:
            # Using chromium with a specific user profile or args might help
            browser = await p.chromium.launch(headless=True)
            context = await browser.new_context(
                user_agent="Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36"
            )
            page = await context.new_page()

            await self.fetch_chapter_list(page)

            to_fetch = self.chapters[:limit] if limit else self.chapters
            for chapter in to_fetch:
                # To bypass Cloudflare, we'll try to go back to the book page
                # and click if we keep getting blocked, but for now let's just
                # try the longer wait logic in fetch_chapter_direct
                await self.fetch_chapter_direct(page, chapter)
                await asyncio.sleep(3)

            await browser.close()


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser()
    parser.add_argument("--limit", type=int, default=None)
    args = parser.parse_args()

    fetcher = NovelFetcher("https://noveltrust.com", "became-the-patron-of-villains")
    asyncio.run(fetcher.run(limit=args.limit))
