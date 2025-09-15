import puppeteer from "puppeteer-extra";
import StealthPlugin from "puppeteer-extra-plugin-stealth";
puppeteer.use(StealthPlugin());
function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function zeptoService({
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
      "--disable-zepto-features=AutomationControlled",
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
    return page
      .waitForSelector(selector, { visible: true, timeout })
      .catch((e) => {
        console.error("[WAIT ERROR]", selector, e.message);
        return null;
      });
  }

  await page.goto("https://zeptonow.com/", {
    waitUntil: "domcontentloaded",
    timeout: 45000,
  });

  // ✅ Wait until button is visible
  await waitVisible("button[aria-label='Select Location']", 15000);

  // ✅ Use locator (re-resolves even if React re-renders)
  const locator = page.locator("button[aria-label='Select Location']");
  await locator.click(); // this is stable against re-render

  const input = await waitVisible(
    "input[placeholder='Search a new address']",
    10000,
  );
  if (input) {
    await input.type(location, { delay: 100 }); // type slowly like a user
    console.log(`Typed location: ${location} ✅`);
  } else {
    console.error("Address input not found ❌");
  }

  const firstAddress = await waitVisible(
    "[data-testid='address-search-item']",
    10000,
  );
  if (firstAddress) {
    await firstAddress.click();
    console.log("Clicked first address suggestion ✅");
  } else {
    console.error("No address suggestions found ❌");
  }

  const confirmBtn = await waitVisible(
    "[data-testid='location-confirm-btn']",
    10000,
  );
  if (confirmBtn) {
    await confirmBtn.click();
    console.log("Clicked Confirm & Continue ✅");
  } else {
    console.error("Confirm button not found ❌");
  }

  const searchUrl = `https://www.zeptonow.com/search?query=${encodeURIComponent(product)}`;
  await page.goto(searchUrl, { waitUntil: "domcontentloaded", timeout: 45000 });
  await page.waitForSelector('a[href^="/pn/"]', {
    visible: true,
    timeout: 20000,
  });

  const products = await page.$$eval('a[href^="/pn/"]', (anchors) =>
    anchors.map((a) => {
      const name =
        a.querySelector('div[data-slot-id="ProductName"] span')?.innerText ||
        "";
      const url = a.getAttribute("href");
      const image = a.querySelector("img.c2ahfT")?.src || "";
      const price =
        a.querySelector('div[data-slot-id="Price"] p.cGFDG0')?.innerText || "";
      const mrp =
        a.querySelector('div[data-slot-id="Price"] p.cFLlze')?.innerText || "";
      const discount = a.querySelector("div.c5aJJW")?.innerText || "";
      const packSize =
        a.querySelector('div[data-slot-id="PackSize"] span')?.innerText || "";
      const attributes =
        a.querySelector('div[data-slot-id="Attributes"] div')?.innerText || "";
      const rating =
        a.querySelector('div[data-slot-id="RatingInformation"] span.cPdMhy')
          ?.innerText || "";
      const reviews =
        a.querySelector('div[data-slot-id="RatingInformation"] span.cuNaP7')
          ?.innerText || "";
      const eta =
        a.querySelector('div[data-slot-id="EtaInformation"]')?.innerText || "";

      return {
        name,
        image,
        price,
        quantity: packSize,
      };
    }),
  );

  await browser.close();
  return products;
}
