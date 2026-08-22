import { api } from "@/convex/_generated/api";
import { AppShell } from "@/layouts/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { departmentCls, departmentLabel, DEPARTMENTS } from "@/lib/departments";
import { relativeDay } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useQuery } from "convex/react";
import {
  ChevronDown,
  ChevronUp,
  Headset,
  MessageCircle,
  Search,
  Sparkles,
  UserRound,
} from "lucide-react";
import { useState, useMemo, Fragment } from "react";
import { Link } from "react-router";
import { STATUS_LABEL } from "../SupportQueue";
import { FaqManager } from "./FaqManager";
import { SupportThread } from "./SupportThread";

type SortField = "date" | "status" | "department" | "name";

export function QueueConsole() {
  const raw = useQuery(api.support.listQueue);

  const [tab, setTab] = useState<"queue" | "faqs">("queue");
  const [deptFilter, setDeptFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortField, setSortField] = useState<SortField>("date");
  const [sortDesc, setSortDesc] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const filteredAndSorted = useMemo(() => {
    const conversations = raw ?? [];
    const result = conversations.filter((c) => {
      if (deptFilter !== "all" && c.department !== deptFilter) return false;
      if (statusFilter !== "all" && c.status !== statusFilter) return false;

      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchesName = c.customerName.toLowerCase().includes(q);
        const matchesPhone = c.customerPhone?.toLowerCase().includes(q);
        const matchesEmail = c.customerEmail?.toLowerCase().includes(q);
        return matchesName || matchesPhone || matchesEmail;
      }
      return true;
    });

    result.sort((a, b) => {
      let comparison = 0;
      if (sortField === "date") {
        comparison = a.lastMessageAt - b.lastMessageAt;
      } else if (sortField === "status") {
        comparison = a.status.localeCompare(b.status);
      } else if (sortField === "department") {
        comparison = a.department.localeCompare(b.department);
      } else if (sortField === "name") {
        comparison = a.customerName.localeCompare(b.customerName);
      }
      return sortDesc ? -comparison : comparison;
    });

    return result;
  }, [raw, deptFilter, statusFilter, searchQuery, sortField, sortDesc]);

  const totalPages = Math.ceil(filteredAndSorted.length / itemsPerPage);
  const paginated = filteredAndSorted.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  );

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDesc(!sortDesc);
    } else {
      setSortField(field);
      setSortDesc(true);
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  return (
    <AppShell>
      <div className="mb-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-primary">پشتیبانی</p>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight">
              مرکز پشتیبانی
            </h1>
            <p className="mt-2 text-muted-foreground">
              گفتگوهای زنده مشتریان و دانشنامه پاسخ سریع (سوالات متداول)
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-full border border-white/60 bg-white/50 p-1 dark:border-white/10 dark:bg-white/5">
            <button
              onClick={() => setTab("queue")}
              className={cn(
                "flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-colors",
                tab === "queue"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Headset className="size-4" />
              صف گفتگوها
            </button>
            <button
              onClick={() => setTab("faqs")}
              className={cn(
                "flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-colors",
                tab === "faqs"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Sparkles className="size-4" />
              پاسخ سریع (سوالات متداول)
            </button>
          </div>
        </div>

        {tab === "queue" && (
          <div className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl border border-white/60 bg-white/50 p-4 dark:border-white/10 dark:bg-white/5">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="جستجو بر اساس نام، موبایل یا ایمیل..."
                className="rounded-full bg-white/70 pl-3 pr-9 dark:bg-black/20"
              />
            </div>
            <Select value={deptFilter} onValueChange={setDeptFilter}>
              <SelectTrigger className="h-10 w-44 rounded-full bg-white/70 dark:bg-black/20">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">همه دپارتمان‌ها</SelectItem>
                {DEPARTMENTS.map((d) => (
                  <SelectItem key={d.key} value={d.key}>
                    {d.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-10 w-36 rounded-full bg-white/70 dark:bg-black/20">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">همه وضعیت‌ها</SelectItem>
                <SelectItem value="open">در صف</SelectItem>
                <SelectItem value="claimed">در حال پاسخ</SelectItem>
                <SelectItem value="closed">بسته‌شده</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      {tab === "faqs" ? (
        <FaqManager />
      ) : raw === undefined ? (
        <div className="h-40 animate-pulse rounded-2xl bg-white/60" />
      ) : (
        <div className="rounded-3xl border border-white/60 bg-white/40 shadow-sm overflow-hidden dark:border-white/10 dark:bg-white/5">
          <Table>
            <TableHeader className="bg-white/50 dark:bg-white/5">
              <TableRow className="border-white/60 dark:border-white/10 hover:bg-transparent">
                <TableHead className="w-12 text-center text-xs font-semibold">
                  ردیف
                </TableHead>
                <TableHead
                  className="cursor-pointer text-xs font-semibold hover:text-primary"
                  onClick={() => handleSort("name")}
                >
                  <div className="flex items-center gap-1">
                    نام مشتری / موبایل
                    {sortField === "name" &&
                      (sortDesc ? (
                        <ChevronDown className="size-3" />
                      ) : (
                        <ChevronUp className="size-3" />
                      ))}
                  </div>
                </TableHead>
                <TableHead
                  className="cursor-pointer text-xs font-semibold hover:text-primary"
                  onClick={() => handleSort("department")}
                >
                  <div className="flex items-center gap-1">
                    دپارتمان
                    {sortField === "department" &&
                      (sortDesc ? (
                        <ChevronDown className="size-3" />
                      ) : (
                        <ChevronUp className="size-3" />
                      ))}
                  </div>
                </TableHead>
                <TableHead
                  className="cursor-pointer text-xs font-semibold hover:text-primary"
                  onClick={() => handleSort("status")}
                >
                  <div className="flex items-center gap-1">
                    وضعیت
                    {sortField === "status" &&
                      (sortDesc ? (
                        <ChevronDown className="size-3" />
                      ) : (
                        <ChevronUp className="size-3" />
                      ))}
                  </div>
                </TableHead>
                <TableHead
                  className="cursor-pointer text-xs font-semibold hover:text-primary"
                  onClick={() => handleSort("date")}
                >
                  <div className="flex items-center gap-1">
                    آخرین پیام
                    {sortField === "date" &&
                      (sortDesc ? (
                        <ChevronDown className="size-3" />
                      ) : (
                        <ChevronUp className="size-3" />
                      ))}
                  </div>
                </TableHead>
                <TableHead className="text-left text-xs font-semibold">
                  عملیات
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginated.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="h-32 text-center text-muted-foreground"
                  >
                    هیچ موردی با این فیلترها یافت نشد.
                  </TableCell>
                </TableRow>
              ) : (
                paginated.map((c, idx) => {
                  const isExpanded = expandedId === c._id;
                  const rowNumber = (currentPage - 1) * itemsPerPage + idx + 1;
                  return (
                    <Fragment key={c._id}>
                      <TableRow
                        className={cn(
                          "border-white/60 transition-colors hover:bg-white/60 dark:border-white/10 dark:hover:bg-white/10 cursor-pointer",
                          isExpanded && "bg-white/60 dark:bg-white/10",
                        )}
                        onClick={() => toggleExpand(c._id)}
                      >
                        <TableCell className="text-center font-medium text-muted-foreground">
                          {rowNumber}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="relative flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 font-bold text-primary">
                              {c.customerName[0] ?? "؟"}
                              {c.unreadByAdmins && (
                                <span className="absolute right-0 top-0 size-2.5 rounded-full border-2 border-white bg-destructive dark:border-slate-900" />
                              )}
                            </div>
                            <div className="flex flex-col">
                              <span className="font-semibold">
                                {c.customerName}
                              </span>
                              <span
                                className="text-[11px] text-muted-foreground"
                                dir="ltr"
                              >
                                {c.customerPhone ||
                                  c.customerEmail ||
                                  "بدون اطلاعات"}
                              </span>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge className={departmentCls(c.department)}>
                            {departmentLabel(c.department)}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="font-normal">
                            {STATUS_LABEL[c.status] ?? c.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col max-w-[200px]">
                            <span className="truncate text-sm text-foreground/80">
                              {c.lastMessage || "بدون پیام"}
                            </span>
                            <span className="text-[10px] text-muted-foreground">
                              {relativeDay(c.lastMessageAt)}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-left">
                          <div
                            className="flex items-center justify-end gap-1"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-8 rounded-full text-muted-foreground hover:text-foreground"
                              asChild
                            >
                              <Link to={`/admin/user/${c.customerId}`}>
                                <UserRound className="size-4" />
                              </Link>
                            </Button>
                            <Button
                              variant={isExpanded ? "default" : "ghost"}
                              size="icon"
                              className="size-8 rounded-full"
                              onClick={() => toggleExpand(c._id)}
                            >
                              {isExpanded ? (
                                <ChevronUp className="size-4" />
                              ) : (
                                <MessageCircle className="size-4" />
                              )}
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                      {isExpanded && (
                        <TableRow className="bg-black/5 dark:bg-black/20 hover:bg-black/5 border-white/60 dark:border-white/10">
                          <TableCell colSpan={6} className="p-4">
                            <SupportThread
                              conversationId={c._id}
                              customerName={c.customerName}
                              customerEmail={c.customerEmail}
                              customerPhone={c.customerPhone}
                              customerId={c.customerId}
                              department={c.department}
                              status={c.status}
                              assigneeName={c.assigneeName}
                              onClose={() => setExpandedId(null)}
                            />
                          </TableCell>
                        </TableRow>
                      )}
                    </Fragment>
                  );
                })
              )}
            </TableBody>
          </Table>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-white/60 p-4 dark:border-white/10 bg-white/20 dark:bg-white/5">
              <span className="text-xs text-muted-foreground">
                نمایش {paginated.length} از {filteredAndSorted.length} مورد
              </span>
              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }).map((_, i) => (
                  <Button
                    key={i}
                    variant={currentPage === i + 1 ? "default" : "ghost"}
                    size="sm"
                    className="size-7 p-0 rounded-md text-xs font-medium"
                    onClick={() => setCurrentPage(i + 1)}
                  >
                    {i + 1}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
