"use client";

import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { api, ApiError } from "@/lib/api";
import { useSession } from "@/lib/session";
import type { Product, StockMovement, StockMovementType } from "@/types";

const typeLabels: Record<StockMovementType, string> = {
  in: "Masuk",
  out: "Keluar",
  adjustment: "Koreksi",
};

function errorMessage(err: unknown, fallback: string): string {
  return err instanceof ApiError ? err.message : fallback;
}

function formatDate(value: string): string {
  return new Date(value).toLocaleString("id-ID", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

export default function StockPage() {
  const { user } = useSession();
  const isAdmin = user?.role === "ADMIN";

  const [products, setProducts] = useState<Product[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [filterProductId, setFilterProductId] = useState<string | null>(null);
  const [productId, setProductId] = useState<string | null>(null);
  const [type, setType] = useState<StockMovementType>("in");
  const [qty, setQty] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const query = filterProductId ? `?productId=${filterProductId}` : "";
      const [productList, movementList] = await Promise.all([
        api<Product[]>("/products"),
        api<StockMovement[]>(`/stock/movements${query}`),
      ]);
      setProducts(productList);
      setMovements(movementList);
      setError(null);
    } catch (err) {
      setError(errorMessage(err, "Gagal memuat data stok"));
    }
  }, [filterProductId]);

  useEffect(() => {
    // Data awal dari API; setState terjadi setelah await, bukan sinkron.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh().finally(() => setLoading(false));
  }, [refresh]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await api<StockMovement>("/stock/movements", {
        method: "POST",
        body: JSON.stringify({
          productId,
          type,
          qty: Number(qty),
          note: note.trim() || null,
        }),
      });
      setQty("");
      setNote("");
      await refresh();
    } catch (err) {
      setError(errorMessage(err, "Gagal mencatat pergerakan stok"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-4 px-4 lg:px-6">
      <div>
        <h1 className="text-2xl font-bold">Stok</h1>
        <p className="text-muted-foreground">
          Stok saat ini dihitung dari jumlah seluruh pergerakan.
        </p>
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      {isAdmin && (
        <Card>
          <CardHeader>
            <CardTitle>Catat pergerakan stok</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit}>
              <FieldGroup>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="movement-product">Produk</FieldLabel>
                    <Select
                      items={products.map((product) => ({
                        value: product.id,
                        label: `${product.sku} — ${product.name}`,
                      }))}
                      value={productId}
                      onValueChange={(value) => setProductId(value)}
                    >
                      <SelectTrigger id="movement-product" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {products.map((product) => (
                          <SelectItem key={product.id} value={product.id}>
                            {product.sku} — {product.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="movement-type">Jenis</FieldLabel>
                    <Select
                      items={[
                        { value: "in", label: "Masuk" },
                        { value: "out", label: "Keluar" },
                        { value: "adjustment", label: "Koreksi" },
                      ]}
                      value={type}
                      onValueChange={(value) =>
                        setType(value as StockMovementType)
                      }
                    >
                      <SelectTrigger id="movement-type" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="in">Masuk</SelectItem>
                        <SelectItem value="out">Keluar</SelectItem>
                        <SelectItem value="adjustment">Koreksi</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="movement-qty">Jumlah</FieldLabel>
                    <Input
                      id="movement-qty"
                      type="number"
                      step="1"
                      min={type === "adjustment" ? undefined : "1"}
                      value={qty}
                      onChange={(e) => setQty(e.target.value)}
                      required
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="movement-note">Catatan</FieldLabel>
                    <Input
                      id="movement-note"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Opsional"
                    />
                  </Field>
                  <div className="sm:col-span-2">
                    <Button
                      type="submit"
                      disabled={saving || !productId || qty === ""}
                    >
                      {saving ? "Menyimpan..." : "Simpan pergerakan"}
                    </Button>
                  </div>
                </div>
              </FieldGroup>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Stok produk</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-muted-foreground">Memuat stok...</p>
          ) : products.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Belum ada produk aktif.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>SKU</TableHead>
                  <TableHead>Nama</TableHead>
                  <TableHead className="text-right">Stok</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell className="font-mono text-xs">
                      {product.sku}
                    </TableCell>
                    <TableCell>{product.name}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {product.stock}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Riwayat pergerakan</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="max-w-sm">
            <Select
              items={[
                { value: null, label: "Semua produk" },
                ...products.map((product) => ({
                  value: product.id,
                  label: `${product.sku} — ${product.name}`,
                })),
              ]}
              value={filterProductId}
              onValueChange={(value) => setFilterProductId(value)}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={null}>Semua produk</SelectItem>
                {products.map((product) => (
                  <SelectItem key={product.id} value={product.id}>
                    {product.sku} — {product.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {movements.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Belum ada pergerakan stok.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Waktu</TableHead>
                  <TableHead>Produk</TableHead>
                  <TableHead>Jenis</TableHead>
                  <TableHead className="text-right">Jumlah</TableHead>
                  <TableHead>Catatan</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {movements.map((movement) => (
                  <TableRow key={movement.id}>
                    <TableCell className="tabular-nums">
                      {formatDate(movement.createdAt)}
                    </TableCell>
                    <TableCell>
                      <span className="font-mono text-xs">{movement.sku}</span>{" "}
                      {movement.productName}
                    </TableCell>
                    <TableCell>{typeLabels[movement.type]}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {movement.qty > 0 ? `+${movement.qty}` : movement.qty}
                    </TableCell>
                    <TableCell>
                      {movement.note ?? (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
