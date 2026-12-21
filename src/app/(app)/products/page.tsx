"use client";

import { useCallback, useEffect, useState } from "react";

import { ProductFormSheet } from "@/components/product-form-sheet";
import { StockMovementSheet } from "@/components/stock-movement-sheet";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { api, ApiError } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import { useSession } from "@/lib/session";
import type { Category, Product } from "@/types";

function errorMessage(err: unknown, fallback: string): string {
  return err instanceof ApiError ? err.message : fallback;
}

export default function ProductsPage() {
  const { user } = useSession();
  const isAdmin = user?.role === "ADMIN";

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [stockOpen, setStockOpen] = useState(false);
  const [stockProductId, setStockProductId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [productList, categoryList] = await Promise.all([
        api<Product[]>("/products"),
        api<Category[]>("/categories"),
      ]);
      setProducts(productList);
      setCategories(categoryList);
      setError(null);
    } catch (err) {
      setError(errorMessage(err, "Gagal memuat produk"));
    }
  }, []);

  useEffect(() => {
    // Data awal dari API; setState terjadi setelah await, bukan sinkron.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh().finally(() => setLoading(false));
  }, [refresh]);

  function openCreate() {
    setEditingProduct(null);
    setFormOpen(true);
  }

  function openEdit(product: Product) {
    setEditingProduct(product);
    setFormOpen(true);
  }

  function openStock(product: Product) {
    setStockProductId(product.id);
    setStockOpen(true);
  }

  async function handleDeactivate(product: Product) {
    if (!window.confirm(`Nonaktifkan ${product.name}?`)) return;
    setError(null);
    try {
      await api(`/products/${product.id}`, { method: "DELETE" });
      await refresh();
    } catch (err) {
      setError(errorMessage(err, "Gagal menonaktifkan produk"));
    }
  }

  return (
    <div className="flex flex-col gap-4 px-4 lg:px-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Produk</h1>
          <p className="text-muted-foreground">
            Tambah produk dan kelola daftar produk aktif.
          </p>
        </div>
        {isAdmin && <Button onClick={openCreate}>Tambah produk</Button>}
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Daftar produk</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-muted-foreground">Memuat produk...</p>
          ) : products.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {isAdmin
                ? "Belum ada produk. Klik Tambah produk untuk menambah produk pertama."
                : "Belum ada produk."}
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>SKU</TableHead>
                  <TableHead>Nama</TableHead>
                  <TableHead>Kategori</TableHead>
                  <TableHead className="text-right">Stok</TableHead>
                  <TableHead className="text-right">Harga</TableHead>
                  {isAdmin && <TableHead className="text-right">Aksi</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell className="font-mono text-xs">
                      {product.sku}
                    </TableCell>
                    <TableCell>{product.name}</TableCell>
                    <TableCell>
                      {product.categoryName ?? (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {product.stock}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatRupiah(product.price)}
                    </TableCell>
                    {isAdmin && (
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openEdit(product)}
                          >
                            Edit
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openStock(product)}
                          >
                            Ubah stok
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => void handleDeactivate(product)}
                          >
                            Nonaktifkan
                          </Button>
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground">
        Produk nonaktif disembunyikan dari daftar. Riwayat stok dan penjualan
        tetap tersimpan.
      </p>

      {isAdmin && (
        <>
          <ProductFormSheet
            open={formOpen}
            onOpenChange={setFormOpen}
            product={editingProduct}
            categories={categories}
            onSaved={refresh}
          />
          <StockMovementSheet
            open={stockOpen}
            onOpenChange={setStockOpen}
            products={products}
            initialProductId={stockProductId}
            onSaved={refresh}
          />
        </>
      )}
    </div>
  );
}
