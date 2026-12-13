import { useState } from "react";
import { Link } from "react-router-dom";
import { projects, getProjectThumbnail } from "@/data/projects";
import { useLanguage } from "@/contexts/LanguageContext";

interface ProjectListProps {
  onIntent: () => void;
}

const ProjectList = ({ onIntent }: ProjectListProps) => {
  const { lang } = useLanguage();
  const [activeSlug, setActiveSlug] = useState<string | null>(null);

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
