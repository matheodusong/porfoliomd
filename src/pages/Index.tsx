import { lazy, Suspense, useState, useCallback, useEffect } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import PortfolioHeader from "@/components/PortfolioHeader";
import ProjectCarousel from "@/components/ProjectCarousel";
import ProjectList from "@/components/ProjectList";
import { useLanguage } from "@/contexts/LanguageContext";
import SEOHead from "@/components/SEOHead";
import JsonLd from "@/components/JsonLd";
import { getProjectBySlug, type ProjectData } from "@/data/projects";

const loadProjectDetail = () => import("@/components/ProjectDetail");
const loadInfoOverlay = () => import("@/components/InfoOverlay");
const ProjectDetail = lazy(loadProjectDetail);
const InfoOverlay = lazy(loadInfoOverlay);

const Index = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { slug } = useParams<{ slug: string }>();
  const { lang } = useLanguage();
  const [projectView, setProjectView] = useState<"carousel" | "list">(() =>
    localStorage.getItem("project-view") === "list" ? "list" : "carousel"
  );

  useEffect(() => {
    localStorage.setItem("project-view", projectView);
  }, [projectView]);

  const [activeProject, setActiveProject] = useState<ProjectData | null>(null);
  const [showDetail, setShowDetail] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [hasOpenedInfo, setHasOpenedInfo] = useState(false);

  const hasOverlay = showDetail || showInfo;

  // Sync route → overlay state
  useEffect(() => {
    if (slug) {
      const project = getProjectBySlug(slug);
      if (project) {
        setActiveProject(project);
        setShowDetail(true);
        setShowInfo(false);
      }
    } else if (location.pathname === "/info") {
      setShowInfo(true);
      setHasOpenedInfo(true);
      setShowDetail(false);
    } else if (location.pathname === "/") {
      setShowDetail(false);
      setShowInfo(false);
    }
  }, [slug, location.pathname]);

  const closeAll = useCallback(() => {
    navigate("/");
  }, [navigate]);

  const openProject = useCallback(
    (project: ProjectData) => {
      navigate(`/project/${project.slug}`);
    },
    [navigate]
  );

  const openInfo = useCallback(() => {
    navigate("/info");
  }, [navigate]);

  return (
    <main className="h-screen w-screen overflow-hidden">
      <SEOHead />
      <JsonLd />

      <PortfolioHeader
        onOpenInfo={openInfo}
        onLogoClick={closeAll}
        onPrefetchInfo={loadInfoOverlay}
        isHome={location.pathname === "/"}
      />

      {projectView === "carousel" ? (
        <ProjectCarousel hidden={hasOverlay} onOpen={openProject} onIntent={loadProjectDetail} />
      ) : (
        <div hidden={hasOverlay || location.pathname !== "/"}>
          <ProjectList onIntent={loadProjectDetail} />
        </div>
      )}

      {location.pathname === "/" && (
        <div
          className="fixed bottom-6 left-5 md:bottom-8 md:left-8 z-20 flex items-center gap-4"
          role="group"
          aria-label={lang === "fr" ? "Affichage des projets" : "Project view"}
        >
          <button
            type="button"
            aria-pressed={projectView === "carousel"}
            onClick={() => setProjectView("carousel")}
            className={`project-view-toggle min-h-11 ${projectView === "carousel" ? "text-foreground" : "text-muted-foreground"}`}
          >
            {lang === "fr" ? "Carrousel 3D" : "3D carousel"}
          </button>
          <span className="text-muted-foreground" aria-hidden="true">/</span>
          <button
            type="button"
            aria-pressed={projectView === "list"}
            onClick={() => setProjectView("list")}
            className={`project-view-toggle min-h-11 ${projectView === "list" ? "text-foreground" : "text-muted-foreground"}`}
          >
            {lang === "fr" ? "Liste" : "List"}
          </button>
        </div>
      )}

      {/* Overlays */}
      <Suspense fallback={null}>
        {activeProject && (
          <ProjectDetail
            project={activeProject}
            isOpen={showDetail}
            onClose={closeAll}
          />
        )}
        {hasOpenedInfo && <InfoOverlay isOpen={showInfo} onClose={closeAll} />}
      </Suspense>
    </main>
  );
};

export default Index;
