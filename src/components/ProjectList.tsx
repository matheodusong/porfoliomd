import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { projects, getProjectThumbnail, getProjectImage } from "@/data/projects";
import { models, photos, prices } from "@/data/tcg5.mjs";
import { useLanguage } from "@/contexts/LanguageContext";

interface ProjectListProps {
  onIntent: () => void;
  shop?: boolean;
}

const ProjectList = ({ onIntent, shop = false }: ProjectListProps) => {
  const { lang } = useLanguage();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [activeSlug, setActiveSlug] = useState<string | null>(null);

  if (shop) {
    return (
      <section
        aria-label="Shop"
        className="project-list overlay-scroll absolute inset-0 overflow-y-auto overscroll-contain px-5 md:px-8"
        onScroll={({ currentTarget: el }) => {
          if (/^\/shop\/?$/.test(pathname) && el.scrollTop > 50 && el.scrollTop + el.clientHeight >= el.scrollHeight - 5) {
            navigate("/");
          }
        }}
      >
        <div className="min-h-[125dvh] pt-24 md:pt-[clamp(110px,17svh,180px)] pb-[40svh]">
          <ul className="mx-auto grid gap-4 md:grid-cols-3 md:gap-5 md:max-w-[max(700px,166svh)]">
            {projects.filter(project => project.shoppable).map(project =>
              (project.slug === "tcg5" ? models : [null]).map(model => (
                <li key={project.slug + model}>
                  <Link
                    to={`/project/${project.slug}${model ? "?model=" + model : ""}`}
                    state={{ fromShop: true }}
                    onMouseEnter={onIntent}
                    onFocus={onIntent}
                    className="project-list__link group grid grid-cols-2 items-center gap-4 md:block"
                  >
                    <div className="col-start-2 row-start-1 overflow-hidden rounded-[6px]">
                      <img
                        src={model ? getProjectImage(project.imageFolder, photos[model]) : getProjectThumbnail(project.imageFolder)}
                        alt=""
                        className="block w-full aspect-[4/5] object-cover motion-safe:transition-transform duration-500 group-hover:scale-[1.02] group-focus-visible:scale-[1.02]"
                      />
                    </div>
                    <div className="col-start-1 row-start-1 flex flex-col gap-1 uppercase md:mt-3 md:flex-row md:justify-between">
                      <span>{project.title}{model && " / " + model}</span>
                      {model && <span>{prices[model] / 100} CHF</span>}
                    </div>
                  </Link>
                </li>
              ))
            )}
          </ul>
          <Link to="/" className="mx-auto mt-12 flex w-fit flex-col items-center group">
            <span className="opacity-30 group-hover:opacity-100 group-focus-visible:opacity-100">Scroll down to close</span>
            <svg aria-hidden="true" className="mt-3 text-border" width="9" height="33" viewBox="0 0 9 33" fill="none">
              <path d="M4.5 0V32M0.5 28L4.5 32L8.5 28" stroke="currentColor" />
            </svg>
          </Link>
        </div>
      </section>
    );
  }

  const preview = (slug: string) => {
    setActiveSlug(slug);
    onIntent();
  };

  return (
    <section
      className="project-list absolute inset-0 overflow-y-auto px-5 md:px-8 pt-36 md:pt-48 pb-24"
      aria-label={lang === "fr" ? "Liste des projets" : "Project list"}
    >
      <div className="grid grid-cols-2 gap-6 md:gap-8 items-start">
        <nav aria-label={lang === "fr" ? "Projets" : "Projects"}>
          <ul className="space-y-1">
            {projects.map((project) => (
              <li key={project.slug}>
                <Link
                  to={`/project/${project.slug}`}
                  onMouseEnter={() => preview(project.slug)}
                  onFocus={() => preview(project.slug)}
                  className={`project-list__link inline-flex min-h-11 items-center uppercase transition-colors ${activeSlug && activeSlug !== project.slug ? "text-muted-foreground" : "text-foreground"}`}
                >
                  {project.title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="project-list__preview sticky top-0 h-[min(56svh,600px)]" aria-hidden="true">
          {projects.map((project) => (
            <img
              key={project.slug}
              src={getProjectThumbnail(project.imageFolder)}
              alt=""
              className={`absolute inset-0 w-full h-full object-contain object-top rounded-[6px] transition-opacity duration-300 motion-reduce:transition-none ${activeSlug === project.slug ? "opacity-100" : "opacity-0"}`}
              decoding="async"
              draggable={false}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default ProjectList;
