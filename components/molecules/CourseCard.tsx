import { resolveAssetUrl } from "@/lib/api";

export type CourseCardData = {
  slug: string;
  level: string;
  title: string;
  description: string;
  time: string;
  price: string;
  tone: string;
  image: string;
};

export function CourseCard({ course, index }: { course: CourseCardData; index: number }) {
  const image = resolveAssetUrl(course.image);
  return (
    <article className={`course-card ${course.tone}`}>
      <a
        className="course-card-link"
        href={`/cursos/${course.slug}`}
        aria-label={`Ver ${course.title}`}
      >
        <div className="course-card-image">
          {image && <img src={image} alt="" loading="lazy" />}
        </div>
        <div className="course-card-content">
          <div className="card-top">
            <span>{course.level}</span>
            <span>TP / 0{index + 1}</span>
          </div>
          <h3>{course.title}</h3>
          <p>{course.description}</p>
          <div className="card-meta">
            <span>{course.time}</span>
            <span>Curso en vivo</span>
          </div>
          <div className="card-bottom">
            <strong>{course.price}</strong>
            <span>Inscríbete</span>
          </div>
        </div>
      </a>
    </article>
  );
}
