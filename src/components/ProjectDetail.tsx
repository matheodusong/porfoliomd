import { models, photos } from "@/data/tcg5.mjs";
import { useLocation } from "react-router-dom";
import RingShop from "./RingShop";
import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
import OverlayPage from "./OverlayPage";
import SEOHead from "./SEOHead";
import { getProjectImage } from "@/data/projects";
import type { ProjectData } from "@/data/projects";
import { useLanguage } from "@/contexts/LanguageContext";

interface ProjectDetailProps {
  project: ProjectData | null;
  isOpen: boolean;
  onClose: () => void;
}

const ProjectDetail = ({ project, isOpen, onClose }: ProjectDetailProps) => {
  const { lang } = useLanguage();
  const { search } = useLocation();
  const requested = new URLSearchParams(search).get("model");
  const initialModel = requested && models.includes(requested) ? requested : models[0];
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
  const count = project?.imageCount ?? 3;

  // Reset lightbox when project changes
  useEffect(() => {
    setLightboxIndex(null);
  }, [project?.slug, isOpen]);

  useEffect(() => {
    const pauseVideos = () => videoRefs.current.forEach((video) => video?.pause());
    if (!isOpen) pauseVideos();
    return pauseVideos;
  }, [project?.slug, isOpen]);

  // Keyboard navigation
  useEffect(() => {
    if (lightboxIndex === null) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxIndex(null);
      if (e.key === "ArrowRight") setLightboxIndex((i) => (i !== null ? (i + 1) % count : null));
      if (e.key === "ArrowLeft") setLightboxIndex((i) => (i !== null ? (i + count - 1) % count : null));
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [lightboxIndex, count]);

  if (!project) return null;

  const subtitle = lang === "en" ? project.subtitleEn ?? project.subtitle : project.subtitle;
  const description = lang === "en" ? project.descriptionEn ?? project.description : project.description;
  const objective = lang === "en" ? project.objectiveEn ?? project.descriptionEn ?? project.objective ?? project.description : project.objective ?? project.description;
  const materiality = lang === "en" ? project.materialityEn ?? project.materiality : project.materiality;
  const credits = lang === "en" ? project.creditsEn ?? project.credits : project.credits;

  const images = Array.from({ length: count }, (_, i) => ({
    src: getProjectImage(project.imageFolder, project.slug === "tcg5" && models[i] ? photos[models[i]] : i + 1),
    alt: i === 0 ? `${project.title} - ${subtitle} by Matheo Dusong` : `${project.title} detail view ${i}`,
  }));

  const videoCount = project.videoCount ?? 0;
  const hasControlledVideo = videoCount > 0 && project.videoPlayback === "controls";
  const videos = Array.from({ length: videoCount }, (_, i) => ({
    src: `/images/${project.imageFolder}/video-${i + 1}.mp4`,
  }));

  return (
    <OverlayPage isOpen={isOpen} onClose={onClose} extendedCloseScroll closeHintAfterContent={hasControlledVideo || project.slug === "tcg5"} closeHintAfterContentOnMobile={project.slug === "tcg5"}>
      <SEOHead
        title={`${project.title} - ${subtitle}`}
        description={description}
        path={`/project/${project.slug}`}
        type="article"
        image={images[0].src}
      />
      <article className={`max-w-[95vw] lg:max-w-none mx-auto pt-20 md:pt-24 lg:pt-48 px-4 lg:px-8 ${hasControlledVideo || project.slug === "tcg5" ? "lg:min-h-[calc(100svh-6rem)]" : "lg:h-[calc(100svh-6rem)]"} flex flex-col`}>
        <div className="flex flex-col lg:grid lg:grid-cols-12 gap-6 lg:gap-8 flex-1 min-h-0">
          {/* Images */}
          <div className={`project-gallery lg:col-span-9 grid ${count === 4 ? "grid-cols-2" : "grid-cols-3"} ${hasControlledVideo ? "items-start lg:grid-cols-4" : "lg:flex lg:flex-row items-center lg:items-start lg:h-full"} justify-center gap-2 lg:gap-3 min-h-0`}>
            {images.map((img, i) => (
              <figure
                key={i}
                className={`w-full ${hasControlledVideo ? "" : "lg:w-auto lg:h-full"} min-w-0 relative flex items-center lg:items-start justify-center cursor-zoom-in shrink`}
                onClick={() => setLightboxIndex(i)}
              >
                <img
                  src={img.src}
                  alt={img.alt}
                  className={`w-full ${hasControlledVideo ? "h-auto" : "lg:w-auto lg:max-h-full lg:h-auto"} object-contain rounded-[6px] transition-all duration-500 hover:scale-[1.02]`}
                  loading={i === 0 ? "eager" : "lazy"}
                  fetchPriority={i === 0 ? "high" : "auto"}
                  decoding="async"
                />
                {project.slug === "tcg5" && i < 3 && <span className="absolute top-2 left-3 text-white pointer-events-none">0{i+1}</span>}
              </figure>
            ))}
            {videos.map((v, i) => (
              <figure
                key={`v-${i}`}
                className={hasControlledVideo ? "col-span-full lg:col-span-1 w-full min-w-0" : "w-full lg:w-auto lg:h-full min-w-0 flex items-center lg:items-start justify-center shrink"}
              >
                <video
                  src={v.src}
                  ref={(element) => { videoRefs.current[i] = element; }}
                  className={hasControlledVideo ? "block w-full h-auto object-contain rounded-[6px] bg-white" : "w-full lg:w-auto lg:max-h-full lg:h-auto object-contain"}
                  controls={hasControlledVideo}
                  autoPlay={!hasControlledVideo}
                  loop={!hasControlledVideo}
                  muted={!hasControlledVideo}
                  aria-label={`${project.title} - ${lang === "fr" ? "Vidéo" : "Video"}`}
                  playsInline
                  preload="metadata"
                />
              </figure>
            ))}
          </div>

          {/* Sidebar */}
          <aside className="lg:order-first lg:col-span-3 flex flex-col justify-start lg:h-full py-8 lg:py-0">
            <h1 className="font-normal uppercase leading-relaxed text-foreground">
              {project.title}
            </h1>
            <div className={`text-secondary-foreground leading-relaxed space-y-6 mt-6 ${project.slug === "tcg5" ? "order-last lg:order-none" : ""}`}>
              <section aria-labelledby={`project-${project.slug}-about`}>
                <h2 id={`project-${project.slug}-about`} className="spec-label mb-2">
                  {lang === "en" ? "About" : "À propos"}
                </h2>
                <p className="text-rag">{objective}</p>
              </section>
              {materiality && (
              <section aria-labelledby={`project-${project.slug}-materials`}>
                <h2 id={`project-${project.slug}-materials`} className="spec-label mb-2">
                  {lang === "en" ? "Materials & year" : "Matériaux & année"}
                </h2>
                <p className="text-rag">{materiality}</p>
              </section>
              )}
              {credits && (
                <section aria-labelledby={`project-${project.slug}-credits`}>
                  <h2 id={`project-${project.slug}-credits`} className="spec-label mb-2">
                    {lang === "en" ? "Credits" : "Crédits"}
                  </h2>
                  <p className="text-rag">{credits}</p>
                </section>
              )}
            </div>
            {project.slug === "tcg5" && <RingShop key={initialModel} initialModel={initialModel} />}
          </aside>
        </div>
      </article>

      {/* Lightbox */}
      <AnimatePresence>
        {lightboxIndex !== null && (
          <motion.div
            className="fixed inset-0 z-[200] flex items-center justify-center bg-background/95 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={() => setLightboxIndex(null)}
          >
            {/* Close */}
            <button
              type="button"
              className="lightbox-control absolute top-20 right-3 md:right-6"
              onClick={() => setLightboxIndex(null)}
              aria-label="Close"
            >
              <X size={26} />
            </button>

            {/* Prev */}
            <button
              type="button"
              className="lightbox-control lightbox-nav absolute left-3 md:left-8"
              onClick={(e) => { e.stopPropagation(); setLightboxIndex((lightboxIndex + count - 1) % count); }}
              aria-label="Previous image"
            >
              <ChevronLeft size={30} />
            </button>

            {/* Image */}
            <motion.img
              key={lightboxIndex}
              src={images[lightboxIndex].src}
              alt={images[lightboxIndex].alt}
              className="max-h-[85vh] max-w-[85vw] object-contain rounded-[6px]"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
            />

            {/* Next */}
            <button
              type="button"
              className="lightbox-control lightbox-nav absolute right-3 md:right-8"
              onClick={(e) => { e.stopPropagation(); setLightboxIndex((lightboxIndex + 1) % count); }}
              aria-label="Next image"
            >
              <ChevronRight size={30} />
            </button>

            {/* Dots */}
            <div className="absolute bottom-8 flex gap-2">
              {images.map((_, i) => (
                <button
                  key={i}
                  className={`w-2 h-2 rounded-full transition-colors ${i === lightboxIndex ? "bg-foreground" : "bg-foreground/30"}`}
                  onClick={(e) => { e.stopPropagation(); setLightboxIndex(i); }}
                  aria-label={`Image ${i + 1}`}
                />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </OverlayPage>
  );
};

export default ProjectDetail;
