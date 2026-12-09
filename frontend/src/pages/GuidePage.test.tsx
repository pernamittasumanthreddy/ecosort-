import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../context/AuthContext";
import { GuidePage } from "./GuidePage";

vi.mock("../services/api", async () => {
  const actual = await vi.importActual<typeof import("../services/api")>("../services/api");
  return {
    ...actual,
    categoriesApi: {
      list: vi.fn().mockResolvedValue({ data: [] }),
      recommendations: vi.fn().mockResolvedValue({ data: [] }),
    },
  };
});

describe("GuidePage", () => {
  it("filters waste stream guides and resin codes by search query", () => {
    render(
      <AuthProvider>
        <MemoryRouter>
          <GuidePage />
        </MemoryRouter>
      </AuthProvider>
    );

    expect(screen.getByText(/Waste Segregation Guide/i)).toBeInTheDocument();
    expect(screen.getByText(/#1 PET/i)).toBeInTheDocument();

    const searchInput = screen.getByPlaceholderText(/Search items or resin code/i);
    fireEvent.change(searchInput, { target: { value: "Cardboard" } });

    expect(screen.getByText(/Corrugated cardboard shipping boxes/i)).toBeInTheDocument();
  });
});
