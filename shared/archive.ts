export const topics = [
  "world",
  "politics",
  "business",
  "tech",
  "ai",
  "sports",
  "science",
  "health",
  "entertainment",
  "gaming",
  "cars",
  "environment",
] as const;
export type Topic = (typeof topics)[number];
export type Language = "en" | "de" | "ar";
export type Story = {
  sample?: boolean;
  imageUrl?: string;
  id: string;
  topics: Topic[];
  date: string;
  publisher: string;
  url: string;
  text: Record<Language, [string, string]>;
};

export const archive: Story[] = [
  {
    sample: true,
    id: "paris-2024",
    topics: ["sports", "health", "world"],
    date: "2024-07-25",
    publisher: "WHO",
    url: "https://www.who.int/news/item/25-07-2024-who-teams-up-with-ioc-and-france-to-support-healthy-paris-olympics",
    text: {
      en: [
        "Paris Olympics put movement in the spotlight",
        "Ahead of the Paris Olympics, the World Health Organization described how it was working with France and the International Olympic Committee. Their plans included advice for visitors on coping with heat and preventing illness. A separate campaign called Let’s Move invited athletes and spectators around the world to make physical activity part of everyday life.",
      ],
      de: [
        "Mehr Bewegung durch die Spiele in Paris",
        "Vor den Olympischen Spielen in Paris stellte die Weltgesundheitsorganisation ihre Zusammenarbeit mit Frankreich und dem Internationalen Olympischen Komitee vor. Dazu gehörten Hinweise für Reisende zum Umgang mit Hitze und zum Schutz vor Krankheiten. Die Kampagne „Let’s Move“ sollte Menschen auf der ganzen Welt dazu anregen, sich im Alltag mehr zu bewegen.",
      ],
      ar: [
        "أولمبياد باريس يشجع على الحركة اليومية",
        "قبل انطلاق الألعاب الأولمبية في باريس، عرضت منظمة الصحة العالمية تفاصيل تعاونها مع فرنسا واللجنة الأولمبية الدولية. وشملت الاستعدادات تقديم إرشادات للزوار حول سبل التعامل مع الحر والوقاية من الأمراض أثناء السفر. ودعت حملة «لنتحرك» الرياضيين والجماهير في مختلف أنحاء العالم إلى جعل النشاط البدني جزءًا من حياتهم اليومية خلال الألعاب وبعدها.",
      ],
    },
  },
  {
    sample: true,
    id: "showcase-2024",
    topics: ["gaming", "entertainment", "tech"],
    date: "2024-06-09",
    publisher: "Xbox Wire",
    url: "https://news.xbox.com/en-us/2024/06/09/xbox-games-showcase-2024-recap-everything-announced/",
    text: {
      en: [
        "Xbox previews the return of two long-running series",
        "At its June showcase, Xbox announced new games in the Doom and Gears of War series. The presentation also gave players a first look at gameplay from Call of Duty: Black Ops 6. Xbox said a series of interviews with developers would follow on its official podcast during the week.",
      ],
      de: [
        "Xbox zeigt neue Spiele aus zwei bekannten Reihen",
        "Bei der Präsentation im Juni kündigte Xbox neue Titel aus den Reihen Doom und Gears of War an. Das Publikum sah außerdem erstmals Spielszenen aus Call of Duty: Black Ops 6. Für die folgenden Tage stellte Xbox im offiziellen Podcast mehrere Gespräche mit den Entwicklerinnen und Entwicklern der vorgestellten Spiele in Aussicht.",
      ],
      ar: [
        "إكس بوكس تكشف عن عودة سلسلتين من الألعاب",
        "كشفت إكس بوكس في عرضها لشهر يونيو عن ألعاب جديدة ضمن سلسلتي دوم وغيرز أوف وور. وشاهد الجمهور أيضًا للمرة الأولى مشاهد من أسلوب اللعب في كول أوف ديوتي بلاك أوبس ٦. وأعلنت الشركة أن برنامجها الصوتي الرسمي سيستضيف خلال الأسبوع مطوري الألعاب للحديث عن تفاصيل المشاريع التي ظهرت في العرض.",
      ],
    },
  },
  {
    sample: true,
    id: "ai-act-2024",
    topics: ["ai", "politics", "tech", "world"],
    date: "2024-05-21",
    publisher: "Consilium",
    url: "https://www.consilium.europa.eu/en/press/press-releases/2024/05/21/artificial-intelligence-ai-act-council-gives-final-green-light-to-the-first-worldwide-rules-on-ai/",
    text: {
      en: [
        "EU Council approves rules for artificial intelligence",
        "The Council of the European Union gave final approval to legislation that sets different requirements for artificial intelligence systems depending on their risks. The rules include registration for high-risk systems and disclosure when people encounter tools that recognise emotions. The law also provides controlled settings where developers can test new technology.",
      ],
      de: [
        "EU-Rat billigt Regeln für künstliche Intelligenz",
        "Der Rat der Europäischen Union hat das Gesetz zur künstlichen Intelligenz endgültig gebilligt. Die Anforderungen richten sich danach, welche Risiken ein System birgt. Für Hochrisikosysteme ist eine Registrierung vorgesehen. Wer Systeme zur Emotionserkennung einsetzt, muss Betroffene darüber informieren. In kontrollierten Umgebungen können Entwicklerinnen und Entwickler zudem neue Technologien unter Aufsicht erproben.",
      ],
      ar: [
        "مجلس الاتحاد الأوروبي يقر قانون الذكاء الاصطناعي",
        "أعطى مجلس الاتحاد الأوروبي موافقته النهائية على قانون يحدد متطلبات أنظمة الذكاء الاصطناعي وفقًا لمستوى المخاطر التي تنطوي عليها. وتشمل القواعد تسجيل الأنظمة عالية المخاطر وإبلاغ الأشخاص عند استخدام أدوات تتعرف على مشاعرهم. وينص القانون أيضًا على توفير بيئات خاضعة للرقابة تتيح للمطورين تجربة تقنيات جديدة واختبارها قبل طرحها في الأسواق.",
      ],
    },
  },
  {
    sample: true,
    id: "ev-2024",
    topics: ["cars", "business", "environment"],
    date: "2024-04-23",
    publisher: "IEA",
    url: "https://www.iea.org/news/the-worlds-electric-car-fleet-continues-to-grow-strongly-with-2024-sales-set-to-reach-17-million",
    text: {
      en: [
        "Agency forecast 17 million electric car sales in 2024",
        "In its annual outlook, the International Energy Agency estimated that buyers would purchase about 17 million electric cars worldwide in 2024. That would put electric models above a fifth of global car sales. The agency expected their share to reach roughly a quarter in Europe and one in nine in the United States.",
      ],
      de: [
        "Energieagentur erwartete 17 Millionen Elektroautos für 2024",
        "Die Internationale Energieagentur rechnete in ihrem Jahresbericht für 2024 mit weltweit rund 17 Millionen verkauften Elektroautos. Damit wäre mehr als jeder fünfte verkaufte Wagen elektrisch angetrieben. Für Europa prognostizierte die Agentur einen Anteil von etwa einem Viertel. In den USA sollte es nach ihrer Einschätzung ungefähr jedes neunte verkaufte Auto sein.",
      ],
      ar: [
        "وكالة الطاقة توقعت بيع ١٧ مليون سيارة كهربائية في ٢٠٢٤",
        "قدرت وكالة الطاقة الدولية في تقريرها السنوي أن تصل مبيعات السيارات الكهربائية حول العالم إلى نحو ١٧ مليون سيارة في عام ٢٠٢٤. ووفقًا لهذه التوقعات، ستتجاوز حصة السيارات الكهربائية خُمس المبيعات العالمية. وتوقعت الوكالة أن تبلغ حصتها نحو ربع السيارات المباعة في أوروبا وسيارة واحدة من كل تسع سيارات في الولايات المتحدة.",
      ],
    },
  },
  {
    sample: true,
    id: "webb-2022",
    topics: ["science", "tech"],
    date: "2022-07-12",
    publisher: "NASA",
    url: "https://www.nasa.gov/news-release/nasa-reveals-webb-telescopes-first-images-of-unseen-universe/",
    text: {
      en: [
        "Webb telescope opens a new window on star formation",
        "NASA unveiled the first set of full-colour images and spectral data from the James Webb Space Telescope. Infrared observations revealed places where stars are forming behind clouds of dust. The release marked the start of science operations for the telescope, a collaboration between NASA and the European and Canadian space agencies.",
      ],
      de: [
        "Webb zeigt, wo hinter Staubwolken Sterne entstehen",
        "Die NASA präsentierte die ersten Farbbilder und Spektraldaten des Weltraumteleskops James Webb. Im Infrarotlicht wurden Regionen sichtbar, in denen hinter Staubwolken neue Sterne entstehen. Mit der Veröffentlichung begann der wissenschaftliche Betrieb des Teleskops. Die NASA arbeitet bei diesem Projekt mit den Raumfahrtagenturen Europas und Kanadas zusammen. Forschende weltweit können die Instrumente nutzen.",
      ],
      ar: [
        "تلسكوب ويب يكشف مناطق تتشكل فيها النجوم",
        "عرضت وكالة ناسا أول مجموعة من الصور الملونة والبيانات الطيفية التي جمعها تلسكوب جيمس ويب الفضائي. وأظهرت أرصاد الأشعة تحت الحمراء مناطق تتشكل فيها نجوم جديدة خلف سحب من الغبار. وشكل نشر الصور بداية العمل العلمي للتلسكوب الذي تتعاون في مشروعه وكالة ناسا مع وكالتي الفضاء الأوروبية والكندية بمشاركة باحثين من مختلف أنحاء العالم.",
      ],
    },
  },
];

export function isHttps(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length <= 2048 &&
    /^https:\/\/[a-z0-9.-]+(\/[^\s\\]*)?$/i.test(value)
  );
}
export function isStory(value: unknown): value is Story {
  if (!value || typeof value !== "object") return false;
  const s = value as Partial<Story>;
  return (
    typeof s.id === "string" &&
    /^[a-z0-9-]{1,80}$/.test(s.id) &&
    (s.sample === undefined || typeof s.sample === "boolean") &&
    typeof s.publisher === "string" &&
    s.publisher.trim().length > 0 &&
    s.publisher.length <= 120 &&
    isHttps(s.url) &&
    (s.imageUrl === undefined || isHttps(s.imageUrl)) &&
    typeof s.date === "string" &&
    Number.isFinite(Date.parse(s.date)) &&
    Array.isArray(s.topics) &&
    s.topics.length > 0 &&
    s.topics.length <= topics.length &&
    s.topics.every((t) => topics.includes(t)) &&
    (["en", "de", "ar"] as const).every((lang) => {
      const pair = s.text?.[lang];
      if (
        !Array.isArray(pair) ||
        pair.length !== 2 ||
        !pair.every(
          (v) => typeof v === "string" && v.trim() && v.length <= 2000,
        ) ||
        pair[0].length > 180
      )
        return false;
      const n = pair[1].trim().split(/\s+/).length;
      return n >= 40 && n <= 70;
    })
  );
}
