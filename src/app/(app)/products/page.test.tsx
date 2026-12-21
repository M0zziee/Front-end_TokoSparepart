import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { SessionProvider } from "@/lib/session";

import ProductsPage from "./page";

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

const categories = [{ id: "1", name: "Oli", createdAt: "2026-01-01" }];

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

function mockApi(user = admin, products = [product]) {
  const fetchMock = vi.fn(
    async (input: string, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? "GET";
      let body: unknown = [];

      if (url.endsWith("/auth/me")) {
        body = user;
      } else if (url.endsWith("/products") && method === "GET") {
        body = products;
      } else if (url.endsWith("/categories")) {
        body = categories;
      } else if (url.endsWith("/products") && method === "POST") {
        body = product;
      } else if (url.endsWith("/products/1") && method === "PATCH") {
        body = product;
      } else if (url.endsWith("/stock/movements") && method === "POST") {
        body = {
          id: "1",
          productId: "1",
          sku: product.sku,
          productName: product.name,
          type: "in",
          qty: 5,
          note: null,
          createdAt: "2026-01-01",
        };
      }

      return { ok: true, status: 200, json: async () => body };
    },
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function renderPage() {
  return render(
    <SessionProvider>
      <ProductsPage />
    </SessionProvider>,
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

it("menampilkan produk dari API dengan harga rupiah", async () => {
  mockApi();

  renderPage();

  expect(await screen.findByText("Oli Mesin")).toBeInTheDocument();
  expect(screen.getByText(/55\.000/)).toBeInTheDocument();
});

it("tombol Tambah produk membuka pop-up form", async () => {
  mockApi();

  renderPage();

  expect(await screen.findByRole("button", { name: "Tambah produk" })).toBeInTheDocument();
  expect(screen.queryByLabelText("SKU")).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Tambah produk" }));

  expect(await screen.findByLabelText("SKU")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Simpan produk" })).toBeInTheDocument();
});

it("tombol Edit membuka pop-up dengan data produk terisi", async () => {
  const fetchMock = mockApi();

  renderPage();

  expect(await screen.findByText("Oli Mesin")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Edit" }));

  const nameInput = await screen.findByLabelText("Nama");
  expect(nameInput).toHaveValue("Oli Mesin");

  fireEvent.change(nameInput, { target: { value: "Oli Baru" } });
  fireEvent.click(screen.getByRole("button", { name: "Simpan perubahan" }));

  await waitFor(() => {
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/products/1",
      expect.objectContaining({ method: "PATCH" }),
    );
  });
});

it("tombol Ubah stok membuka pop-up pergerakan stok", async () => {
  const fetchMock = mockApi();

  renderPage();

  expect(await screen.findByText("Oli Mesin")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Ubah stok" }));

  const qtyInput = await screen.findByLabelText("Jumlah");
  fireEvent.change(qtyInput, { target: { value: "5" } });
  fireEvent.click(screen.getByRole("button", { name: "Simpan pergerakan" }));

  await waitFor(() => {
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/stock/movements",
      expect.objectContaining({ method: "POST" }),
    );
  });
});

it("kasir tidak melihat tombol tambah, edit, dan ubah stok", async () => {
  mockApi(kasir);

  renderPage();

  expect(await screen.findByText("Oli Mesin")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Tambah produk" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Edit" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Ubah stok" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Nonaktifkan" })).not.toBeInTheDocument();
});

it("menampilkan pesan kosong jika belum ada produk", async () => {
  mockApi(admin, []);

  renderPage();

  expect(await screen.findByText(/Belum ada produk/)).toBeInTheDocument();
});
