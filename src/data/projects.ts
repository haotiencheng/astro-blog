// Products and public revenue numbers, shared by the projects page and the homepage.
type Lang = "zh-tw" | "en";

export interface Project {
  name: string;
  url: string;
  icon: string;
  description: string;
  /** Total revenue in USD. Shown as a pill. */
  revenue?: number;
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

// Revenue per month in USD (Taipei time), every month from the first sale on.
// The sum has to equal the sum of the products' `revenue` below.
const monthly: [month: string, revenue: number][] = [
  ["2026-05", 15.42],
  ["2026-06", 0],
  ["2026-07", 24.44],
  ["2026-08", 21.57],
  ["2026-09", 12.3],
  ["2026-10", 117.12],
  ["2026-11", 39.66],
  ["2026-12", 61.59],
  ["2027-01", 12.04],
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
      revenue: 169.61,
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
      revenue: 122.55,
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
      revenue: 11.98,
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
export const pill = (p: Project) => (p.revenue ? usd(p.revenue) : p.badge);

const earning = getProjects("en").filter((p) => p.revenue);
export const earningCount = earning.length;
export const totalRevenue = earning.reduce((sum, p) => sum + (p.revenue ?? 0), 0);

const charted = monthly.reduce((sum, [, revenue]) => sum + revenue, 0);
if (Math.abs(charted - totalRevenue) > 0.05) {
  throw new Error(`Monthly revenue (${charted}) does not match product revenue (${totalRevenue})`);
}

// Chart geometry, in percent of the plot area.
const yMax = totalRevenue * 1.15;
export const yPos = (n: number) => 100 - (n / yMax) * 100;

/** Cumulative revenue, one point per month. */
export function getRevenuePoints(lang: Lang) {
  const en = lang === "en";
  let running = 0;
  return monthly.map(([key, revenue], i) => {
    running += revenue;
    const [year, month] = key.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, 1));
    return {
      revenue,
      total: running,
      x: (i / (monthly.length - 1)) * 100,
      y: yPos(running),
      short: en ? date.toLocaleString("en", { month: "short", timeZone: "UTC" }) : `${month}月`,
      full: en
        ? date.toLocaleString("en", { month: "short", year: "numeric", timeZone: "UTC" })
        : `${year} 年 ${month} 月`,
      year: i === 0 || month === 1 ? year : undefined,
    };
  });
}
