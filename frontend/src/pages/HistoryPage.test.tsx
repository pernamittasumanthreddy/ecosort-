import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../context/AuthContext";
import { ToastProvider } from "../context/ToastContext";
import { HistoryPage } from "./HistoryPage";

const mockList = vi.fn().mockResolvedValue({
  data: {
    count: 1,
    next: null,
    previous: null,
    results: [
      {
        id: 42,
        username: "alex_green",
        image: "",
        image_url: null,
        predicted_category: {
          id: 1,
          name: "Plastic",
          slug: "plastic",
          description: "PET & HDPE bottles",
          color_hex: "#2B6CB0",
          recyclable: true,
          image_url: "",
          display_order: 1,
        },
        predicted_label: "Plastic",
        confidence_score: 0.92,
        confidence_percentage: 92.0,
        top_predictions: [{ category: "Plastic", confidence: 0.92, percentage: 92.0 }],
        processing_time_ms: 41.2,
        model_version_name: "mobilenetv2-v1.0",
        capture_source: "upload",
        feedback_status: "unreviewed",
        recommendation: {
          id: 1,
          category_id: 1,
          category_name: "Plastic",
          category_slug: "plastic",
          summary: "Rinse and flatten PET bottles.",
          instructions: ["Rinse container lightly."],
          recycling_info: "Recycled into pellets.",
          safety_precautions: "No chemical jugs.",
          environmental_benefits: "Saves virgin resin.",
          composting_guide: "",
          updated_at: "2026-12-09T00:00:00Z",
        },
        created_at: "2026-12-09T10:00:00Z",
      },
    ],
  },
});

vi.mock("../services/api", async () => {
  const actual = await vi.importActual<typeof import("../services/api")>("../services/api");
  return {
    ...actual,
    historyApi: {
      ...actual.historyApi,
      list: (...args: unknown[]) => mockList(...args),
    },
  };
});

describe("HistoryPage", () => {
  it("renders stored records, opens modal details, and applies search filters", async () => {
    render(
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter>
            <HistoryPage />
          </MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    );

    expect(await screen.findByText("Plastic")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /View Details/i }));
    expect(await screen.findByText(/Classification Record #42/i)).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    fireEvent.change(screen.getByPlaceholderText(/Search category/i), {
      target: { value: "Plastic" },
    });
    await waitFor(() =>
      expect(mockList).toHaveBeenCalledWith(expect.objectContaining({ search: "Plastic" }))
    );
  });
});
