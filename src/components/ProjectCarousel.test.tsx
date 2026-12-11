import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ProjectCarousel from "./ProjectCarousel";

let time = 0;
let nextFrame = 0;
let frames: Map<number, FrameRequestCallback>;

function advance(duration: number) {
  act(() => {
    for (let elapsed = 0; elapsed < duration; elapsed += 16) {
      time += 16;
      const pending = [...frames.values()];
      frames.clear();
      pending.forEach((callback) => callback(time));
    }
  });
}

function touch(target: Element, type: string, x = 100) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: 100, button: 0 });
  Object.defineProperties(event, {
    pointerType: { value: "touch" },
    pointerId: { value: 1 },
    isPrimary: { value: true },
    timeStamp: { value: time },
  });
  const surface = target.matches("button") ? target.querySelector("img") ?? target : target;
  fireEvent(surface, event);
}

beforeEach(() => {
  time = 0;
  nextFrame = 0;
  frames = new Map();
  vi.spyOn(Math, "random").mockReturnValue(0.25);
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    frames.set(++nextFrame, callback);
    return nextFrame;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => frames.delete(id));
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(1000);
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(800);
  HTMLElement.prototype.setPointerCapture = vi.fn();
  HTMLElement.prototype.releasePointerCapture = vi.fn();
  HTMLElement.prototype.hasPointerCapture = vi.fn(() => false);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("carousel gestures", () => {
  it("does not open a project when touching empty space around its photo", () => {
    const onOpen = vi.fn();
    const { container } = render(<ProjectCarousel hidden={false} onOpen={onOpen} onIntent={() => {}} />);
    const emptyCard = container.querySelector(".portfolio-carousel__card")!;
    touch(emptyCard, "pointerdown");
    touch(emptyCard, "pointerup");
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("opens a project on the first touch release and ignores the compatibility click", () => {
    const onOpen = vi.fn();
    render(<ProjectCarousel hidden={false} onOpen={onOpen} onIntent={() => {}} />);
    const project = screen.getByRole("button", { name: "Open Peony project" });
    touch(project, "pointerdown");
    touch(project, "pointermove", 104);
    touch(project, "pointerup", 104);
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onOpen.mock.calls[0][0].slug).toBe("peony");
    fireEvent.click(project, { detail: 1 });
    expect(onOpen).toHaveBeenCalledTimes(1);
    // Keyboard activation still works after a touch.
    fireEvent.click(project, { detail: 0 });
    expect(onOpen).toHaveBeenCalledTimes(2);
  });

  it("coasts after a swipe without opening a project, and stops when pressed again", () => {
    const onOpen = vi.fn();
    const { container } = render(<ProjectCarousel hidden={false} onOpen={onOpen} onIntent={() => {}} />);
    const project = screen.getByRole("button", { name: "Open Alumine project" });
    const card = container.querySelector<HTMLElement>(".portfolio-carousel__card")!;
    touch(project, "pointerdown");
    advance(16);
    touch(project, "pointermove", 160);
    advance(16);
    touch(project, "pointerup", 160);
    const released = card.style.transform;
    advance(160);
    expect(card.style.transform).not.toBe(released);
    expect(onOpen).not.toHaveBeenCalled();
    touch(project, "pointerdown", 160);
    const stopped = card.style.transform;
    advance(160);
    expect(card.style.transform).toBe(stopped);
    touch(project, "pointercancel", 160);
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("turns in the reversed direction on arrival and then settles", () => {
    const { container } = render(<ProjectCarousel hidden={false} onOpen={() => {}} onIntent={() => {}} />);
    const card = container.querySelector<HTMLElement>(".portfolio-carousel__card")!;
    advance(100);
    const yaw = Number(card.style.transform.match(/rotateY\(([-\d.]+)deg\)/)![1]);
    expect(yaw).toBeLessThan(0);
    advance(1700);
    const arrived = card.style.transform;
    advance(500);
    expect(card.style.transform).toBe(arrived);
    expect(frames.size).toBe(0);
  });
});
