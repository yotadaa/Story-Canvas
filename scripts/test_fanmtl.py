import asyncio
from playwright.async_api import async_playwright
from bs4 import BeautifulSoup
import os


async def test_fanmtl():
    url = "https://www.fanmtl.com/novel/i-became-the-patron-of-villains_1.html"
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        page = await browser.new_page()
        print(f"Loading {url}...")
        await page.goto(url, wait_until="domcontentloaded", timeout=60000)

        # Wait a bit for everything to settle
        await asyncio.sleep(5)

        content = await page.content()
        soup = BeautifulSoup(content, "html.parser")

        # Based on previous research, it's inside #chapter-article
        article = soup.find("article", id="chapter-article")
        if article:
            print("Found article.")
            # Let's find the header and then the text
            header = article.find("h2")
            if header:
                print(f"Header: {header.text.strip()}")

            # The text is likely in a div or section inside the article
            # Let's try to find it by looking for the paragraph that starts with "Ampelan was the same name"
            p = soup.find(string=lambda t: t and "Ampelan was the same name" in t)
            if p:
                print("Found content via string search!")
                # Get the parent of this text
                parent = p.find_parent()
                print(f"Parent tag: {parent.name}, classes: {parent.get('class')}")
                # Print first 200 chars of the parent text
                print(f"Snippet: {parent.text[:200]}...")
            else:
                print("Could not find specific content string.")
                # Save screenshot to debug
                await page.screenshot(path="fanmtl_debug.png")

        await browser.close()


if __name__ == "__main__":
    asyncio.run(test_fanmtl())
