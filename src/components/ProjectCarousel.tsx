import { useEffect, useRef } from "react";
import ProjectStrip from "@/components/ProjectStrip";
import { projects, getProjectThumbnail, type ProjectData } from "@/data/projects";

interface ProjectCarouselProps {
  hidden: boolean;
  onOpen: (project: ProjectData) => void;
  onIntent: () => void;
}

const step = 360 / projects.length;

export default function ProjectCarousel({ hidden, onOpen, onIntent }: ProjectCarouselProps) {
  const viewport = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const target = useRef(0);
  const rotation = useRef(0);
  const dragged = useRef(false);
  const hasEntered = useRef(false);
  const entrance = useRef<{ from: number; to: number; startedAt: number | null } | null>(null);

  useEffect(() => {
    const element = viewport.current;
    const rotor = ring.current;
    element?.toggleAttribute("inert", hidden);
    if (hidden) {
      entrance.current = null;
      target.current = rotation.current;
    }
    if (!element || !rotor || hidden) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!hasEntered.current) {
      hasEntered.current = true;
      const destination = Math.random() * 360;
      target.current = destination;
      rotation.current = reducedMotion.matches ? destination : destination - 90;
      entrance.current = reducedMotion.matches
        ? null
        : { from: rotation.current, to: destination, startedAt: null };
    }
    const stopEntrance = () => {
      if (!entrance.current) return;
      entrance.current = null;
      target.current = rotation.current;
    };
    let frame = 0;
    let previousTime = 0;
    const cards = Array.from(rotor.children) as HTMLElement[];
    let radiusX = 0;
    let radiusZ = 0;
    const inclination = 24 * Math.PI / 180;
    const render = () => {
      cards.forEach((card, index) => {
        const angle = (index * step + rotation.current) * Math.PI / 180;
        const x = Math.sin(angle) * radiusX;
        const depth = Math.cos(angle) * radiusZ;
        const y = depth * Math.sin(inclination);
        const z = depth * Math.cos(inclination) - radiusZ;
        // Face both halves of the inclined ring toward the visitor without mirroring photos.
        const wrapped = ((index * step + rotation.current) % 360 + 540) % 360 - 180;
        const yaw = Math.cos(angle) < 0 ? wrapped - Math.sign(wrapped) * 180 : wrapped;
        card.style.transform = `translate(-50%, -50%) translate3d(${x}px, ${y}px, ${z}px) rotateX(-24deg) rotateY(${yaw}deg)`;
      });
    };
    let pointer: {
      id: number;
      startX: number;
      startY: number;
      lastX: number;
      lastY: number;
      axis: "x" | "y" | null;
    } | null = null;

    const animate = (time: number) => {
      const elapsed = previousTime ? Math.min(time - previousTime, 64) : 16;
      previousTime = time;
      const arrival = entrance.current;
      let entering = false;
      if (arrival && !reducedMotion.matches) {
        arrival.startedAt ??= time;
        const progress = Math.min((time - arrival.startedAt) / 1600, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        rotation.current = arrival.from + (arrival.to - arrival.from) * eased;
        entering = progress < 1;
        if (!entering) entrance.current = null;
      } else {
        entrance.current = null;
        const difference = target.current - rotation.current;
        rotation.current += reducedMotion.matches ? difference : difference * (1 - Math.exp(-elapsed / 100));
      }
      render();
      if (entering || Math.abs(target.current - rotation.current) > 0.01) {
        frame = requestAnimationFrame(animate);
      } else {
        rotation.current = target.current;
        render();
        frame = 0;
        previousTime = 0;
      }
    };
    const update = () => {
      if (!frame) frame = requestAnimationFrame(animate);
    };
    const resize = () => {
      radiusX = element.clientWidth * 0.42;
      radiusZ = Math.min(element.clientWidth * 0.38, element.clientHeight * 0.46, 440);
      cards.forEach((card) => {
        const photo = card.querySelector<HTMLImageElement>(".project-strip__clear");
        const thickness = card.querySelector<HTMLElement>(".portfolio-carousel__thickness");
        if (!photo || !thickness) return;
        thickness.style.width = `${photo.clientWidth}px`;
        thickness.style.height = `${photo.clientHeight}px`;
      });
      render();
    };
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      stopEntrance();
      const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? element.clientHeight : 1;
      target.current -= Math.max(-240, Math.min(240, delta * unit)) * 0.12;
      update();
    };
    const down = (event: PointerEvent) => {
      if (event.button !== 0 || (event.target as HTMLElement).closest("header")) return;
      if (!event.isPrimary) return;
      stopEntrance();
      // Stop inertia so the pressed card stays under the pointer until the click.
      target.current = rotation.current;
      pointer = {
        id: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        lastX: event.clientX,
        lastY: event.clientY,
        axis: null,
      };
      dragged.current = false;
    };
    const move = (event: PointerEvent) => {
      if (!pointer || event.pointerId !== pointer.id) return;
      const dx = event.clientX - pointer.startX;
      const dy = event.clientY - pointer.startY;
      if (!pointer.axis && Math.hypot(dx, dy) > 6) {
        pointer.axis = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
        dragged.current = true;
        element.setPointerCapture(event.pointerId);
      }
      if (dragged.current) {
        const delta = pointer.axis === "x"
          ? event.clientX - pointer.lastX
          : event.clientY - pointer.lastY;
        target.current += delta * 0.22;
        update();
      }
      pointer.lastX = event.clientX;
      pointer.lastY = event.clientY;
    };
    const up = (event: PointerEvent) => {
      if (!pointer || event.pointerId !== pointer.id) return;
      if (element.hasPointerCapture(pointer.id)) element.releasePointerCapture(pointer.id);
      pointer = null;
    };
    const keyboard = (event: KeyboardEvent) => {
      dragged.current = false;
      if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      stopEntrance();
      if (event.key === "Home") target.current = 0;
      else if (event.key === "End") target.current = -(projects.length - 1) * step;
      else target.current += ["ArrowLeft", "ArrowUp"].includes(event.key) ? step : -step;
      update();
    };
    const focus = (event: FocusEvent) => {
      // Pointer focus must not move a card before its click is delivered.
      if (pointer) return;
      const card = (event.target as HTMLElement).closest<HTMLElement>("[data-carousel-index]");
      if (!card) return;
      stopEntrance();
      const angle = -Number(card.dataset.carouselIndex) * step;
      target.current = angle + Math.round((target.current - angle) / 360) * 360;
      update();
    };

    resize();
    update();
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    cards.forEach((card) => {
      const photo = card.querySelector(".project-strip__clear");
      if (photo) observer.observe(photo);
    });
    window.addEventListener("wheel", wheel, { passive: false });
    element.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    element.addEventListener("keydown", keyboard);
    element.addEventListener("focusin", focus);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("wheel", wheel);
      element.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      element.removeEventListener("keydown", keyboard);
      element.removeEventListener("focusin", focus);
    };
  }, [hidden]);

  return (
    <div
      ref={viewport}
      className={`portfolio-carousel ${hidden ? "portfolio-carousel--hidden" : ""}`}
      role="region"
      aria-roledescription="carousel"
      aria-label="Design projects"
      aria-hidden={hidden}
    >
      <svg width="0" height="0" aria-hidden="true" className="absolute pointer-events-none">
        <defs>
          <filter id="carousel-image-blur" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
            <feGaussianBlur stdDeviation="6" edgeMode="duplicate" />
            <feComponentTransfer>
              <feFuncA type="discrete" tableValues="1 1" />
            </feComponentTransfer>
          </filter>
        </defs>
      </svg>
      <div className="portfolio-carousel__scene">
        <div ref={ring} className="portfolio-carousel__ring">
          {projects.map((project, index) => (
            <div
              key={project.slug}
              data-carousel-index={index}
              className="portfolio-carousel__card"
            >
              <div className="portfolio-carousel__thickness" aria-hidden="true">
                <span className="portfolio-carousel__edge portfolio-carousel__edge--left" />
                <span className="portfolio-carousel__edge portfolio-carousel__edge--right" />
                <span className="portfolio-carousel__edge portfolio-carousel__edge--top" />
                <span className="portfolio-carousel__edge portfolio-carousel__edge--bottom" />
              </div>
              <ProjectStrip
                title={project.title}
                image={getProjectThumbnail(project.imageFolder)}
                priority={index === 0 || index === 1 || index === projects.length - 1}
                onClick={() => {
                  if (!dragged.current) onOpen(project);
                  dragged.current = false;
                }}
                onIntent={onIntent}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
