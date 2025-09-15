// matchMostSimilar.ts
// npm i groq-sdk
import Groq from "groq-sdk";

export type Product = {
  name: string;
  price: string | number;
  image: string | null;
  [k: string]: any;
};

export type PairMap = Record<string, { zepto: Product; blinkit: Product }>;

const SYSTEM = `
You are a product matcher for Indian quick-commerce catalogs (Blinkit, Zepto, etc.).
Return ONLY one-to-one pairs of the most similar NAME matches between two arrays.
- Compare by NAME only (brand if present in name). Ignore price and image.
- Be robust to casing, punctuation, minor spelling differences, and units ("1L", "500 ml", "70g", "Pack of 2").
- Only pair items that clearly refer to the same product line (e.g., "Coca Cola" ~ "Coke"; "Pepsi" is different).
- Choose a concise canonical key without units/pack sizes when possible (e.g., "Coca Cola").
- Each Zepto item can match at most one Blinkit item and vice versa (stable one-to-one pairing).
- If an item has no good counterpart, omit it (no singletons).
Output STRICT JSON ONLY in this schema:
{
  "pairs": [
    { "canonical_key": "string", "zepto_index": number, "blinkit_index": number }
  ]
}
`.trim();

export async function matchMostSimilar(
  zepto: Product[],
  blinkit: Product[],
  opts?: {
    apiKey?: string;
    model?: string;
    temperature?: number;
  },
): Promise<PairMap> {
  const groq = new Groq({ apiKey: opts?.apiKey ?? process.env.GROQ_API_KEY });
  const model = opts?.model ?? "llama-3.3-70b-versatile";
  const temperature = opts?.temperature ?? 0;

  // Compact payload to keep tokens low and enforce deterministic structure
  const payload = {
    zepto: zepto.map((p, i) => ({ i, name: p.name })),
    blinkit: blinkit.map((p, i) => ({ i, name: p.name })),
  };

  const completion = await groq.chat.completions.create({
    model,
    temperature,
    // Prefer structured outputs; json_object mode is a good default.
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: SYSTEM },
      {
        role: "user",
        content:
          "Return only best one-to-one pairs by NAME similarity. Input:\n" +
          JSON.stringify(payload),
      },
    ],
  }); // Chat Completions with JSON output per Groq docs. [web:12][web:4][web:1][web:5]

  const raw =
    completion.choices?.[0]?.message?.content?.trim() || '{"pairs":[]}';

  // Parse and validate
  let data: {
    pairs: {
      canonical_key: string;
      zepto_index: number;
      blinkit_index: number;
    }[];
  };
  try {
    data = JSON.parse(raw);
  } catch {
    const match = raw.match(/\{[\s\S]*\}$/);
    if (!match) throw new Error("LLM did not return valid JSON.");
    data = JSON.parse(match[0]);
  }

  if (!data || !Array.isArray(data.pairs)) {
    throw new Error("Invalid pairs structure from LLM.");
  }

  // Enforce one-to-one uniqueness and index bounds, then build final map
  const usedZ = new Set<number>();
  const usedB = new Set<number>();
  const result: PairMap = {};

  for (const p of data.pairs) {
    const zi = p.zepto_index;
    const bi = p.blinkit_index;

    if (
      typeof zi !== "number" ||
      typeof bi !== "number" ||
      zi < 0 ||
      bi < 0 ||
      zi >= zepto.length ||
      bi >= blinkit.length
    ) {
      continue;
    }
    if (usedZ.has(zi) || usedB.has(bi)) continue;

    const key = (p.canonical_key || "").trim();
    if (!key) continue;

    result[key] = {
      zepto: zepto[zi] as Product,
      blinkit: blinkit[bi] as Product,
    };
    usedZ.add(zi);
    usedB.add(bi);
  }

  return result;
}
