"""Visual and interaction checks for the portfolio layout: CogniOS first, then six equal project cards."""
import os
from pathlib import Path

from playwright.sync_api import sync_playwright, expect


URL = os.environ.get("PORTFOLIO_URL", "http://127.0.0.1:8080")
OUTPUT = Path(os.environ.get("PORTFOLIO_SCREENSHOTS", ".impeccable/review"))
OUTPUT.mkdir(parents=True, exist_ok=True)


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(headless=True)
    page = browser.new_page(viewport={"width": 1440, "height": 1000})
    errors = []
    like_requests = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on(
        "request",
        lambda request: like_requests.append(request.url)
        if "abacus.jasoncameron.dev" in request.url
        else None,
    )
    page.goto(URL, wait_until="networkidle")

    assert page.locator("main > section").evaluate_all(
        "sections => sections.map(section => section.id)"
    )[:3] == ["hero", "projects", "beamshare"]
    expect(page.locator(".hero-artifact")).to_be_visible()
    expect(page.locator(".artifact-result strong")).to_have_text("COMPUTE_BOUND")
    expect(page.locator(".artifact-note")).to_contain_text("Illustrative sample")
    assert page.locator(".card-like-btn, .like-btn, .filter-btn").count() == 0
    assert not like_requests
    expect(page.locator(".project-card")).to_have_count(6)
    expect(page.locator(".project-card .card-proof")).to_have_count(6)
    expect(page.locator("#writing .writing-post:visible")).to_have_count(3)

    featured_box = page.locator(".featured-project").bounding_box()
    card_widths = page.locator(".project-card").evaluate_all(
        "cards => cards.map(card => card.getBoundingClientRect().width)"
    )
    assert featured_box and featured_box["width"] > max(card_widths)
    # two rows of three cards (five builds and the repositories card): equal within each row
    assert max(card_widths[:3]) - min(card_widths[:3]) < 1
    assert max(card_widths[3:]) - min(card_widths[3:]) < 1
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.screenshot(path=str(OUTPUT / "desktop.png"), full_page=True)

    trigger = page.locator(".case-study-trigger").first
    trigger.click()
    expect(page.locator("#proj-overlay")).to_have_attribute("aria-hidden", "false")
    expect(page.locator("#proj-overlay-close")).to_be_focused()
    page.keyboard.press("Escape")
    expect(trigger).to_be_focused()

    page.set_viewport_size({"width": 390, "height": 844})
    page.reload(wait_until="networkidle")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    expect(page.locator(".hero-artifact")).to_be_visible()
    card_boxes = page.locator(".project-card").evaluate_all(
        "cards => cards.map(card => card.getBoundingClientRect().width)"
    )
    assert max(card_boxes) - min(card_boxes) < 1
    assert page.locator(".tag:visible").evaluate_all(
        "tags => Math.min(...tags.map(tag => parseFloat(getComputedStyle(tag).fontSize)))"
    ) >= 12

    page.locator("#nav-toggle").click()
    expect(page.locator("#mobile-menu")).to_have_attribute("aria-hidden", "false")
    expect(page.locator(".mobile-nav-link")).to_have_count(5)
    expect(page.locator("#mobile-menu-close")).to_be_focused()
    page.keyboard.press("Escape")
    expect(page.locator("#nav-toggle")).to_be_focused()

    page.screenshot(path=str(OUTPUT / "mobile.png"), full_page=True)
    assert not errors, errors
    assert not like_requests
    print("PASS: evidence-first order, responsive artifact and grid, clean mobile menu, project dialog, no like API calls, and no JavaScript errors.")
    browser.close()
