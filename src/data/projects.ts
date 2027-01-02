// Products and public revenue numbers, shared by the projects page and the homepage.
type Lang = "zh-tw" | "en";

export interface Project {
  name: string;
  url: string;
  icon: string;
  description: string;
  /** Revenue in USD per month (Taipei time). Totals and charts are summed from this. */
  sales?: Record<string, number>;
  /** Pill text for products without revenue. */
  badge?: string;
  /** Supporting numbers under the description. */
  stats?: string;
  /** One short line for the homepage. Products with a tagline are the ones shown there. */
  tagline?: string;
}

// Public numbers, all checked in the month given by asOf. Update them together.
export const paidUsers = "28+";
export const asOf = (lang: Lang) =>
  lang === "en" ? "As of January 2027, in USD" : "截至 2027 年 1 月，金額為美元";

// Every month from the first sale to the asOf month, including months without sales.
const months = [
  "2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12",
  "2027-01",
];

export function getProjects(lang: Lang): Project[] {
  const en = lang === "en";
  return [
    {
      name: "oi-ship",
      url: "https://oi-ship.com?ref=reallyniceday.com",
      icon: "/images/projects/oi-ship-icon.png",
      description: en
        ? "A Chrome extension for Taiwanese online sellers that moves Shopee listings to MyShip (賣貨便) or Ruten."
        : "蝦皮商品一鍵搬家。Chrome 擴充功能，把整個賣場搬到賣貨便或露天，不用一筆一筆重新上架。",
      tagline: en ? "Moves Shopee listings to MyShip or Ruten" : "蝦皮商品一鍵搬家",
      sales: {
        "2026-05": 15.42, "2026-08": 15.42, "2026-10": 92.51, "2026-11": 15.42, "2026-12": 30.84,
      },
      stats: en ? "120+ users, 11 paid users" : "120+ 位使用者，11 paid users",
    },
    {
      name: "Mocky.pro",
      url: "https://mocky.pro?ref=reallyniceday.com",
      icon: "/images/projects/mocky-icon.png",
      description: en
        ? "An English mock interview platform for Chinese speakers. Your training ground to conquer interview anxiety."
        : "為中文使用者打造的英文模擬面試器，一個告別面試焦慮的實戰演練場。",
      tagline: en ? "English mock interviews for Chinese speakers" : "英文模擬面試",
      sales: {
        "2026-07": 18.45, "2026-08": 6.15, "2026-09": 12.3, "2026-10": 24.61, "2026-11": 18.25,
        "2026-12": 30.75, "2027-01": 12.04,
      },
      stats: "15+ paid users",
    },
    {
      name: "Silent Cypher",
      url: en
        ? "https://silent-cypher.app/en/?ref=reallyniceday.com"
        : "https://silent-cypher.app/?ref=reallyniceday.com",
      icon: "/images/projects/silent-cypher-icon.png",
      description: en
        ? "An iPhone app for practicing dance in headphones: it films you and lines up the music you hear with the video automatically."
        : "戴耳機練舞也能錄出有音樂的影片。iPhone App，音樂自動對拍，不用剪接。",
      badge: "App Store #49",
    },
    {
      name: "PeekaTube",
      url: "https://www.peekatube.com?ref=reallyniceday.com",
      icon: "/images/projects/peekatube-icon.png",
      description: en
        ? "Get AI summaries of any CCed YouTube video in seconds."
        : "秒抓 YouTube 影片重點，告別標題黨。",
      sales: { "2026-07": 5.99, "2026-11": 5.99 },
      stats: "2 paid users",
    },
    {
      name: "Floating Notes",
      url: "https://community.obsidian.md/plugins/floating-notes",
      icon: "/images/projects/floating-notes-icon.svg",
      description: en
        ? "An Obsidian plugin that pops open a floating, always-on-top window for instant note capture."
        : "Obsidian 外掛，一鍵叫出永遠置頂的浮動視窗，想到什麼馬上記下來。",
      tagline: en ? "Quick-capture window for Obsidian" : "Obsidian 浮動筆記外掛",
      badge: "3k downloads",
    },
    {
      name: "md2tg",
      url: "https://md2tg.projectstain.dev?ref=reallyniceday.com",
      icon: "/images/projects/md2tg-icon.png",
      description: en
        ? "Markdown to Telegram MarkdownV2 converter."
        : "Markdown 轉 Telegram MarkdownV2 格式的轉換工具。",
    },
  ];
}

export const usd = (n: number) => `$${Math.round(n)}`;
const sum = (numbers: number[]) => numbers.reduce((a, b) => a + b, 0);
const revenueOf = (p: Project) => sum(Object.values(p.sales ?? {}));
export const pill = (p: Project) => (p.sales ? usd(revenueOf(p)) : p.badge);

const earning = getProjects("en").filter((p) => p.sales);
export const earningNames = earning.map((p) => p.name);
export const totalRevenue = sum(earning.map(revenueOf));

for (const p of earning) {
  const unknown = Object.keys(p.sales ?? {}).filter((m) => !months.includes(m));
  if (unknown.length) throw new Error(`${p.name} has sales in ${unknown}, which is missing from months`);
}

// Chart geometry, in percent of the plot area.
const yMax = totalRevenue * 1.15;
export const yPos = (n: number) => 100 - (n / yMax) * 100;

export interface RevenuePoint {
  /** Revenue in this month. */
  revenue: number;
  /** Revenue up to and including this month. */
  total: number;
  /** The same running total, split by product. */
  products: { name: string; total: number }[];
  x: number;
  y: number;
  short: string;
  full: string;
  year?: number;
}

/** Cumulative revenue, one point per month. */
export function getRevenuePoints(lang: Lang): RevenuePoint[] {
  const en = lang === "en";
  return months.map((key, i) => {
    const revenue = sum(earning.map((p) => p.sales?.[key] ?? 0));
    const products = earning.map((p) => ({
      name: p.name,
      total: sum(months.slice(0, i + 1).map((m) => p.sales?.[m] ?? 0)),
    }));
    const total = sum(products.map((p) => p.total));
    const [year, month] = key.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, 1));
    return {
      revenue,
      total,
      products,
      x: (i / (months.length - 1)) * 100,
      y: yPos(total),
      short: en ? date.toLocaleString("en", { month: "short", timeZone: "UTC" }) : `${month}月`,
      full: en
        ? date.toLocaleString("en", { month: "short", year: "numeric", timeZone: "UTC" })
        : `${year} 年 ${month} 月`,
      year: i === 0 || month === 1 ? year : undefined,
    };
  });
}
