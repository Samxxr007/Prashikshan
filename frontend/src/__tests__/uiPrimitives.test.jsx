import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  Button,
  ConfirmDialog,
  Dialog,
  EmptyState,
  Input,
  Pagination,
  StatusPill,
  Table,
  TableBody,
  TableHead,
  TableRegion,
  TableRow,
  Td,
  Th,
  ToastProvider,
  useToast,
} from "../components/ui";

afterEach(() => {
  cleanup();
});

describe("Civic Ledger UI primitives", () => {
  it("Button handles variants, disabled, and loading aria-busy state", () => {
    const onClick = vi.fn();
    render(
      <div>
        <Button variant="primary" onClick={onClick}>
          Save
        </Button>
        <Button variant="danger" loading>
          Deleting
        </Button>
      </div>
    );

    const saveBtn = screen.getByRole("button", { name: "Save" });
    fireEvent.click(saveBtn);
    expect(onClick).toHaveBeenCalledTimes(1);

    const loadingBtn = screen.getByRole("button", { name: "Deleting" });
    expect(loadingBtn).toBeDisabled();
    expect(loadingBtn).toHaveAttribute("aria-busy", "true");
  });

  it("Input wires label, helperText, and error with aria-invalid and aria-describedby", () => {
    render(
      <Input
        label="College Name"
        helperText="Enter full institution name"
        error="College name is required"
      />
    );

    const input = screen.getByLabelText("College Name");
    expect(input).toHaveAttribute("aria-invalid", "true");
    const describedBy = input.getAttribute("aria-describedby");
    expect(describedBy).toBeTruthy();
    expect(screen.getByRole("alert")).toHaveTextContent("College name is required");
    expect(screen.getByText("Enter full institution name")).toBeInTheDocument();
  });

  it("StatusPill renders semantic labels for domain statuses", () => {
    render(
      <div>
        <StatusPill status="platform_assessed" />
        <StatusPill status="unverified_legacy" />
        <StatusPill status="Shortlisted" />
        <StatusPill status="published" />
      </div>
    );

    expect(screen.getByText("Platform assessed")).toBeInTheDocument();
    expect(screen.getByText("Legacy unverified")).toBeInTheDocument();
    expect(screen.getByText("Shortlisted")).toBeInTheDocument();
    expect(screen.getByText("Published")).toBeInTheDocument();
  });

  it("Dialog and ConfirmDialog open natively and fire close/confirm callbacks", () => {
    const showModalSpy = vi.fn(function () {
      this.setAttribute("open", "");
    });
    const closeSpy = vi.fn(function () {
      this.removeAttribute("open");
    });

    HTMLDialogElement.prototype.showModal = showModalSpy;
    HTMLDialogElement.prototype.close = closeSpy;

    const onClose = vi.fn();
    const onConfirm = vi.fn();

    const { rerender } = render(
      <Dialog open={true} onClose={onClose} title="Inspect Application">
        <p>Application details</p>
      </Dialog>
    );

    expect(showModalSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Inspect Application")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Close dialog" }));
    expect(onClose).toHaveBeenCalledTimes(1);

    rerender(
      <ConfirmDialog
        open={true}
        onClose={onClose}
        onConfirm={onConfirm}
        title="Withdraw application?"
        description="Withdrawing cannot be undone."
        confirmLabel="Withdraw"
        tone="danger"
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Withdraw" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("Table renders semantic caption, column headers, and data-label attributes", () => {
    render(
      <TableRegion labelledBy="tbl-heading">
        <h2 id="tbl-heading">Applicants</h2>
        <Table caption="Applicant review table">
          <TableHead>
            <TableRow>
              <Th>Candidate</Th>
              <Th>Match</Th>
            </TableRow>
          </TableHead>
          <TableBody>
            <TableRow>
              <Th scope="row">Aarav Kulkarni</Th>
              <Td label="Match" numeric>
                86%
              </Td>
            </TableRow>
          </TableBody>
        </Table>
      </TableRegion>
    );

    expect(screen.getByText("Applicant review table")).toBeInTheDocument();
    const cell = screen.getByText("86%");
    expect(cell).toHaveAttribute("data-label", "Match");
    expect(cell).toHaveClass("tabular-nums");
  });

  it("Pagination navigates pages and disables bounds", () => {
    const onPageChange = vi.fn();
    render(
      <Pagination
        page={1}
        totalPages={3}
        totalItems={28}
        onPageChange={onPageChange}
      />
    );

    expect(screen.getByRole("button", { name: "Previous page" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Next page" }));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it("EmptyState displays title, description, and action", () => {
    render(
      <EmptyState
        title="No applications yet"
        description="Browse published opportunities to submit your first application."
        action={<Button>Explore roles</Button>}
      />
    );

    expect(screen.getByText("No applications yet")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Browse published opportunities to submit your first application."
      )
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Explore roles" })
    ).toBeInTheDocument();
  });

  it("ToastProvider adds and dismisses polite live-region notifications", () => {
    function Trigger() {
      const { addToast } = useToast();
      return (
        <Button
          onClick={() =>
            addToast({
              title: "Profile saved",
              description: "Your profile changes are stored.",
              tone: "success",
              durationMs: 0,
            })
          }
        >
          Notify
        </Button>
      );
    }

    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: "Notify" }));
    expect(screen.getByText("Profile saved")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Dismiss notification" })
    );
    expect(screen.queryByText("Profile saved")).not.toBeInTheDocument();
  });
});
