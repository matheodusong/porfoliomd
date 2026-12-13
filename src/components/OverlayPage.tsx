import { useRef, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface OverlayPageProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  extendedCloseScroll?: boolean;
  closeHintAfterContent?: boolean;
  closeHintAfterContentOnMobile?: boolean;
}

const OverlayPage = ({ isOpen, onClose, children, extendedCloseScroll = false, closeHintAfterContent = false, closeHintAfterContentOnMobile = false }: OverlayPageProps) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const isAtBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 5;
    if (isAtBottom && el.scrollTop > 50) {
      onClose();
    }
  }, [onClose]);

  useEffect(() => {
    if (isOpen && scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          ref={scrollRef}
          className="fixed inset-0 w-full h-screen z-[1000] overflow-y-auto overlay-scroll"
          style={{ backgroundColor: "hsl(var(--surface-overlay))", willChange: "transform" }}
          initial={{ y: "100%" }}
          animate={{ y: "0%" }}
          exit={{ y: "100%" }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          onScroll={handleScroll}
        >
          {children}
          <div className={`${closeHintAfterContent ? "mt-12" : closeHintAfterContentOnMobile ? "mt-12 lg:mt-0 lg:absolute lg:top-[calc(100svh-4rem)]" : "absolute top-[calc(100svh-4rem)]"} inset-x-0 z-10 flex flex-col items-center pointer-events-none`} aria-hidden="true">
            <p className="opacity-30">Scroll to close</p>
            <svg className="mt-3 text-border" width="9" height="33" viewBox="0 0 9 33" fill="none">
              <path d="M4.5 0V32M0.5 28L4.5 32L8.5 28" stroke="currentColor" />
            </svg>
          </div>
          <div className={extendedCloseScroll ? "h-[140svh]" : "h-[80vh]"} aria-hidden="true" />
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default OverlayPage;
