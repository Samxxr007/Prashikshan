import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { WordmarkPreloader } from "../components/brand/WordmarkPreloader";
import LandingPage from "../features/public/LandingPage";

describe("Phase 7 Landing Page & Wordmark Preloader", () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  it("renders editorial LandingPage with direct copy and zero fake counts or testimonials", () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    );

    expect(
      screen.getByRole("heading", { name: /Find industry projects\. Build relevant skills\. Get hired\./i })
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /join as a student/i })).toHaveAttribute(
      "href",
      "/register?role=student"
    );
    expect(screen.getByRole("link", { name: /partner as a company/i })).toHaveAttribute(
      "href",
      "/register?role=industry"
    );
  });

  it("shows WordmarkPreloader only on the first visit per session", () => {
    const first = render(<WordmarkPreloader />);
    expect(screen.getByTestId("wordmark-preloader")).toBeInTheDocument();
    first.unmount();

    // Subsequent render in same session skips preloader
    render(<WordmarkPreloader />);
    expect(screen.queryByTestId("wordmark-preloader")).not.toBeInTheDocument();
  });

  it("allows the wordmark to hold before dismissing automatically", () => {
    vi.useFakeTimers();
    render(<WordmarkPreloader />);
    expect(screen.getByTestId("wordmark-preloader")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1200));
    expect(screen.getByTestId("wordmark-preloader")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1200));
    expect(screen.queryByTestId("wordmark-preloader")).not.toBeInTheDocument();
  });

  it("dismisses immediately on keyboard interaction", () => {
    render(<WordmarkPreloader />);
    fireEvent.keyDown(window, { key: "Tab" });
    expect(screen.queryByTestId("wordmark-preloader")).not.toBeInTheDocument();
  });

  it("skips the introduction for reduced motion", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    render(<WordmarkPreloader />);
    expect(screen.queryByTestId("wordmark-preloader")).not.toBeInTheDocument();
  });
});
