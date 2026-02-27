import cloudscraper
from bs4 import BeautifulSoup
import sys

def test_fetch(url):
    scraper = cloudscraper.create_scraper()
    print(f"Fetching {url}...")
    try:
        response = scraper.get(url)
        print(f"Status Code: {response.status_code}")
        if response.status_code == 200:
            soup = BeautifulSoup(response.text, 'html.parser')
            title = soup.title.string if soup.title else "No Title"
            print(f"Title: {title}")
            # Try to find the content div
            # Often it's something like 'chapter-content' or 'content'
            # Let's just print a bit of the body to see
            print("Content snippet:")
            print(response.text[:500])
        else:
            print("Failed to fetch.")
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    test_url = "https://novellive.app/book/became-the-patron-of-villains/chapter-1"
    test_fetch(test_url)
