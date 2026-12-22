import { Link } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";

interface PortfolioHeaderProps {
  onOpenInfo: () => void;
  onLogoClick: () => void;
  onPrefetchInfo?: () => void;
  isHome: boolean;
  isShop: boolean;
  projectView: "carousel" | "list";
  onToggleProjectView: () => void;
}

const PortfolioHeader = ({ onOpenInfo, onLogoClick, onPrefetchInfo, isHome, isShop, projectView, onToggleProjectView }: PortfolioHeaderProps) => {
  const { lang, setLang, t } = useLanguage();
  const brand = (
    <button
      type="button"
      className="block tracking-[0.3em] max-[440px]:tracking-[0.14em] max-[360px]:tracking-normal font-normal uppercase text-foreground"
      onClick={onLogoClick}
      aria-label="MD - Matheo Dusong, accueil"
    >
      MD - Matheo Dusong
    </button>
  );

  return (
    <header className="fixed top-0 left-0 w-full px-5 max-[360px]:px-3 py-6 md:px-8 md:py-8 z-[2500] flex flex-wrap justify-between gap-4 max-[440px]:gap-2 pointer-events-none">
      <div className="pointer-events-auto">
        {isHome ? <h1>{brand}</h1> : brand}
      </div>
      <nav className="pointer-events-auto ml-auto flex gap-4 max-[440px]:gap-2 md:gap-8">
        {(isHome || isShop) && (
          <button
            type="button"
            onClick={onToggleProjectView}
            className="nav-link project-view-toggle whitespace-nowrap"
          >
            {isShop || projectView === "carousel"
              ? (lang === "fr" ? "Liste" : "List")
              : (lang === "fr" ? "Carrousel 3D" : "3D carousel")}
          </button>
        )}
        <Link
          to={isShop ? "/" : "/shop"}
          aria-current={isShop ? "page" : undefined}
          className={isShop ? "nav-link underline underline-offset-4" : "nav-link"}
        >
          Shop
        </Link>
        <button
          onClick={onOpenInfo}
          onMouseEnter={onPrefetchInfo}
          onFocus={onPrefetchInfo}
          className="nav-link"
        >
          {t("info")}
        </button>
        <button
          onClick={() => setLang(lang === "fr" ? "en" : "fr")}
          className="nav-link"
          aria-label="Toggle language"
        >
          {lang === "fr" ? "EN" : "FR"}
        </button>
      </nav>
    </header>
  );
};

export default PortfolioHeader;
