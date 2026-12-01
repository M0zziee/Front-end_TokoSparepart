export type SessionUser = {
  id: string;
  username: string;
  name: string;
  role: "ADMIN" | "KASIR";
};

export type Category = {
  id: string;
  name: string;
  createdAt: string;
};

export type Product = {
  id: string;
  sku: string;
  name: string;
  categoryId: string | null;
  categoryName: string | null;
  price: number;
  stock: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

export type StockMovementType = "in" | "out" | "adjustment";

export type StockMovement = {
  id: string;
  productId: string;
  sku: string;
  productName: string;
  type: StockMovementType;
  qty: number;
  note: string | null;
  createdAt: string;
};

export type SaleItem = {
  id: string;
  saleId: string;
  productId: string;
  qty: number;
  price: number;
};

export type Sale = {
  id: string;
  total: number;
  paid: number;
  change: number;
  createdAt: string;
  items: SaleItem[];
};
