import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../context/AuthContext";
import { ToastProvider } from "../context/ToastContext";
import { DashboardPage } from "./DashboardPage";

const mockUserDashboard = vi.fn().mockResolvedValue({
  data: {
    date_range: "all",
    total_classifications: 7,
    plastic_count: 3,
    metal_count: 1,
    paper_count: 2,
    glass_count: 1,
    organic_count: 0,
    category_counts: {
      Plastic: 3,
      Metal: 1,
      Paper: 2,
      Glass: 1,
      "Organic Waste": 0,
    },
    category_distribution: [
      { category: "Plastic", slug: "plastic", count: 3, color_hex: "#2B6CB0", recyclable: true, percentage: 42.9 },
      { category: "Paper", slug: "paper", count: 2, color_hex: "#A67C52", recyclable: true, percentage: 28.6 },
    ],
    most_frequent_category: "Plastic",
    average_confidence: 91.4,
    trends: {
      daily: [{ date: "2026-12-09", count: 7 }],
      weekly: [{ week: "2026-12-07", count: 7 }],
      monthly: [{ month: "2026-12", count: 7 }],
    },
    recent_activity: [],
  },
});

vi.mock("../services/api", async () => {
  const actual = await vi.importActual<typeof import("../services/api")>("../services/api");
  return {
    ...actual,
    analyticsApi: {
      ...actual.analyticsApi,
      userDashboard: (...args: unknown[]) => mockUserDashboard(...args),
    },
  };
});

describe("DashboardPage", () => {
  it("loads user statistics and updates date range filter", async () => {
    render(
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter>
            <DashboardPage />
          </MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    );

    expect(await screen.findByText("Total Classified")).toBeInTheDocument();
    expect(screen.getByText("7")).toBeInTheDocument();
    expect(mockUserDashboard).toHaveBeenCalledWith("all");

    fireEvent.click(screen.getByRole("button", { name: "Today" }));
    await waitFor(() => expect(mockUserDashboard).toHaveBeenCalledWith("today"));
  });
});
