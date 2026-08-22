/**
 * مدیریت کاربران و دسترسی‌ها
 */
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { AppShell } from "@/layouts/AppShell";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/hooks/use-auth";
import { useTablePagination, useTableSort } from "@/hooks/use-table";
import { SortableHeader } from "@/components/ui/SortableHeader";
import { TablePaginationBar } from "@/components/ui/TablePaginationBar";
import { formatDateTime } from "@/lib/format";
import { ROLE_LABELS, ROLE_STYLES } from "@/lib/roles";
import { useMutation, useQuery } from "convex/react";
import {
  Search,
  ShieldAlert,
  UserCog,
  UserPlus,
  Users,
  MoreVertical,
  Edit,
  KeyRound,
  Trash2,
  FolderOpen,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";

export default function UsersPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  if (!isAdmin) {
    return (
      <AppShell>
        <div className="glass mx-auto flex max-w-lg flex-col items-center rounded-3xl px-6 py-16 text-center">
          <ShieldAlert className="size-12 text-muted-foreground/50" />
          <h1 className="mt-4 text-xl font-extrabold">دسترسی محدود</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            این بخش مخصوص مدیر سیستم است.
          </p>
        </div>
      </AppShell>
    );
  }

  return <UsersConsole currentUserId={user?._id} />;
}

function UsersConsole({
  currentUserId,
}: {
  currentUserId: string | undefined;
}) {
  const raw = useQuery(api.users.listUsers);
  const territories = useQuery(api.advancedSales.getTerritories);
  const users = useMemo(() => raw ?? [], [raw]);

  const createUser = useMutation(api.users.adminCreateUser);
  const updateUser = useMutation(api.users.adminUpdateUser);
  const deleteUser = useMutation(api.users.adminDeleteUser);
  const resetPassword = useMutation(api.users.adminResetPassword);

  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");

  // Dialog States
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isPwdOpen, setIsPwdOpen] = useState(false);

  // Form State
  const [editingId, setEditingId] = useState<Id<"users"> | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    nationalCode: "",
    address: "",
    birthday: "",
    role: "user",
    territoryId: "none",
  });
  const [pwdForm, setPwdForm] = useState("");
  const [loading, setLoading] = useState(false);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (!term) return true;
      return [u.name, u.email, u.phone, u.nationalCode]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(term));
    });
  }, [users, q, roleFilter]);

  const { sorted, sortKey, sortDir, toggleSort } = useTableSort(filtered, {
    initialKey: "createdAt",
    initialDir: "desc",
  });
  const pageSize = 10;
  const pager = useTablePagination(sorted, pageSize);

  const handleOpenCreate = () => {
    setEditingId(null);
    setFormData({
      name: "",
      email: "",
      phone: "",
      nationalCode: "",
      address: "",
      birthday: "",
      role: "user",
      territoryId: "none",
    });
    setIsEditOpen(true);
  };

  const handleOpenEdit = (u: any) => {
    setEditingId(u._id);
    setFormData({
      name: u.name || "",
      email: u.email || "",
      phone: u.phone || "",
      nationalCode: u.nationalCode || "",
      address: u.address || "",
      birthday: u.birthday || "",
      role: u.role || "user",
      territoryId: u.territoryId || "none",
    });
    setIsEditOpen(true);
  };

  const handleOpenPwd = (id: Id<"users">) => {
    setEditingId(id);
    setPwdForm("");
    setIsPwdOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.email) {
      toast.error("نام و ایمیل الزامی است");
      return;
    }

    setLoading(true);
    try {
      const payload: any = {
        name: formData.name,
        email: formData.email,
        phone: formData.phone || undefined,
        nationalCode: formData.nationalCode || undefined,
        address: formData.address || undefined,
        birthday: formData.birthday.trim() || undefined,
        role: formData.role as any,
      };

      if (
        formData.role === "representative" &&
        formData.territoryId !== "none"
      ) {
        payload.territoryId = formData.territoryId as Id<"territories">;
      }

      if (editingId) {
        await updateUser({ id: editingId, ...payload });
        toast.success("پروفایل کاربر با موفقیت به‌روز شد");
      } else {
        await createUser(payload);
        toast.success("کاربر با موفقیت ایجاد شد");
      }
      setIsEditOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در انجام عملیات");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId || !pwdForm) return;

    setLoading(true);
    try {
      await resetPassword({ id: editingId, newPassword: pwdForm });
      toast.success("رمز عبور با موفقیت بازنشانی شد");
      setIsPwdOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در تغییر رمز");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (id: Id<"users">) => {
    toast("حذف حساب کاربری", {
      description:
        "آیا از حذف دائم این کاربر اطمینان دارید؟ اطلاعات مرتبط نیز ممکن است حذف شوند.",
      action: {
        label: "تایید و حذف",
        onClick: async () => {
          try {
            await deleteUser({ id });
            toast.success("کاربر حذف شد");
          } catch (err) {
            toast.error(
              err instanceof Error ? err.message : "خطا در حذف کاربر",
            );
          }
        },
      },
      cancel: { label: "انصراف", onClick: () => {} },
    });
  };

  const initials = (name: string | null, email: string | null) =>
    (name || email || "?")
      .split(" ")
      .map((p) => p[0])
      .slice(0, 2)
      .join("");

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            کاربران و اعضای سیستم
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            لیست جامع کاربران، مدیریت سطوح دسترسی و ویرایش پروفایل
          </p>
        </div>

        <Button
          onClick={handleOpenCreate}
          className="rounded-xl px-6 h-10 shadow-sm"
        >
          <UserPlus className="size-4 me-2" />
          ثبت کاربر جدید
        </Button>
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div className="relative min-w-[240px] flex-1 sm:max-w-xs">
          <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="جستجوی نام، کدملی، تلفن یا ایمیل…"
            className="h-11 rounded-xl bg-background/50 ps-9"
          />
        </div>
        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger className="h-11 w-44 rounded-xl bg-background/50">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">همه نقش‌ها</SelectItem>
            {Object.entries(ROLE_LABELS).map(([k, l]) => (
              <SelectItem key={k} value={k}>
                {l}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Badge
          variant="outline"
          className="h-11 gap-1.5 rounded-xl px-4 border-primary/20 bg-primary/5 text-primary"
        >
          <Users className="size-4" />
          {filtered.length} مورد
        </Badge>
      </div>

      {raw === undefined ? (
        <div className="h-40 animate-pulse rounded-3xl bg-card/40 border" />
      ) : (
        <div className="glass overflow-hidden rounded-3xl border bg-card/40 shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/20 text-xs font-bold text-muted-foreground">
                  <SortableHeader
                    label="کاربر"
                    active={sortKey === "name"}
                    dir={sortDir}
                    onClick={() => toggleSort("name")}
                  />
                  <SortableHeader
                    label="نقش سازمانی"
                    active={sortKey === "role"}
                    dir={sortDir}
                    onClick={() => toggleSort("role")}
                  />
                  <SortableHeader
                    label="مشخصات تماس"
                    active={sortKey === "phone"}
                    dir={sortDir}
                    onClick={() => toggleSort("phone")}
                  />
                  <SortableHeader
                    label="تاریخ عضویت"
                    className="hidden md:table-cell"
                    active={sortKey === "createdAt"}
                    dir={sortDir}
                    onClick={() => toggleSort("createdAt")}
                  />
                  <th className="px-5 py-4 text-center font-medium">عملیات</th>
                </tr>
              </thead>
              <tbody>
                {pager.pageItems.map((u) => (
                  <tr
                    key={u._id}
                    className="group border-b border-white/5 text-center transition-colors last:border-0 hover:bg-muted/20"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-center gap-3">
                        <Avatar className="size-10 shadow-sm">
                          <AvatarImage src={u.image ?? undefined} />
                          <AvatarFallback className="bg-primary/10 text-xs font-bold text-primary">
                            {initials(u.name, u.email)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-bold text-foreground">
                            {u.name || "بدون نام"}
                          </p>
                          <p
                            className="text-xs text-muted-foreground mt-0.5"
                            dir="ltr"
                          >
                            {u.email || "—"}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-center">
                      <Badge className={ROLE_STYLES[u.role] + " rounded-lg"}>
                        {ROLE_LABELS[u.role] ?? u.role}
                      </Badge>
                      {u.role === "representative" &&
                        u.territoryId &&
                        territories && (
                          <p className="text-[10px] text-muted-foreground mt-1.5 font-medium">
                            {territories.find((t) => t._id === u.territoryId)
                              ?.name || "منطقه نامشخص"}
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-muted-foreground">
                      <p className="text-xs" dir="ltr">
                        {u.phone || "بدون شماره"}
                      </p>
                      {u.nationalCode && (
                        <p className="text-[10px] mt-0.5">
                          کدملی: {u.nationalCode}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-4 text-xs text-muted-foreground hidden md:table-cell">
                      {formatDateTime(u.createdAt)}
                    </td>
                    <td className="px-5 py-4 text-center">
                      <DropdownMenu dir="rtl">
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="rounded-xl h-8 w-8"
                          >
                            <MoreVertical className="size-4 text-muted-foreground" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                          align="end"
                          className="w-48 rounded-xl"
                        >
                          <DropdownMenuItem asChild className="cursor-pointer">
                            <Link
                              to={`/admin/user/${u._id}`}
                              className="flex items-center gap-2"
                            >
                              <FolderOpen className="size-4 text-muted-foreground" />
                              مشاهده پرونده کامل
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => handleOpenEdit(u)}
                            className="cursor-pointer"
                          >
                            <Edit className="size-4 text-muted-foreground me-2" />
                            ویرایش مشخصات
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => handleOpenPwd(u._id)}
                            className="cursor-pointer"
                          >
                            <KeyRound className="size-4 text-muted-foreground me-2" />
                            تغییر رمز عبور
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => handleDelete(u._id)}
                            disabled={currentUserId === u._id}
                            className="cursor-pointer text-destructive focus:text-destructive"
                          >
                            <Trash2 className="size-4 me-2" />
                            حذف کاربر
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-12 text-muted-foreground">
              <UserCog className="size-10 opacity-20 mb-3" />
              <p className="text-sm">کاربری با این مشخصات یافت نشد.</p>
            </div>
          ) : (
            <TablePaginationBar
              page={pager.page}
              setPage={pager.setPage}
              totalPages={pager.totalPages}
              total={pager.total}
              from={pager.from}
              to={pager.to}
              pageSize={pageSize}
            />
          )}
        </div>
      )}

      {/* Edit / Create Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="sm:max-w-[500px] rounded-3xl">
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>
                {editingId ? "ویرایش کاربر" : "افزودن کاربر جدید"}
              </DialogTitle>
              <DialogDescription>
                اطلاعات حساب کاربری را دقیق وارد کنید.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>
                    نام و نام خانوادگی <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    className="rounded-xl bg-background/50 h-10"
                  />
                </div>
                <div className="space-y-2">
                  <Label>
                    ایمیل (شناسه) <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    type="email"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    dir="ltr"
                    className="rounded-xl bg-background/50 h-10 text-left"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>شماره موبایل</Label>
                  <Input
                    value={formData.phone}
                    onChange={(e) =>
                      setFormData({ ...formData, phone: e.target.value })
                    }
                    dir="ltr"
                    className="rounded-xl bg-background/50 h-10 text-left"
                  />
                </div>
                <div className="space-y-2">
                  <Label>کدملی</Label>
                  <Input
                    value={formData.nationalCode}
                    onChange={(e) =>
                      setFormData({ ...formData, nationalCode: e.target.value })
                    }
                    dir="ltr"
                    className="rounded-xl bg-background/50 h-10 text-left"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>تاریخ تولد (شمسی — قالب MM-DD)</Label>
                <Input
                  value={formData.birthday}
                  onChange={(e) =>
                    setFormData({ ...formData, birthday: e.target.value })
                  }
                  dir="ltr"
                  placeholder="مثلاً ۰۵-۱۴"
                  className="rounded-xl bg-background/50 h-10 text-left"
                />
                <p className="text-[11px] text-muted-foreground">
                  در روز تولد، رویداد «تبریک تولد» (در صورت فعال‌بودن قانون
                  نوتیفیکیشن) ارسال می‌شود.
                </p>
              </div>

              <div className="space-y-2">
                <Label>نقش سازمانی</Label>
                <Select
                  value={formData.role}
                  onValueChange={(v) => setFormData({ ...formData, role: v })}
                >
                  <SelectTrigger className="rounded-xl bg-background/50 h-10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(ROLE_LABELS).map(([k, l]) => (
                      <SelectItem key={k} value={k}>
                        {l}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {formData.role === "representative" && territories && (
                <div className="space-y-2">
                  <Label>منطقه تحت پوشش نمایندگی</Label>
                  <Select
                    value={formData.territoryId}
                    onValueChange={(v) =>
                      setFormData({ ...formData, territoryId: v })
                    }
                  >
                    <SelectTrigger className="rounded-xl bg-background/50 h-10">
                      <SelectValue placeholder="انتخاب منطقه" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">بدون تخصیص</SelectItem>
                      {territories.map((t) => (
                        <SelectItem key={t._id} value={t._id}>
                          {t.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="space-y-2">
                <Label>آدرس کامل</Label>
                <Input
                  value={formData.address}
                  onChange={(e) =>
                    setFormData({ ...formData, address: e.target.value })
                  }
                  className="rounded-xl bg-background/50 h-10"
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setIsEditOpen(false)}
                className="rounded-xl h-10"
              >
                انصراف
              </Button>
              <Button
                type="submit"
                disabled={loading}
                className="rounded-xl h-10 px-8"
              >
                {loading ? "در حال ذخیره..." : "ذخیره تغییرات"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Reset Password Dialog */}
      <Dialog open={isPwdOpen} onOpenChange={setIsPwdOpen}>
        <DialogContent className="sm:max-w-md rounded-3xl">
          <form onSubmit={handleResetPassword}>
            <DialogHeader>
              <DialogTitle>بازنشانی رمز عبور</DialogTitle>
              <DialogDescription>
                رمز عبور جدید برای کاربر تعیین کنید. این رمز باید حداقل ۸
                کاراکتر باشد.
              </DialogDescription>
            </DialogHeader>
            <div className="py-6">
              <div className="space-y-2">
                <Label>
                  رمز عبور جدید <span className="text-red-500">*</span>
                </Label>
                <Input
                  type="password"
                  value={pwdForm}
                  onChange={(e) => setPwdForm(e.target.value)}
                  dir="ltr"
                  placeholder="********"
                  className="rounded-xl bg-background/50 h-10 text-left"
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setIsPwdOpen(false)}
                className="rounded-xl h-10"
              >
                انصراف
              </Button>
              <Button
                type="submit"
                disabled={loading || pwdForm.length < 8}
                className="rounded-xl h-10 px-8"
              >
                {loading ? "در حال تغییر..." : "اعمال رمز عبور"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
