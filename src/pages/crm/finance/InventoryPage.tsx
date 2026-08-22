import React, { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { AppShell } from "@/layouts/AppShell";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Loader2, PackageSearch, PackageCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function InventoryPage() {
  const inventory = useQuery(api.finance.getInventory, {});
  const updateStock = useMutation(api.finance.updateStock);

  const [open, setOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [stockVal, setStockVal] = useState("");

  if (inventory === undefined) {
    return (
      <AppShell>
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="size-8 animate-spin text-muted-foreground" />
        </div>
      </AppShell>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;

    try {
      const parsedStock = stockVal === "" ? undefined : Number(stockVal);
      await updateStock({
        id: selectedProduct._id,
        stock: parsedStock,
      });
      toast.success("موجودی کالا بروز شد");
      setOpen(false);
      setSelectedProduct(null);
    } catch (err) {
      toast.error("خطا در بروزرسانی موجودی");
    }
  };

  const handleEdit = (prod: any) => {
    setSelectedProduct(prod);
    setStockVal(prod.stock !== undefined ? String(prod.stock) : "");
    setOpen(true);
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              موجودی انبار (Inventory)
            </h1>
            <p className="text-muted-foreground mt-1">
              رهگیری و کنترل موجودی محصولات کاتالوگ
            </p>
          </div>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>بروزرسانی موجودی انبار</DialogTitle>
            </DialogHeader>
            {selectedProduct && (
              <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label>محصول</Label>
                  <Input disabled value={selectedProduct.name} />
                </div>
                <div className="space-y-2">
                  <Label>
                    تعداد موجودی (خالی بگذارید تا موجودی نامحدود/غیرقابل پیگیری
                    شود)
                  </Label>
                  <Input
                    type="number"
                    value={stockVal}
                    onChange={(e) => setStockVal(e.target.value)}
                    placeholder="مثلا: 15"
                  />
                </div>
                <Button type="submit" className="w-full">
                  بروزرسانی موجودی
                </Button>
              </form>
            )}
          </DialogContent>
        </Dialog>

        <Card>
          <CardContent className="p-0">
            {inventory.length === 0 ? (
              <div className="py-12 text-center flex flex-col items-center text-muted-foreground">
                <PackageSearch className="size-12 mb-3 text-muted-foreground/50" />
                هیچ محصولی در کاتالوگ یافت نشد.
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>نام محصول</TableHead>
                    <TableHead>دسته‌بندی</TableHead>
                    <TableHead>وضعیت انبار</TableHead>
                    <TableHead>تعداد موجود</TableHead>
                    <TableHead className="text-left">عملیات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {inventory.map((prod: any) => {
                    const isTracked = prod.stock !== undefined;
                    const isLow = isTracked && prod.stock <= 5;
                    const isOut = isTracked && prod.stock === 0;

                    return (
                      <TableRow key={prod._id}>
                        <TableCell className="font-medium">
                          {prod.name}
                        </TableCell>
                        <TableCell>{prod.category}</TableCell>
                        <TableCell>
                          {!isTracked ? (
                            <Badge
                              variant="outline"
                              className="text-muted-foreground"
                            >
                              نامحدود (سرویس/دیجیتال)
                            </Badge>
                          ) : isOut ? (
                            <Badge variant="destructive">ناموجود</Badge>
                          ) : isLow ? (
                            <Badge
                              variant="secondary"
                              className="bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400"
                            >
                              رو به اتمام
                            </Badge>
                          ) : (
                            <Badge
                              variant="default"
                              className="bg-emerald-500 hover:bg-emerald-600"
                            >
                              موجود
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="font-semibold">
                          {isTracked ? prod.stock : "-"}
                        </TableCell>
                        <TableCell className="text-left">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEdit(prod)}
                            className="gap-2"
                          >
                            <PackageCheck className="size-4" />
                            موجودی
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
