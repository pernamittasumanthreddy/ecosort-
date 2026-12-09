import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CompostRatioCalculator } from "./CompostRatioCalculator";

describe("CompostRatioCalculator", () => {
  it("shows balanced status initially and updates when green parts increase", () => {
    render(<CompostRatioCalculator />);
    expect(screen.getByText(/Balanced Compost Mix/i)).toBeInTheDocument();

    const greenSlider = screen.getByLabelText(/Green nitrogen parts/i);
    fireEvent.change(greenSlider, { target: { value: "8" } });
    expect(screen.getByText(/Too Nitrogen-Rich/i)).toBeInTheDocument();
  });
});
