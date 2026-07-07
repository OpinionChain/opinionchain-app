import {
  Code2,
  Cpu,
  Utensils,
  Coffee,
  Briefcase,
  Leaf,
  Landmark,
  HeartPulse,
  Trophy,
  Gamepad2,
  Plane,
  GraduationCap,
  Coins,
  TrendingUp,
  ShoppingBag,
  Film,
  Music,
  FlaskConical,
  Palette,
  Car,
  Home,
  BookOpen,
  Dog,
  Smartphone,
  Boxes,
  Shield,
  Rocket,
  Globe,
  MessageCircle,
  type LucideIcon,
} from "lucide-react";

export interface TopicIcon {
  Icon: LucideIcon;
  /** Tailwind gradient classes for the badge fill (written as full literals so
   *  the Tailwind scanner keeps them). */
  gradient: string;
}

/**
 * Ordered list of categories. Earlier entries win, so more specific themes
 * (blockchain, AI) are placed before broader ones (tech, opinion).
 */
const CATEGORIES: { keywords: string[]; Icon: LucideIcon; gradient: string }[] = [
  {
    keywords: ["blockchain", "crypto", "web3", "token", "nft", "chain", "stellar",
      "ethereum", "solana", "bitcoin", "ledger", "defi", "wallet", "onchain"],
    Icon: Boxes,
    gradient: "from-indigo-500 to-violet-600",
  },
  {
    keywords: ["ai", "artificial", "machine", "ml", "robot", "neural", "gpt",
      "llm", "model", "algorithm", "automation", "agent"],
    Icon: Cpu,
    gradient: "from-violet-500 to-purple-600",
  },
  {
    keywords: ["code", "coding", "programming", "program", "software", "developer",
      "develop", "language", "framework", "api", "git", "python", "rust",
      "javascript", "typescript", "java", "backend", "frontend"],
    Icon: Code2,
    gradient: "from-blue-500 to-indigo-600",
  },
  {
    keywords: ["phone", "iphone", "android", "gadget", "device", "smartphone",
      "app", "mobile", "hardware", "laptop", "gear"],
    Icon: Smartphone,
    gradient: "from-slate-400 to-indigo-600",
  },
  {
    keywords: ["coffee", "tea", "drink", "beer", "wine", "cafe", "beverage",
      "cocktail", "brew"],
    Icon: Coffee,
    gradient: "from-amber-500 to-orange-700",
  },
  {
    keywords: ["food", "eat", "restaurant", "cuisine", "meal", "dish", "pizza",
      "burger", "snack", "cooking", "recipe", "breakfast", "dinner", "lunch"],
    Icon: Utensils,
    gradient: "from-amber-400 to-orange-500",
  },
  {
    keywords: ["work", "job", "career", "office", "salary", "employer", "remote",
      "hiring", "workplace", "productivity", "meeting", "manager"],
    Icon: Briefcase,
    gradient: "from-sky-500 to-blue-700",
  },
  {
    keywords: ["nature", "environment", "climate", "green", "tree", "forest",
      "earth", "eco", "sustainability", "planet", "recycling", "energy", "solar"],
    Icon: Leaf,
    gradient: "from-emerald-400 to-teal-600",
  },
  {
    keywords: ["politic", "government", "election", "vote", "voting", "policy",
      "law", "president", "democracy", "senate", "congress", "campaign"],
    Icon: Landmark,
    gradient: "from-blue-500 to-indigo-700",
  },
  {
    keywords: ["health", "wellness", "fitness", "exercise", "medical", "doctor",
      "mental", "diet", "workout", "nutrition", "sleep", "gym"],
    Icon: HeartPulse,
    gradient: "from-rose-400 to-pink-600",
  },
  {
    keywords: ["sport", "football", "soccer", "basketball", "baseball", "tennis",
      "olympic", "athlete", "league", "match", "cricket", "rugby"],
    Icon: Trophy,
    gradient: "from-orange-400 to-red-500",
  },
  {
    keywords: ["game", "gaming", "esports", "console", "playstation", "xbox",
      "nintendo", "rpg", "arcade", "gamer"],
    Icon: Gamepad2,
    gradient: "from-fuchsia-500 to-purple-600",
  },
  {
    keywords: ["travel", "trip", "vacation", "flight", "destination", "tourism",
      "holiday", "airport", "hotel", "abroad"],
    Icon: Plane,
    gradient: "from-sky-400 to-cyan-600",
  },
  {
    keywords: ["school", "education", "university", "learn", "learning", "study",
      "student", "college", "teacher", "academic", "course", "degree"],
    Icon: GraduationCap,
    gradient: "from-blue-400 to-indigo-600",
  },
  {
    keywords: ["money", "finance", "invest", "investing", "stock", "economy",
      "currency", "banking", "budget", "savings", "wealth", "tax"],
    Icon: TrendingUp,
    gradient: "from-emerald-400 to-green-600",
  },
  {
    keywords: ["price", "cost", "cheap", "expensive", "worth", "value", "pay"],
    Icon: Coins,
    gradient: "from-amber-400 to-yellow-600",
  },
  {
    keywords: ["shop", "shopping", "buy", "product", "brand", "store", "ecommerce",
      "retail", "purchase", "market"],
    Icon: ShoppingBag,
    gradient: "from-pink-400 to-rose-600",
  },
  {
    keywords: ["movie", "film", "cinema", "tv", "show", "series", "actor",
      "netflix", "streaming", "hollywood"],
    Icon: Film,
    gradient: "from-purple-500 to-fuchsia-600",
  },
  {
    keywords: ["music", "song", "album", "band", "concert", "spotify", "artist",
      "playlist", "genre", "instrument"],
    Icon: Music,
    gradient: "from-fuchsia-400 to-pink-600",
  },
  {
    keywords: ["science", "physics", "chemistry", "biology", "research",
      "experiment", "space", "quantum", "lab", "scientific"],
    Icon: FlaskConical,
    gradient: "from-cyan-400 to-teal-600",
  },
  {
    keywords: ["startup", "founder", "venture", "innovation", "launch", "growth"],
    Icon: Rocket,
    gradient: "from-violet-500 to-indigo-600",
  },
  {
    keywords: ["art", "design", "paint", "creative", "aesthetic", "drawing",
      "illustration", "ux", "ui"],
    Icon: Palette,
    gradient: "from-rose-400 to-fuchsia-600",
  },
  {
    keywords: ["car", "vehicle", "driving", "ev", "tesla", "automobile",
      "transport", "traffic", "motorcycle"],
    Icon: Car,
    gradient: "from-zinc-400 to-slate-600",
  },
  {
    keywords: ["home", "house", "living", "furniture", "decor", "apartment",
      "rent", "interior"],
    Icon: Home,
    gradient: "from-amber-400 to-orange-600",
  },
  {
    keywords: ["book", "reading", "novel", "author", "literature", "writing",
      "story", "poetry"],
    Icon: BookOpen,
    gradient: "from-orange-400 to-amber-600",
  },
  {
    keywords: ["pet", "dog", "cat", "animal", "wildlife", "species"],
    Icon: Dog,
    gradient: "from-lime-400 to-green-600",
  },
  {
    keywords: ["privacy", "security", "secure", "safety", "protection", "encryption"],
    Icon: Shield,
    gradient: "from-teal-500 to-emerald-700",
  },
  {
    keywords: ["world", "global", "country", "culture", "language", "society",
      "international"],
    Icon: Globe,
    gradient: "from-sky-500 to-blue-600",
  },
];

/**
 * Pick a relevant icon + badge gradient for a topic based on its title.
 *
 * Matching is word-aware to avoid substring traps (e.g. "ai" must not match
 * "chain"): a keyword matches if it appears as a whole word, as a simple
 * plural, or (for keywords ≥ 5 chars) as a word prefix like "program" →
 * "programming". Falls back to a neutral discussion icon.
 */
export function topicIcon(title: string): TopicIcon {
  const text = title.toLowerCase();
  const tokens = new Set(
    text.replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean)
  );

  const matches = (keyword: string): boolean => {
    if (keyword.includes(" ")) return text.includes(keyword);
    if (tokens.has(keyword) || tokens.has(`${keyword}s`)) return true;
    if (keyword.length >= 5) {
      for (const tok of tokens) if (tok.startsWith(keyword)) return true;
    }
    return false;
  };

  for (const category of CATEGORIES) {
    if (category.keywords.some(matches)) {
      return { Icon: category.Icon, gradient: category.gradient };
    }
  }

  return { Icon: MessageCircle, gradient: "from-brand-500 to-brand-700" };
}
