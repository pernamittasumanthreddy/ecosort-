import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../context/AuthContext";
import { WasteClassifierWidget } from "./WasteClassifierWidget";

const mockClassifyImage = vi.fn();

vi.mock("../services/api", async () => {
  const actual = await vi.importActual<typeof import("../services/api")>("../services/api");
  return {
    ...actual,
    classifyApi: {
      ...actual.classifyApi,
      classifyImage: (...args: unknown[]) => mockClassifyImage(...args),
    },
  };
});

describe("WasteClassifierWidget", () => {
  it("rejects unsupported file formats before calling API", () => {
    const { container } = render(
      <AuthProvider>
        <MemoryRouter>
          <WasteClassifierWidget />
        </MemoryRouter>
      </AuthProvider>
    );

    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    const badFile = new File(["plain text"], "notes.txt", { type: "text/plain" });
    fireEvent.change(fileInput, { target: { files: [badFile] } });

    expect(screen.getByText(/Unsupported file type/i)).toBeInTheDocument();
    expect(mockClassifyImage).not.toHaveBeenCalled();
  });

  it("shows explicit model unavailable banner on 503 error", async () => {
    Object.defineProperty(URL, "createObjectURL", {
      writable: true,
      value: vi.fn(() => "blob:mock-preview"),
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      writable: true,
      value: vi.fn(),
    });

    mockClassifyImage.mockRejectedValueOnce({
      response: {
        status: 503,
        data: { code: "model_unavailable", reason: "Weights not loaded." },
      },
    });

    const { container } = render(
      <AuthProvider>
        <MemoryRouter>
          <WasteClassifierWidget />
        </MemoryRouter>
      </AuthProvider>
    );

    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    const jpgFile = new File(["fake-bytes"], "bottle.jpg", { type: "image/jpeg" });
    fireEvent.change(fileInput, { target: { files: [jpgFile] } });

    fireEvent.click(screen.getByRole("button", { name: /Identify Waste/i }));
    expect(await screen.findByText(/Classification Model Unavailable/i)).toBeInTheDocument();
  });

  it("renders camera unsupported notice cleanly when mediaDevices is missing", () => {
    render(
      <AuthProvider>
        <MemoryRouter>
          <WasteClassifierWidget />
        </MemoryRouter>
      </AuthProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: /Use Camera/i }));
    fireEvent.click(screen.getByRole("button", { name: /Allow & Open Camera/i }));
    expect(screen.getByText(/Camera unavailable/i)).toBeInTheDocument();
  });
});
