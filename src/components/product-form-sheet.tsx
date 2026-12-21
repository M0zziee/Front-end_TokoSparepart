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
import type { Category, Product } from "@/types";

function errorMessage(err: unknown, fallback: string): string {
  return err instanceof ApiError ? err.message : fallback;
}

type ProductFormSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: Product | null;
  categories: Category[];
  onSaved: () => Promise<void> | void;
};

export function ProductFormSheet({
  open,
  onOpenChange,
  product,
  categories,
  onSaved,
}: ProductFormSheetProps) {
  const isEdit = product !== null;
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    // Sinkronkan isi form saat pop-up dibuka; state hanya diubah di handler ini.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSku(product?.sku ?? "");
    setName(product?.name ?? "");
    setPrice(product ? String(product.price) : "");
    setCategoryId(product?.categoryId ?? null);
    setError(null);
  }, [open, product]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        sku,
        name,
        price: Number(price),
        categoryId,
      };
      if (product) {
        await api<Product>(`/products/${product.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
      } else {
        await api<Product>("/products", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }
      await onSaved();
      onOpenChange(false);
    } catch (err) {
      setError(errorMessage(err, "Gagal menyimpan produk"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{isEdit ? "Edit produk" : "Tambah produk"}</SheetTitle>
          <SheetDescription>
            {isEdit
              ? "Ubah data produk lalu simpan perubahan."
              : "Isi data produk baru lalu simpan."}
          </SheetDescription>
        </SheetHeader>
        <form className="px-4 pb-4" onSubmit={handleSubmit}>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="product-sku">SKU</FieldLabel>
              <Input
                id="product-sku"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="OLI-10W40"
                required
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="product-name">Nama</FieldLabel>
              <Input
                id="product-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Oli Mesin 10W-40"
                required
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="product-price">Harga (Rp)</FieldLabel>
              <Input
                id="product-price"
                type="number"
                min="0"
                step="1"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="product-category">Kategori</FieldLabel>
              <Select
                items={[
                  { value: null, label: "Tanpa kategori" },
                  ...categories.map((category) => ({
                    value: category.id,
                    label: category.name,
                  })),
                ]}
                value={categoryId}
                onValueChange={(value) => setCategoryId(value)}
              >
                <SelectTrigger id="product-category" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={null}>Tanpa kategori</SelectItem>
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            {error && <FieldError>{error}</FieldError>}
            <Button type="submit" disabled={saving}>
              {saving
                ? "Menyimpan..."
                : isEdit
                  ? "Simpan perubahan"
                  : "Simpan produk"}
            </Button>
          </FieldGroup>
        </form>
      </SheetContent>
    </Sheet>
  );
}
