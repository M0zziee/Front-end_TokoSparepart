"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { api, ApiError } from "@/lib/api";
import type { Product, StockMovement, StockMovementType } from "@/types";

function errorMessage(err: unknown, fallback: string): string {
  return err instanceof ApiError ? err.message : fallback;
}

type StockMovementSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  products: Product[];
  initialProductId?: string | null;
  onSaved: () => Promise<void> | void;
};

export function StockMovementSheet({
  open,
  onOpenChange,
  products,
  initialProductId = null,
  onSaved,
}: StockMovementSheetProps) {
  const [productId, setProductId] = useState<string | null>(null);
  const [type, setType] = useState<StockMovementType>("in");
  const [qty, setQty] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    // Sinkronkan produk terpilih saat pop-up dibuka.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setProductId(initialProductId);
    setType("in");
    setQty("");
    setNote("");
    setError(null);
  }, [open, initialProductId]);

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
      await onSaved();
      onOpenChange(false);
    } catch (err) {
      setError(errorMessage(err, "Gagal mencatat pergerakan stok"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Catat pergerakan stok</SheetTitle>
          <SheetDescription>
            Catat stok masuk, keluar, atau koreksi. Stok dihitung dari
            pergerakan.
          </SheetDescription>
        </SheetHeader>
        <form className="px-4 pb-4" onSubmit={handleSubmit}>
          <FieldGroup>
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
            {error && <FieldError>{error}</FieldError>}
            <Button
              type="submit"
              disabled={saving || !productId || qty === ""}
            >
              {saving ? "Menyimpan..." : "Simpan pergerakan"}
            </Button>
          </FieldGroup>
        </form>
      </SheetContent>
    </Sheet>
  );
}
