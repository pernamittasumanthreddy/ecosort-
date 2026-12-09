import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import App from "./App";

vi.mock("./services/api", async () => {
  const actual = await vi.importActual<typeof import("./services/api")>("./services/api");
  return {
    ...actual,
    categoriesApi: {
      list: vi.fn().mockResolvedValue({ data: [] }),
      recommendations: vi.fn().mockResolvedValue({ data: [] }),
    },
    analyticsApi: {
      publicImpact: vi.fn().mockResolvedValue({
        data: {
          total_classifications: 12,
          recyclable_items_identified: 9,
          organic_items_identified: 3,
          registered_users: 4,
          average_processing_ms: 42.5,
          category_distribution: [],
          model_available: true,
        },
      }),
      modelInfo: vi.fn().mockResolvedValue({ data: null }),
      userDashboard: vi.fn().mockResolvedValue({ data: null }),
    },
  };
});

describe("EcoSort App", () => {
  it("renders the landing page hero heading and primary actions", async () => {
    render(<App />);
    expect(await screen.findByText(/Small Actions\./i)).toBeInTheDocument();
    expect(screen.getByText(/Cleaner Tomorrow\./i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Start Sorting/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Explore How It Works/i })).toBeInTheDocument();
  });
});
