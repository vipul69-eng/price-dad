import { serve } from "bun";
import { blinkitService } from "./service/blinkit.service";
import { zeptoService } from "./service/zepto.service";
import { matchMostSimilar } from "./service/compare.service";

serve({
  port: 3000,
  async fetch(req) {
    const url = new URL(req.url);

    if (url.pathname === "/") {
      return new Response(await Bun.file("index.html").text(), {
        headers: { "Content-Type": "text/html" },
      });
    }

    if (url.pathname === "/search" && req.method === "POST") {
      const body = await req.json();
      const { location, product } = body as any;

      const [zeptoProducts, blinkitProducts] = await Promise.all([
        zeptoService({ location, product }),
        blinkitService({ location, product }),
      ]);

      const compared = await matchMostSimilar(zeptoProducts, blinkitProducts);
      console.log(compared);
      return Response.json({
        location,
        product,
        compared,
      });
    }

    return new Response("Not Found", { status: 404 });
  },
});
