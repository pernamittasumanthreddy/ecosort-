import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useDialogA11y } from "./useDialogA11y";

const TestDialog = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const ref = useDialogA11y(open, onClose);
  if (!open) return null;
  return (
    <div ref={ref} role="dialog" aria-modal="true" tabIndex={-1}>
      <button type="button">First</button>
      <button type="button" onClick={onClose}>
        Close
      </button>
    </div>
  );
};

describe("useDialogA11y", () => {
  it("calls onClose when Escape is pressed", () => {
    const onClose = vi.fn();
    render(<TestDialog open onClose={onClose} />);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
