import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ErrorBoundary } from "./ErrorBoundary";

const BrokenComponent = () => {
  throw new Error("Simulated render crash");
};

describe("ErrorBoundary", () => {
  it("catches render errors and displays fallback UI", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <ErrorBoundary>
        <BrokenComponent />
      </ErrorBoundary>
    );
    expect(screen.getByText(/Something went wrong/i)).toBeInTheDocument();
    expect(screen.getByText(/Simulated render crash/i)).toBeInTheDocument();
    spy.mockRestore();
  });
});
