import { lazy, Suspense, useState, useCallback, useEffect } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import PortfolioHeader from "@/components/PortfolioHeader";
import ProjectCarousel from "@/components/ProjectCarousel";
import ProjectList from "@/components/ProjectList";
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
  const isShop = /^\/shop\/?$/.test(location.pathname);
  const fromShop = location.state?.fromShop === true;
  const { slug } = useParams<{ slug: string }>();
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
    } else if (location.pathname.replace(/\/$/, "") === "/info") {
      setShowInfo(true);
      setHasOpenedInfo(true);
      setShowDetail(false);
    } else if (location.pathname === "/" || isShop) {
      setShowDetail(false);
      setShowInfo(false);
    }
  }, [slug, location.pathname, isShop]);

  const closeAll = useCallback(() => {
    navigate(fromShop ? "/shop" : "/");
  }, [navigate, fromShop]);

  const openProject = useCallback(
    (project: ProjectData) => {
      navigate(`/project/${project.slug}`);
    },
    [navigate]
  );

  const openInfo = useCallback(() => {
    navigate("/info", { state: { fromShop: isShop || fromShop } });
  }, [navigate, isShop, fromShop]);

  return (
    <main className="h-screen w-screen overflow-hidden">
      {isShop ? <SEOHead title="Shop" path="/shop" /> : <SEOHead />}
      <JsonLd />

      <PortfolioHeader
        onOpenInfo={openInfo}
        onLogoClick={() => navigate("/")}
        onPrefetchInfo={loadInfoOverlay}
        isHome={location.pathname === "/"}
        isShop={isShop}
        projectView={projectView}
        onToggleProjectView={() => {
          setProjectView(isShop || projectView === "carousel" ? "list" : "carousel");
          if (isShop) navigate("/");
        }}
      />

      {!isShop && !fromShop && projectView === "carousel" ? (
        <ProjectCarousel hidden={hasOverlay} onOpen={openProject} onIntent={loadProjectDetail} />
      ) : (
        <div hidden={hasOverlay || (!isShop && location.pathname !== "/")}>
          <ProjectList key={isShop || fromShop ? "shop" : "list"} shop={isShop || fromShop} onIntent={loadProjectDetail} />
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
