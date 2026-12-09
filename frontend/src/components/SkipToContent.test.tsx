import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SkipToContent } from "./SkipToContent";

describe("SkipToContent", () => {
  it("renders skip link targeting main-content landmark", () => {
    render(<SkipToContent />);
    const link = screen.getByRole("link", { name: /Skip to main content/i });
    expect(link).toHaveAttribute("href", "#main-content");
  });
});
