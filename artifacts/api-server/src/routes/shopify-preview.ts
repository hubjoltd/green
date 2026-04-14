import { Router, type Request, type Response } from "express";
import { Liquid } from "liquidjs";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs/promises";
import { existsSync } from "fs";
import express from "express";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const themeDirCandidates = [
  path.resolve(__dirname, "../../../../shopify-theme"),
  path.resolve(__dirname, "../../../shopify-theme"),
];
const themeDir = themeDirCandidates.find((dir) => existsSync(path.join(dir, "templates", "index.json"))) ?? themeDirCandidates[0];
const BASE = "/shopify";

const router = Router();

// ─── Static assets ────────────────────────────────────────────────────────────
router.use("/assets", express.static(path.join(themeDir, "assets")));

// ─── LiquidJS engine ──────────────────────────────────────────────────────────
const engine = new Liquid({
  root: [
    path.join(themeDir, "snippets"),
    path.join(themeDir, "sections"),
    path.join(themeDir, "layout"),
    themeDir,
  ],
  extname: ".liquid",
  cache: false,
  strictFilters: false,
  strictVariables: false,
  relativeReference: false,
});

// ─── Strip Shopify-only blocks from liquid source before parsing ──────────────
function stripShopifyBlocks(src: string): string {
  return src
    .replace(/\{%-?\s*schema\s*-?%\}[\s\S]*?\{%-?\s*endschema\s*-?%\}/g, "")
    .replace(/\{%-?\s*stylesheet\s*-?%\}[\s\S]*?\{%-?\s*endstylesheet\s*-?%\}/g, "")
    .replace(/\{%-?\s*javascript\s*-?%\}[\s\S]*?\{%-?\s*endjavascript\s*-?%\}/g, "");
}

// Read + strip a liquid file
async function readSection(name: string, folder = "sections"): Promise<string> {
  const filePath = path.join(themeDir, folder, `${name}.liquid`);
  if (!existsSync(filePath)) return "";
  const src = await fs.readFile(filePath, "utf8");
  return stripShopifyBlocks(src);
}

// ─── Custom filters ───────────────────────────────────────────────────────────
engine.registerFilter("asset_url", (val: string) => `${BASE}/assets/${val}`);
engine.registerFilter("stylesheet_tag", (url: string) => `<link rel="stylesheet" href="${url}">`);
engine.registerFilter("script_tag", (url: string) => `<script src="${url}"></script>`);
engine.registerFilter("image_url", (val: unknown, ...args: unknown[]) => {
  if (!val || val === "") return "";
  if (typeof val === "string") return val;
  return "";
});
engine.registerFilter("url_encode", (val: unknown) => encodeURIComponent(String(val ?? "")));
engine.registerFilter("escape", (val: unknown) =>
  String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
);
engine.registerFilter("money", (val: unknown) => {
  const n = Number(val ?? 0);
  return `₹${(n / 100).toFixed(2).replace(/\.00$/, "")}`;
});
engine.registerFilter("money_with_currency", (val: unknown) => {
  const n = Number(val ?? 0);
  return `₹${(n / 100).toFixed(2)} INR`;
});
engine.registerFilter("handleize", (val: unknown) =>
  String(val ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
);
engine.registerFilter("pluralize", (val: unknown, one: string, many: string) =>
  Number(val) === 1 ? one : many
);
engine.registerFilter("at_most", (val: unknown, max: unknown) =>
  Math.min(Number(val ?? 0), Number(max ?? 0))
);
engine.registerFilter("at_least", (val: unknown, min: unknown) =>
  Math.max(Number(val ?? 0), Number(min ?? 0))
);
engine.registerFilter("default", (val: unknown, def: unknown) =>
  val != null && val !== "" && val !== false ? val : def
);
engine.registerFilter("img_url", (val: unknown) => (val ? String(val) : ""));
engine.registerFilter("link_to", (label: string, url: string) => `<a href="${url}">${label}</a>`);
engine.registerFilter("truncate", (val: unknown, len = 50) =>
  String(val ?? "").slice(0, Number(len))
);
engine.registerFilter("newline_to_br", (val: unknown) =>
  String(val ?? "").replace(/\n/g, "<br>")
);
engine.registerFilter("strip_html", (val: unknown) =>
  String(val ?? "").replace(/<[^>]*>/g, "")
);
engine.registerFilter("json", (val: unknown) => JSON.stringify(val));
engine.registerFilter("where", (arr: unknown[], key: string, val: unknown) =>
  Array.isArray(arr) ? arr.filter((item: Record<string, unknown>) => item[key] === val) : []
);
engine.registerFilter("map", (arr: unknown[], key: string) =>
  Array.isArray(arr) ? arr.map((item: Record<string, unknown>) => item[key]) : []
);
engine.registerFilter("uniq", (arr: unknown[]) =>
  Array.isArray(arr) ? [...new Set(arr)] : []
);
engine.registerFilter("first", (arr: unknown) => (Array.isArray(arr) ? arr[0] : undefined));
engine.registerFilter("last", (arr: unknown) =>
  Array.isArray(arr) ? arr[arr.length - 1] : undefined
);
engine.registerFilter("compact", (arr: unknown[]) =>
  Array.isArray(arr) ? arr.filter(Boolean) : []
);

// ─── Custom tags ──────────────────────────────────────────────────────────────

// {% section 'name' %} — renders a sections/name.liquid with optional template data
engine.registerTag("section", {
  parse(token: { args: string }) {
    this.sectionName = token.args.trim().replace(/['"]/g, "");
  },
  async render(ctx: { getAll: () => Record<string, unknown> }) {
    const name = this.sectionName as string;
    const src = await readSection(name);
    if (!src) return `<!-- section '${name}' not found -->`;

    const allCtx = ctx.getAll() as Record<string, unknown>;
    const templateSections =
      (allCtx["__templateSections__"] as Record<string, unknown>) ?? {};
    const sectionData = (templateSections[name] as Record<string, unknown>) ?? {};
    const settings = (sectionData["settings"] as Record<string, unknown>) ?? {};
    const blocksMap = (sectionData["blocks"] as Record<string, unknown>) ?? {};
    const blockOrder = (sectionData["block_order"] as string[]) ?? [];
    const blocks = blockOrder.map((id) => {
      const b = (blocksMap[id] as Record<string, unknown>) ?? {};
      return {
        id,
        type: b["type"] ?? "",
        settings: (b["settings"] as Record<string, unknown>) ?? {},
      };
    });

    const sectionCtx = {
      ...allCtx,
      section: { id: name, settings, blocks },
    };
    return engine.parseAndRender(src, sectionCtx);
  },
});

// {% content_for 'header' %} / {% content_for 'blocks' %} — no-op stubs
engine.registerTag("content_for", {
  parse() {},
  render() {
    return "";
  },
});

// ─── Mock Shopify data ────────────────────────────────────────────────────────

const SETTINGS = {
  whatsapp_number: "918096669552",
  whatsapp_message: "Hi, I'd like to order Milk Crop Ghee",
  api_server_url: "",
  product_source: "shopify",
  login_popup_enabled: true,
  contact_email: "contact@milkcrop.in",
  store_address: "Mothiganapur, India",
  instagram_url: "https://www.instagram.com/milkcrop.in",
  facebook_url: "https://www.facebook.com/share/1AA4wSZFR7/",
  footer_about:
    "Milk Crop is a family-run dairy farm based in Mothiganapur. Founded in 2024 by Angad Singh Sadana, we bring pure A2 ghee made using the traditional bilona method directly to your home.",
};

const SHOP = {
  name: "Milk Crop",
  description: "Pure A2 Ghee — Direct from Farm. Traditional Bilona Method.",
  email: "contact@milkcrop.in",
  url: `${BASE}`,
  currency: "INR",
};

const ROUTES = {
  root_url: `${BASE}/`,
  all_products_collection_url: `${BASE}/collections/all`,
  cart_url: `${BASE}/cart`,
  cart_add_url: `${BASE}/cart/add`,
  cart_change_url: `${BASE}/cart/change`,
  account_url: `${BASE}/account`,
  account_login_url: `${BASE}/account/login`,
  search_url: `${BASE}/search`,
  collections_url: `${BASE}/collections`,
};

const PRODUCTS = [
  {
    id: 1,
    handle: "a2-cow-ghee",
    title: "A2 Cow Ghee",
    vendor: "Milk Crop Farm",
    type: "Ghee",
    description:
      "Pure A2 cow ghee made using the traditional bilona method. Small-batch, wood-fired, zero additives. Rich in CLA and butyric acid.",
    tags: ["bestseller", "featured"],
    price: 49900,
    compare_at_price: 59900,
    featured_image: "",
    images: [],
    available: true,
    url: `${BASE}/products/a2-cow-ghee`,
    collections: [
      { title: "All Products", url: `${BASE}/collections/all` },
    ],
    variants: [
      { id: 101, title: "100ml", price: 49900, compare_at_price: 59900, available: true },
      { id: 102, title: "250ml", price: 109900, compare_at_price: 129900, available: true },
      { id: 103, title: "500ml", price: 199900, compare_at_price: 239900, available: true },
      { id: 104, title: "1000ml", price: 369900, compare_at_price: 449900, available: true },
    ],
    selected_or_first_available_variant: {
      id: 101,
      title: "100ml",
      price: 49900,
      compare_at_price: 59900,
      available: true,
    },
    options: [{ name: "Size", values: ["100ml", "250ml", "500ml", "1000ml"] }],
    has_only_default_variant: false,
    options_with_values: [
      { name: "Size", values: ["100ml", "250ml", "500ml", "1000ml"] },
    ],
  },
  {
    id: 2,
    handle: "a2-buffalo-ghee",
    title: "A2 Buffalo Ghee",
    vendor: "Milk Crop Farm",
    type: "Ghee",
    description:
      "Rich, dense buffalo ghee made from pure A2 buffalo milk using the traditional bilona method. Perfect for those who prefer a robust, full-bodied ghee.",
    tags: ["featured"],
    price: 54900,
    compare_at_price: 64900,
    featured_image: "",
    images: [],
    available: true,
    url: `${BASE}/products/a2-buffalo-ghee`,
    collections: [
      { title: "All Products", url: `${BASE}/collections/all` },
    ],
    variants: [
      { id: 201, title: "250ml", price: 54900, compare_at_price: 64900, available: true },
      { id: 202, title: "500ml", price: 104900, compare_at_price: 124900, available: true },
      { id: 203, title: "1000ml", price: 194900, compare_at_price: 234900, available: true },
    ],
    selected_or_first_available_variant: {
      id: 201,
      title: "250ml",
      price: 54900,
      compare_at_price: 64900,
      available: true,
    },
    options: [{ name: "Size", values: ["250ml", "500ml", "1000ml"] }],
    has_only_default_variant: false,
    options_with_values: [{ name: "Size", values: ["250ml", "500ml", "1000ml"] }],
  },
];

const LINKLISTS = {
  "main-menu": {
    links: [
      { title: "Home", url: `${BASE}/`, active: false },
      { title: "Shop", url: `${BASE}/collections/all`, active: false },
      { title: "Our Story", url: `${BASE}/#why-milkcrop`, active: false },
      { title: "Lab Reports", url: `${BASE}/pages/lab-reports`, active: false },
      { title: "Track Order", url: `${BASE}/pages/track-order`, active: false },
      { title: "FAQ", url: `${BASE}/#faq`, active: false },
    ],
  },
  "footer-shop": {
    links: [
      { title: "A2 Cow Ghee", url: `${BASE}/collections/all` },
      { title: "A2 Buffalo Ghee", url: `${BASE}/collections/all` },
      { title: "All Products", url: `${BASE}/collections/all` },
    ],
  },
  "footer-company": { links: [] },
};

const PAGES: Record<string, { title: string; content: string; url: string }> = {
  "lab-reports": {
    title: "Lab Reports",
    content: "",
    url: `${BASE}/pages/lab-reports`,
  },
  "track-order": {
    title: "Track Order",
    content: "",
    url: `${BASE}/pages/track-order`,
  },
  "shipping-policy": {
    title: "Shipping Policy",
    content: "<p>We deliver across India in 3–7 business days.</p>",
    url: `${BASE}/pages/shipping-policy`,
  },
};

const EMPTY_CART = {
  item_count: 0,
  items: [],
  total_price: 0,
  items_subtotal_price: 0,
};

// ─── Base render context ──────────────────────────────────────────────────────
function baseContext(extra: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    shop: SHOP,
    settings: SETTINGS,
    linklists: LINKLISTS,
    routes: ROUTES,
    cart: EMPTY_CART,
    request: { locale: { iso_code: "en" } },
    pages: PAGES,
    content_for_header: "",
    ...extra,
  };
}

// ─── Render a page from template JSON ────────────────────────────────────────
async function renderPage(
  templateFile: string,
  extraCtx: Record<string, unknown>,
  pageTitle: string,
  pageDescription = SHOP.description
): Promise<string> {
  // Load template JSON
  const templatePath = path.join(themeDir, "templates", templateFile);
  if (!existsSync(templatePath)) {
    return render404();
  }
  const templateJson = JSON.parse(await fs.readFile(templatePath, "utf8")) as {
    sections: Record<string, unknown>;
    order: string[];
  };

  const sections = templateJson.sections as Record<string, Record<string, unknown>>;
  const order = templateJson.order as string[];

  // Build __templateSections__ — a lookup of sectionId -> section config
  // The sections object uses local IDs (e.g. "hero-slideshow"), and the type maps to the section file name
  const templateSections: Record<string, unknown> = {};
  for (const [sectionId, sectionConfig] of Object.entries(sections)) {
    const sectionType = (sectionConfig as Record<string, string>)["type"];
    // Register under both the section ID and the type name for lookup
    templateSections[sectionId] = sectionConfig;
    templateSections[sectionType] = sectionConfig;
  }

  // Render each section in order and concatenate
  const ctx = baseContext({ ...extraCtx, __templateSections__: templateSections });
  const renderedSections: string[] = [];

  for (const sectionId of order) {
    const sectionConfig = sections[sectionId] as Record<string, unknown>;
    if (!sectionConfig) continue;
    const sectionType = sectionConfig["type"] as string;
    const src = await readSection(sectionType);
    if (!src) continue;

    const blockOrder = (sectionConfig["block_order"] as string[]) ?? [];
    const blocksMap = (sectionConfig["blocks"] as Record<string, unknown>) ?? {};
    const blocks = blockOrder.map((bid) => {
      const b = (blocksMap[bid] as Record<string, unknown>) ?? {};
      return {
        id: bid,
        type: b["type"] ?? "",
        settings: (b["settings"] as Record<string, unknown>) ?? {},
      };
    });

    const sectionCtx = {
      ...ctx,
      section: {
        id: sectionId,
        settings: (sectionConfig["settings"] as Record<string, unknown>) ?? {},
        blocks,
      },
    };

    const rendered = await engine.parseAndRender(src, sectionCtx);
    renderedSections.push(rendered);
  }

  // Render theme.liquid wrapping everything
  const layoutSrc = await fs.readFile(path.join(themeDir, "layout", "theme.liquid"), "utf8");
  const strippedLayout = stripShopifyBlocks(layoutSrc);

  const fullCtx = {
    ...ctx,
    content_for_layout: renderedSections.join("\n"),
    page_title: pageTitle,
    page_description: pageDescription,
  };

  return engine.parseAndRender(strippedLayout, fullCtx);
}

async function render404(): Promise<string> {
  return renderPage("404.json", {}, "Page Not Found | Milk Crop");
}

// ─── Routes ───────────────────────────────────────────────────────────────────

// Home
router.get("/", async (_req: Request, res: Response) => {
  try {
    const html = await renderPage(
      "index.json",
      {},
      "Milk Crop — Pure A2 Ghee Direct from Farm",
      SHOP.description
    );
    res.type("html").send(html);
  } catch (err) {
    res.status(500).send(`<pre>${String(err)}</pre>`);
  }
});

// Collection
router.get("/collections/:handle", async (_req: Request, res: Response) => {
  try {
    const collection = {
      title: "Our Products",
      handle: "all",
      description:
        "Every product is made with care, tested for purity, and delivered fresh. No shortcuts, no compromises.",
      products: PRODUCTS,
      products_count: PRODUCTS.length,
      all_types: ["Ghee"],
      url: `${BASE}/collections/all`,
    };
    const html = await renderPage(
      "collection.json",
      { collection },
      `${collection.title} | Milk Crop`
    );
    res.type("html").send(html);
  } catch (err) {
    res.status(500).send(`<pre>${String(err)}</pre>`);
  }
});

// Product
router.get("/products/:handle", async (req: Request, res: Response) => {
  try {
    const product = PRODUCTS.find((p) => p.handle === req.params.handle);
    if (!product) {
      const html = await render404();
      return res.status(404).type("html").send(html);
    }
    const html = await renderPage(
      "product.json",
      { product, current_variant: product.selected_or_first_available_variant },
      `${product.title} | Milk Crop`
    );
    res.type("html").send(html);
  } catch (err) {
    res.status(500).send(`<pre>${String(err)}</pre>`);
  }
});

// Special pages
router.get("/pages/lab-reports", async (_req: Request, res: Response) => {
  try {
    const page = PAGES["lab-reports"];
    const html = await renderPage(
      "page.lab-reports.json",
      { page },
      `${page.title} | Milk Crop`
    );
    res.type("html").send(html);
  } catch (err) {
    res.status(500).send(`<pre>${String(err)}</pre>`);
  }
});

router.get("/pages/track-order", async (_req: Request, res: Response) => {
  try {
    const page = PAGES["track-order"];
    const html = await renderPage(
      "page.track-order.json",
      { page },
      `${page.title} | Milk Crop`
    );
    res.type("html").send(html);
  } catch (err) {
    res.status(500).send(`<pre>${String(err)}</pre>`);
  }
});

// Generic pages
router.get("/pages/:handle", async (req: Request, res: Response) => {
  try {
    const page = PAGES[req.params.handle] ?? {
      title: req.params.handle
        .split("-")
        .map((w: string) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" "),
      content: "<p>This page is coming soon.</p>",
      url: `${BASE}/pages/${req.params.handle}`,
    };
    const html = await renderPage("page.json", { page }, `${page.title} | Milk Crop`);
    res.type("html").send(html);
  } catch (err) {
    res.status(500).send(`<pre>${String(err)}</pre>`);
  }
});

// Cart
router.get("/cart", async (_req: Request, res: Response) => {
  try {
    const html = await renderPage("cart.json", { cart: EMPTY_CART }, "Cart | Milk Crop");
    res.type("html").send(html);
  } catch (err) {
    res.status(500).send(`<pre>${String(err)}</pre>`);
  }
});

// Search
router.get("/search", async (req: Request, res: Response) => {
  try {
    const q = String(req.query.q ?? "");
    const results = q
      ? PRODUCTS.filter(
          (p) =>
            p.title.toLowerCase().includes(q.toLowerCase()) ||
            p.description.toLowerCase().includes(q.toLowerCase())
        )
      : [];
    const html = await renderPage(
      "search.json",
      { search: { terms: q, results, results_count: results.length } },
      `Search: ${q} | Milk Crop`
    );
    res.type("html").send(html);
  } catch (err) {
    res.status(500).send(`<pre>${String(err)}</pre>`);
  }
});

// 404 fallback
router.use(async (_req: Request, res: Response) => {
  try {
    const html = await render404();
    res.status(404).type("html").send(html);
  } catch (err) {
    res.status(500).send(`<pre>${String(err)}</pre>`);
  }
});

export default router;
