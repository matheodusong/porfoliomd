import { memo, type MouseEvent } from "react";

interface ProjectStripProps {
  title: string;
  image: string;
  priority?: boolean;
  onClick: (event: MouseEvent<HTMLButtonElement>) => void;
  onIntent?: () => void;
}

const ProjectStrip = memo(({ title, image, priority = false, onClick, onIntent }: ProjectStripProps) => (
  <button
    type="button"
    className="project-strip relative overflow-hidden cursor-grab active:cursor-grabbing flex items-center justify-center h-full w-full"
    onClick={onClick}
    onMouseEnter={onIntent}
    onFocus={onIntent}
    aria-label={`Open ${title} project`}
  >
    <div className="absolute inset-0 flex items-center justify-center z-0">
      <div className="project-strip__media">
        <img
          src={image}
          alt=""
          aria-hidden="true"
          className="project-strip__blurred"
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          draggable={false}
        />
        <img
          src={image}
          alt={`${title} — industrial design project by Matheo Dusong`}
          className="project-strip__clear"
          width={900}
          height={1200}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "low"}
          decoding="async"
          draggable={false}
        />
      </div>
    </div>
  </button>
));

ProjectStrip.displayName = "ProjectStrip";

export default ProjectStrip;
