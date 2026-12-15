import type {
  CmsAboutSection,
  CmsHeroSlide,
  CmsPageContent,
  CmsSelectedComment,
  Course,
  HomeSections,
  SiteSettings,
} from "@/lib/api";

type MarqueeEntry = string | { text?: string; label?: string; title?: string };

/**
 * The landing endpoint may return the CMS page at the root or under `content`,
 * `page`, `home`, or `landing`. Keeping that transport concern here prevents
 * presentational components from depending on an envelope implementation detail.
 */
export type HomeLandingResponse = CmsPageContent & {
  content?: CmsPageContent;
  page?: CmsPageContent;
  home?: CmsPageContent;
  landing?: CmsPageContent;
  data?: HomeLandingResponse;
  site_settings?: SiteSettings;
  courses?: Course[] | { courses?: Course[] };
  next_courses?: Course[];
  upcoming_courses?: Course[];
  marquee?: MarqueeEntry[] | { items?: MarqueeEntry[] };
  marquee_items?: MarqueeEntry[];
};

export type HomeLandingData = {
  content: CmsPageContent;
  siteSettings: SiteSettings | null;
  marquee: string[];
  courses: Course[];
};

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function text(value: unknown) {
  return typeof value === "string" ? value : "";
}

function optionalNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function bySortOrder<T extends { sort_order?: number }>(items: T[]) {
  return items
    .map((item, index) => ({ item, index }))
    .sort(
      (a, b) =>
        (a.item.sort_order ?? a.index) - (b.item.sort_order ?? b.index) || a.index - b.index,
    )
    .map(({ item }) => item);
}

function normalizeHeroSlide(value: unknown): CmsHeroSlide | null {
  if (!isRecord(value)) return null;
  return {
    id: text(value.id) || undefined,
    title: text(value.title),
    hero_subtitle: text(value.hero_subtitle),
    text: text(value.text),
    has_buttons: Boolean(value.has_buttons),
    button1_link: text(value.button1_link),
    button1_title: text(value.button1_title),
    button2_link: text(value.button2_link),
    button2_title: text(value.button2_title),
    image_url: text(value.image_url),
    video_url: text(value.video_url),
    sort_order: optionalNumber(value.sort_order),
    image_upload_index: optionalNumber(value.image_upload_index),
  };
}

function normalizeAboutSection(value: unknown): CmsAboutSection | null {
  if (!isRecord(value)) return null;
  return {
    id: text(value.id) || undefined,
    title: text(value.title),
    subtitle: text(value.subtitle),
    image_url: text(value.image_url),
    sort_order: optionalNumber(value.sort_order),
    image_upload_index: optionalNumber(value.image_upload_index),
  };
}

function normalizeSectionCopy(value: unknown) {
  if (!isRecord(value)) return undefined;
  const eyebrow = text(value.eyebrow);
  const title = text(value.title);
  const description = text(value.description);
  if (!eyebrow && !title && !description) return undefined;
  return {
    eyebrow: eyebrow || undefined,
    title: title || undefined,
    description: description || undefined,
  };
}

function normalizeHomeSections(value: unknown): HomeSections {
  if (!isRecord(value)) return {};
  const courses = isRecord(value.courses)
    ? {
        ...normalizeSectionCopy(value.courses),
        catalog_eyebrow: text(value.courses.catalog_eyebrow) || undefined,
        catalog_title: text(value.courses.catalog_title) || undefined,
        catalog_description: text(value.courses.catalog_description) || undefined,
        catalog_button_title: text(value.courses.catalog_button_title) || undefined,
      }
    : undefined;
  const contact = isRecord(value.contact)
    ? {
        ...normalizeSectionCopy(value.contact),
        aside_title: text(value.contact.aside_title) || undefined,
        email: text(value.contact.email) || undefined,
        location: text(value.contact.location) || undefined,
      }
    : undefined;
  const footer = isRecord(value.footer)
    ? {
        slogan: text(value.footer.slogan) || undefined,
        copyright: text(value.footer.copyright) || undefined,
      }
    : undefined;
  const about = normalizeSectionCopy(value.about);
  const testimonials = normalizeSectionCopy(value.testimonials);
  if (!about && !testimonials && !courses && !contact && !footer) return {};
  return { about, testimonials, courses, contact, footer };
}

function normalizeComment(value: unknown): CmsSelectedComment | null {
  if (!isRecord(value)) return null;
  const comment = text(value.comment);
  const userName = text(value.user_name);
  if (!comment || !userName) return null;
  return {
    id: text(value.id),
    user_name: userName,
    comment,
    rating: optionalNumber(value.rating),
    is_verified_purchase: Boolean(value.is_verified_purchase),
    course_id: text(value.course_id) || undefined,
    course_title: text(value.course_title),
    created_at: text(value.created_at),
  };
}

function normalizeContent(value: unknown): CmsPageContent {
  const source = isRecord(value) ? value : {};
  const heroSlides = Array.isArray(source.hero_slides)
    ? source.hero_slides.map(normalizeHeroSlide).filter((slide): slide is CmsHeroSlide => !!slide)
    : [];
  const aboutSections = Array.isArray(source.about_sections)
    ? source.about_sections
        .map(normalizeAboutSection)
        .filter((section): section is CmsAboutSection => !!section)
    : [];
  const selectedComments = Array.isArray(source.selected_comments)
    ? source.selected_comments
        .map(normalizeComment)
        .filter((comment): comment is CmsSelectedComment => !!comment)
    : [];

  return {
    page_key: text(source.page_key) || "home",
    first_text: text(source.first_text),
    title: text(source.title),
    subtitle: text(source.subtitle),
    hero_image_url: text(source.hero_image_url),
    concept_variant:
      source.concept_variant === "grid" || source.concept_variant === "editorial"
        ? source.concept_variant
        : "default",
    marquee_labels: normalizeMarquee(source.marquee_labels),
    cta_title: text(source.cta_title),
    cta_link: text(source.cta_link),
    is_visible: source.is_visible !== false,
    status: source.status === "published" ? "published" : "draft",
    published_at: text(source.published_at) || undefined,
    hero_slides: bySortOrder(heroSlides),
    about_sections: bySortOrder(aboutSections),
    selected_comments: selectedComments,
    selected_comment_ids: Array.isArray(source.selected_comment_ids)
      ? source.selected_comment_ids.filter((id): id is string => typeof id === "string")
      : selectedComments.map((comment) => comment.id).filter(Boolean),
    home_sections: normalizeHomeSections(source.home_sections),
  };
}

function normalizeMarquee(value: unknown): string[] {
  const entries = Array.isArray(value)
    ? value
    : isRecord(value) && Array.isArray(value.items)
      ? value.items
      : [];
  return entries
    .map((entry) => {
      if (typeof entry === "string") return entry.trim();
      if (!isRecord(entry)) return "";
      return (text(entry.text) || text(entry.label) || text(entry.title)).trim();
    })
    .filter(Boolean);
}

function transmissionTime(value: unknown) {
  const time = new Date(text(value)).getTime();
  return Number.isFinite(time) ? time : Number.POSITIVE_INFINITY;
}

function normalizeCourses(value: unknown): Course[] {
  const entries = Array.isArray(value)
    ? value
    : isRecord(value) && Array.isArray(value.courses)
      ? value.courses
      : [];

  return entries
    .filter(
      (course): course is Course =>
        isRecord(course) && !!text(course.id) && !!text(course.title) && course.published !== false,
    )
    .sort(
      (a, b) => transmissionTime(a.date_of_transmission) - transmissionTime(b.date_of_transmission),
    )
    .slice(0, 3);
}

function normalizeSiteSettings(value: unknown): SiteSettings | null {
  if (!isRecord(value)) return null;
  return {
    slogan: text(value.slogan),
    phone: text(value.phone),
    email: text(value.email),
    address: text(value.address),
    sociallinks: Array.isArray(value.sociallinks)
      ? value.sociallinks.filter(isRecord).map((link) => ({
          network: text(link.network),
          url: text(link.url),
        }))
      : [],
  };
}

export function normalizeHomeLanding(response: HomeLandingResponse): HomeLandingData {
  const envelope: UnknownRecord = isRecord(response.data) ? response.data : response;
  const contentSource =
    envelope.content ?? envelope.page ?? envelope.home ?? envelope.landing ?? envelope;
  const rawContent = isRecord(contentSource) ? contentSource : {};
  const courses =
    envelope.next_courses ??
    envelope.upcoming_courses ??
    envelope.courses ??
    rawContent["next_courses"] ??
    rawContent["upcoming_courses"] ??
    rawContent["courses"];
  const marquee =
    rawContent["marquee_labels"] ??
    envelope.marquee_items ??
    envelope.marquee ??
    rawContent["marquee_items"] ??
    rawContent["marquee"];

  return {
    content: normalizeContent(rawContent),
    siteSettings: normalizeSiteSettings(envelope.site_settings),
    marquee: normalizeMarquee(marquee),
    courses: normalizeCourses(courses),
  };
}
