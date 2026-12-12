import OverlayPage from "./OverlayPage";
import SEOHead from "./SEOHead";
import { useLanguage } from "@/contexts/LanguageContext";

interface InfoOverlayProps {
  isOpen: boolean;
  onClose: () => void;
}

const InfoOverlay = ({ isOpen, onClose }: InfoOverlayProps) => {
  const { t } = useLanguage();
  return (
    <OverlayPage isOpen={isOpen} onClose={onClose}>
      <SEOHead
        title="Info / Contact"
        description="Swiss based designer - get in touch with Matheo Dusong."
        path="/info"
      />
      <section className="max-w-4xl mx-auto pt-36 md:pt-48 px-6 md:px-10 font-normal leading-relaxed text-foreground">
        {/* Future portrait: add a figure before this grid when the photo is available. */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-8 mb-12">
          <section aria-labelledby="info-profile">
            <h1 id="info-profile" className="font-normal mb-4">{t("profile")}</h1>
            <div className="space-y-5">
              <p className="text-rag">{t("profileBackground")}</p>
              <p className="text-rag">{t("profilePractice")}</p>
              <p className="text-rag">{t("profileCgi")}</p>
              <p className="text-rag">{t("profileInterests")}</p>
            </div>
          </section>
          <section aria-labelledby="info-education">
            <h2 id="info-education" className="font-normal mb-4">{t("formation")}</h2>
            <ul className="space-y-2">
              <li>
                <a
                  href="https://ecal.ch/en/courses-and-research/mas/luxe/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-muted-foreground transition-colors"
                >
                  {t("eduMas")} ↗
                </a>
              </li>
              <li>{t("eduEcal")}</li>
              <li>{t("eduMeuron")}</li>
              <li>{t("eduIbcp")}</li>
            </ul>
          </section>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 items-start gap-6 md:gap-8">
          <a
            href="https://mail.google.com/mail/?view=cm&fs=1&to=matheo.dusong@gmail.com"
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              e.stopPropagation();
              e.preventDefault();
              window.open("https://mail.google.com/mail/?view=cm&fs=1&to=matheo.dusong@gmail.com", "_blank", "noopener,noreferrer");
            }}
            className="justify-self-start font-normal inline-block hover:text-muted-foreground transition-colors"
          >
            matheo.dusong@gmail.com ↗
          </a>
          <div className="flex flex-col items-start gap-3">
            <a
              href="https://www.instagram.com/matheodusong/"
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                e.stopPropagation();
                e.preventDefault();
                window.open("https://www.instagram.com/matheodusong/", "_blank", "noopener,noreferrer");
              }}
              className="inline-block hover:text-muted-foreground transition-colors"
            >
              Instagram ↗
            </a>
            <a
              href="https://www.linkedin.com/in/math%C3%A9o-dusong-060a291b5/"
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                e.stopPropagation();
                e.preventDefault();
                window.open("https://www.linkedin.com/in/math%C3%A9o-dusong-060a291b5/", "_blank", "noopener,noreferrer");
              }}
              className="inline-block hover:text-muted-foreground transition-colors"
            >
              LinkedIn ↗
            </a>
          </div>
        </div>
      </section>
    </OverlayPage>
  );
};

export default InfoOverlay;
