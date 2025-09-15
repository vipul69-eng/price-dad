import puppeteer from "puppeteer-extra";
import StealthPlugin from "puppeteer-extra-plugin-stealth";
puppeteer.use(StealthPlugin());
export async function blinkitService({
  location,
  product,
}: {
  location: string;
  product: string;
}) {
  const browser = await puppeteer.launch({
    headless: true,
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--start-maximized",
      "--v=1",
      "--disable-blink-features=AutomationControlled",
      "--window-size=1366,768",
    ],
    defaultViewport: null,
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1366, height: 768 });
  await page.setUserAgent(
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
      "(KHTML, like Gecko) Chrome/127.0.0.0 Safari/537.36",
  );
  async function waitVisible(selector: string, timeout = 8000) {
    const handle = await page
      .waitForSelector(selector, { visible: true, timeout })
      .catch((e) => {
        console.error("[WAIT ERROR]", selector, e.message);
        return null;
      });
    return handle;
  }

  await page.goto("https://blinkit.com/", {
    waitUntil: "domcontentloaded",
    timeout: 45000,
  });

  const pinSel = 'input[placeholder*="delivery location" i]';
  const pinInput = await waitVisible(pinSel, 12000);
  if (pinInput) {
    await pinInput.type(location, { delay: 30 });

    const listItemSel =
      'div[class^="LocationSearchList__LocationListContainer"]';
    await page.waitForSelector(listItemSel, { visible: true, timeout: 15000 });

    await page.click(`${listItemSel}:first-of-type`);

    await page
      .waitForSelector(".location-footer", { hidden: true, timeout: 10000 })
      .catch(() => {});
    await page
      .waitForNetworkIdle({ idleTime: 800, timeout: 15000 })
      .catch(() => {});

    await page.goto(`https://blinkit.com/s/?q=${product}`, {
      waitUntil: "domcontentloaded",
      timeout: 45000,
    }); // same Page [4]

    await page
      .waitForNetworkIdle({ idleTime: 800, timeout: 15000 })
      .catch(() => {});
  }

  const cardSel =
    'div[role="button"][id][class*="tw-flex"][class*="tw-flex-col"]'; // robust container
  await page.waitForSelector(cardSel, { visible: true, timeout: 20000 }); // ensure results are present [2]

  const products = await page.$$eval(cardSel, (cards) => {
    const data = [];
    for (const el of cards) {
      const img =
        el.querySelector('img[src*="cdn.grofers.com"]') ||
        el.querySelector("img");
      const image = img?.getAttribute("src") || null;

      const nameEl =
        el.querySelector(".tw-text-300.tw-font-semibold") ||
        el.querySelector('[style*="line-clamp-2"]') ||
        el.querySelector('div[style*="line-clamp"]');
      const name = nameEl?.textContent?.trim() || null;

      const quantityEl = el.querySelector(
        ".tw-text-200.tw-font-medium.tw-line-clamp-1",
      );
      const quantity = quantityEl?.textContent?.trim() || null;

      const priceEl =
        el.querySelector(".tw-text-200.tw-font-semibold") ||
        el.querySelector('div:has(+ div[role="button"])') ||
        el.querySelector('div[style*="color"][style*="black"]');
      const priceText = priceEl?.textContent?.trim() || null;

      if (image || name || priceText) {
        data.push({ image, name, price: priceText, quantity });
      }
    }
    return data;
  });

  await browser.close();

  return products;
}
