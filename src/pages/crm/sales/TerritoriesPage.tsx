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
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Loader2, Plus, Map, Trash2, Edit2, MapPin, List } from "lucide-react";

import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

// Fix for default marker icons in React-Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

// Mock coordinates for Iran provinces for demo purposes
const MOCK_COORDS: Record<string, [number, number]> = {
  تهران: [35.6892, 51.389],
  مشهد: [36.2972, 59.6067],
  اصفهان: [32.6539, 51.666],
  تبریز: [38.0792, 46.2919],
  شیراز: [29.5926, 52.5836],
  اهواز: [31.3183, 48.6706],
  کرج: [35.8327, 50.9915],
  قم: [34.6399, 50.8759],
};

function getRandomCoords(name: string): [number, number] {
  // Try to match a known city first
  for (const [city, coords] of Object.entries(MOCK_COORDS)) {
    if (name.includes(city)) return coords;
  }
  // Otherwise random near center of Iran
  return [
    32.4279 + (Math.random() - 0.5) * 10,
    53.688 + (Math.random() - 0.5) * 10,
  ];
}

export default function TerritoriesPage() {
  const territories = useQuery(api.advancedSales.getTerritories, {});
  const users = useQuery(api.users.listUsers, {});
  const saveTerritory = useMutation(api.advancedSales.saveTerritory);
  const deleteTerritory = useMutation(api.advancedSales.deleteTerritory);

  const [open, setOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"list" | "map">("list");
  const [formData, setFormData] = useState({
    id: undefined as any,
    name: "",
    description: "",
    managerId: "none",
  });

  if (territories === undefined || users === undefined) {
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
    if (!formData.name) return;

    try {
      await saveTerritory({
        id: formData.id,
        name: formData.name,
        description: formData.description,
        managerId: (formData.managerId !== "none"
          ? formData.managerId
          : undefined) as any,
      });
      toast.success(formData.id ? "منطقه بروز شد" : "منطقه جدید ایجاد شد");
      handleClose();
    } catch (err) {
      toast.error("خطا در ثبت منطقه");
    }
  };

  const handleDelete = async (id: any) => {
    if (confirm("آیا از حذف این منطقه اطمینان دارید؟")) {
      try {
        await deleteTerritory({ id });
        toast.success("حذف شد");
      } catch {
        toast.error("خطا در حذف");
      }
    }
  };

  const handleEdit = (t: any) => {
    setFormData({
      id: t._id,
      name: t.name,
      description: t.description || "",
      managerId: t.managerId || "none",
    });
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
    setFormData({
      id: undefined,
      name: "",
      description: "",
      managerId: "none",
    });
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              مناطق تحت پوشش (Territories)
            </h1>
            <p className="text-muted-foreground mt-1">
              مدیریت مناطق جغرافیایی و تیم‌های فروش مرتبط
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-lg p-1">
              <Button
                variant={viewMode === "list" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("list")}
                className="h-8 gap-2"
              >
                <List className="size-4" />
                لیست
              </Button>
              <Button
                variant={viewMode === "map" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("map")}
                className="h-8 gap-2"
              >
                <MapPin className="size-4" />
                نقشه
              </Button>
            </div>
            <Dialog
              open={open}
              onOpenChange={(val) => {
                if (!val) handleClose();
                else setOpen(true);
              }}
            >
              <DialogTrigger asChild>
                <Button className="gap-2 rounded-full h-10 px-4">
                  <Plus className="size-4" />
                  افزودن منطقه
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>
                    {formData.id ? "ویرایش منطقه" : "ثبت منطقه جدید"}
                  </DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                  <div className="space-y-2">
                    <Label>نام منطقه</Label>
                    <Input
                      required
                      value={formData.name}
                      placeholder="مثلا: تهران - شمال"
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>توضیحات</Label>
                    <Input
                      value={formData.description}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          description: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>مدیر منطقه (Territory Manager)</Label>
                    <Select
                      value={formData.managerId}
                      onValueChange={(val) =>
                        setFormData({ ...formData, managerId: val })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="انتخاب مدیر منطقه" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">بدون مدیر</SelectItem>
                        {users &&
                          users.map((u: any) => (
                            <SelectItem key={u._id} value={u._id}>
                              {u.name || u.email}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <Button type="submit" className="w-full">
                    ثبت
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {viewMode === "list" ? (
          <Card className="border-0 shadow-sm bg-white/50 dark:bg-white/5">
            <CardContent className="p-0">
              {territories.length === 0 ? (
                <div className="py-12 text-center flex flex-col items-center text-muted-foreground">
                  <Map className="size-12 mb-3 text-muted-foreground/50" />
                  هیچ منطقه‌ای تعریف نشده است.
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>نام منطقه</TableHead>
                      <TableHead>توضیحات</TableHead>
                      <TableHead>مدیر منطقه</TableHead>
                      <TableHead className="text-left">عملیات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {territories.map((t: any) => (
                      <TableRow key={t._id}>
                        <TableCell className="font-medium">{t.name}</TableCell>
                        <TableCell>{t.description || "-"}</TableCell>
                        <TableCell>
                          {t.managerName || (
                            <span className="text-muted-foreground text-xs">
                              تعیین نشده
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-left space-x-2 space-x-reverse">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEdit(t)}
                          >
                            <Edit2 className="size-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                            onClick={() => handleDelete(t._id)}
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        ) : (
          <Card className="border-0 shadow-sm overflow-hidden h-[600px]">
            <MapContainer
              center={[32.4279, 53.688]} // Center of Iran
              zoom={5}
              style={{ height: "100%", width: "100%", zIndex: 0 }}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              {territories.map((t: any) => (
                <Marker key={t._id} position={getRandomCoords(t.name)}>
                  <Popup>
                    <div className="text-right" dir="rtl">
                      <strong className="block mb-1">{t.name}</strong>
                      <p className="text-sm text-gray-600 mb-2">
                        {t.description}
                      </p>
                      <div className="text-xs">
                        مدیر: <strong>{t.managerName || "ندارد"}</strong>
                      </div>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
