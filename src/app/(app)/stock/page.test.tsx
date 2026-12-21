import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { SessionProvider } from "@/lib/session";

import StockPage from "./page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}));

const product = {
  id: "1",
  sku: "OLI-10W40",
  name: "Oli Mesin",
  categoryId: "1",
  categoryName: "Oli",
  price: 55000,
  stock: 3,
  active: true,
  createdAt: "2026-01-01",
  updatedAt: "2026-01-01",
};

const admin = {
  id: "1",
  username: "admin",
  name: "Admin",
  role: "ADMIN",
};

const kasir = {
  id: "2",
  username: "kasir",
  name: "Kasir",
  role: "KASIR",
};

function mockApi(user = admin) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string) => {
      const url = String(input);
      const body = url.endsWith("/auth/me")
        ? user
        : url.endsWith("/products")
          ? [product]
          : [];
      return { ok: true, status: 200, json: async () => body };
    }),
  );
}

function renderPage() {
  return render(
    <SessionProvider>
      <StockPage />
    </SessionProvider>,
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

it("admin membuka form pergerakan stok lewat pop-up", async () => {
  mockApi();

  renderPage();

  expect(await screen.findByText("Oli Mesin")).toBeInTheDocument();
  expect(screen.queryByLabelText("Jumlah")).not.toBeInTheDocument();

  fireEvent.click(
    screen.getByRole("button", { name: "Catat pergerakan stok" }),
  );

  expect(await screen.findByLabelText("Jumlah")).toBeInTheDocument();
});

it("kasir tidak melihat tombol catat pergerakan stok", async () => {
  mockApi(kasir);

  renderPage();

  expect(await screen.findByText("Oli Mesin")).toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Catat pergerakan stok" }),
  ).not.toBeInTheDocument();
});
