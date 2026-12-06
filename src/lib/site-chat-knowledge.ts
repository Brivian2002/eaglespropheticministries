import type { SiteKnowledgeDocument } from "@/lib/site-chat-retrieval";

/** Verified public origin used only for visitor-facing citations. */
export const PUBLIC_SITE_ORIGIN = "https://eaglespropheticministries.vercel.app";

/**
 * Curated facts copied from the public route copy and its public-facing
 * components. Keep live prices, event schedules, current announcements, and
 * media listings out of this static set; direct chat users to their live page.
 */
export const SITE_KNOWLEDGE: SiteKnowledgeDocument[] = [
  {
    section: "Home",
    title: "Eagles Prophetic Ministries — Home",
    route: "/",
    keywords: ["home", "homepage", "identity", "purpose", "mission", "ministry", "Ghana", "resources", "book", "posts", "videos"],
    content:
      "Eagles Prophetic Ministries is based in Ghana and describes its focus as prophetic teaching, ministry events, and Christian resources. The homepage tagline is ‘Preparing the Church for the Second Coming.’ Its overview says the ministry was founded by Prophet Gabriel Christ Alorgo and seeks to expose the enemy’s deceptions, minister the mind of Christ to the Body of Christ, and prepare the Church for Jesus Christ’s second coming.",
    liveDataNote:
      "The homepage’s latest posts, videos, active notices, gallery highlights, and next-event panel are live content. Do not treat a remembered item or date as current; direct visitors to /teachings, /media, or /events.",
  },
  {
    section: "About",
    title: "About the Ministry",
    route: "/about",
    keywords: ["about", "EPM", "identity", "founded", "established", "mission", "vision", "values", "Christ-Centered", "truth", "integrity", "service", "community", "purpose"],
    content:
      "Eagles Prophetic Ministries describes itself as a Spirit-led ministry founded in Ghana; the About page displays ‘Est. 2000.’ Its stated focus is grooming servants of God, revealing biblical truths, teaching the mind of Christ, exposing evil’s deceptions, and preparing the Church for Jesus Christ’s second coming. Its mission is to equip servants of God for ministry and prepare the Body of Christ. Its vision is a spiritually prepared, biblically grounded, prophetically awakened Church. Its four listed core values are Christ-Centered, Truth & Integrity, Love & Service, and Community.",
  },
  {
    section: "Prophet",
    title: "Prophet Gabriel Christ Alorgo",
    route: "/prophet",
    keywords: ["Prophet", "Gabriel", "Christ", "Alorgo", "founder", "leader", "Lead Shepherd", "biography", "born", "calling", "teacher", "mandate"],
    content:
      "The public biography identifies Prophet Gabriel Christ Alorgo as Founder and Lead Shepherd of Eagles Prophetic Ministries and describes him as a prophet and teacher called to equip believers and prepare the Church. The biography states that he was born in Ghana in 2000. The page lists ministry emphases including revealing biblical truths, teaching the mind of Christ, raising servants of God, and spiritually preparing the Church for the Second Coming of Jesus Christ.",
  },
  {
    section: "Support",
    title: "Giving and Support",
    route: "/support",
    keywords: ["support", "give", "giving", "donation", "donations", "donate", "tithe", "tithes", "offering", "offerings", "partnership", "Paystack", "debit", "card", "bank", "transfer", "mobile", "money", "MoMo", "MTN", "Telecel", "account", "international"],
    content:
      "The Support page invites offerings, tithes, and partnership. It describes online giving through Paystack and lists debit card, mobile money, and bank transfer as payment methods. The displayed form accepts a GHS amount (minimum GHS 1), requires an email address, and makes full name optional. The page currently displays MTN Mobile Money for MoMo transfers at 0257870755 under JOSHUA DAWU TETTEH, and Telecel Cash at 050505331 under Bright Dumashie. It also provides USD wire-transfer details for international partners on the live page. The page explicitly says payment details should be verified directly with the ministry before any transfer; do not state bank/account numbers from memory. It quotes Luke 6:38 (NIV) as a scriptural basis for giving.",
    liveDataNote:
      "Payment methods and displayed account/contact details can change. Link to the live /support page and repeat the page’s instruction to verify details directly with the ministry before transferring. Never invent donation totals or claim that a payment was completed.",
  },
  {
    section: "Contact",
    title: "Contact the Ministry",
    route: "/contact",
    keywords: ["contact", "email", "phone", "WhatsApp", "Facebook", "location", "address", "Ghana", "GMT", "time", "prayer", "inquiry", "partnership", "message"],
    content:
      "The contact page invites visitors to send a message or contact the ministry directly. Its form asks for first name, last name, email, subject, and message, with phone optional. Public contacts shown are eaglespropheticministries@gmail.com, WhatsApp +233 257 870 755, and alternate WhatsApp +233 542 061 290. The page links to Facebook and says visitors can message the ministry anytime. The listed location is Ghana, West Africa, and the displayed time zone is Ghana Time (GMT). Social links are provided for YouTube, Facebook, and TikTok.",
  },
  {
    section: "Bookstore",
    title: "Bookstore and Book Formats",
    route: "/bookstore",
    keywords: ["bookstore", "book", "books", "store", "price", "cost", "buy", "purchase", "PDF", "Android", "app", "audiobook", "format", "Paystack", "Selar", "checkout", "download", "receipt"],
    content:
      "The bookstore offers THE ENDTIMES PROPHETIC GUIDE by Prophet Gabriel Christ Alorgo. The two listed local formats are a PDF digital edition and an Android app bundle containing the book PDF and audiobook. The page describes local checkout through Paystack, an email for the transaction receipt, payment verification before download authorization, and private one-time file delivery. It links to an international Selar listing and shows eaglespropheticministries@gmail.com and WhatsApp +233 257 870 755 for purchase help. Do not promise a purchase, payment, or download has completed.",
    liveDataNote:
      "The live product catalogue can change prices, descriptions, release status, and checkout availability. No current price or availability is supplied in this knowledge entry. For those questions, link to /bookstore and do not quote fallback prices or claim an item is currently purchasable.",
  },
  {
    section: "Events",
    title: "Events and Announcements",
    route: "/events",
    keywords: ["events", "event", "announcement", "announcements", "conference", "revival", "gathering", "service", "schedule", "date", "time", "location", "register", "registration", "live stream", "upcoming"],
    content:
      "The Events & Announcements page has separate Events and Announcements tabs. Event cards can display title, location, date/time, optional end date, description, and a registration link. Event reports and announcement cards can link to corresponding Teachings posts. The page directs visitors to the ministry’s YouTube channel for sermons and live streams and links to /contact for event inquiries.",
    liveDataNote:
      "Specific event records, dates, locations, registration links, active announcements, and event reports are live content and are not supplied here. Do not invent a schedule or claim there are no events; link to the live /events page.",
  },
  {
    section: "Teachings",
    title: "Bible and Prophetic Teachings",
    route: "/teachings",
    keywords: ["teaching", "teachings", "Bible", "Bible studies", "study", "prophecy", "prophetic", "end times", "church", "spiritual growth", "Blogger", "blog", "post", "article", "sermon"],
    content:
      "The Teachings page presents Bible studies, prophetic teachings, and revelatory messages from Prophet Gabriel Christ Alorgo’s ministry. Visitors can filter by All, Bible Studies, Prophecy, End Times, Church, or Spiritual Growth. Teaching cards show category, publication date, title, excerpt, and a Read More link. Blogger is the durable source of ministry posts; the site uses Blogger’s public feed for published teaching content. When a relevant Blogger post is supplied, cite its title and official post link.",
    liveDataNote:
      "Post titles, categories, excerpts, publication dates, and availability change as Blogger content is published. If no matching post was retrieved for this turn, say you could not find a matching published post and link to /teachings rather than guessing.",
  },
  {
    section: "Media",
    title: "Media, Videos, Blog, and Photo Gallery",
    route: "/media",
    keywords: ["media", "video", "videos", "YouTube", "sermon", "sermons", "gallery", "photo", "photos", "images", "stream", "livestream", "blog", "ministry moments"],
    content:
      "The Media page has Video Gallery, Blog, and Photo Gallery sections and presents ministry moments, prophetic messages, blog posts, and photo galleries. Video messages are described as coming from the ministry’s YouTube channel; listed videos can be opened on YouTube. The Blog section contains insights, reflections, and ministry updates. The public ministry YouTube channel is https://www.youtube.com/@EaglesPropheticMinistries.",
    liveDataNote:
      "Current video listings, titles, dates, posts, and gallery contents change over time and are not supplied here. Do not claim a particular item is the latest or that no content exists; link to /media or the official YouTube channel.",
  },
];

export function formatSiteKnowledge(documents: SiteKnowledgeDocument[]): string {
  if (documents.length === 0) {
    return "No matching curated public-page facts were selected for this question.";
  }

  return documents
    .map((document) => {
      const pageUrl = new URL(document.route, PUBLIC_SITE_ORIGIN).toString();
      return [
        `### ${document.title}`,
        `Source: ${pageUrl}`,
        document.content,
        document.liveDataNote ? `Current-data guidance: ${document.liveDataNote}` : "",
      ]
        .filter(Boolean)
        .join("\n");
    })
    .join("\n\n");
}
