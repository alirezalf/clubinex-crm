import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { useMutation } from "convex/react";
import { GripVertical, ListOrdered, Loader2, Lock } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ALL_NAV_ITEMS } from "@/layouts/navItems";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

/** Items that cannot be removed from the nav — they are core messaging features. */
const PROTECTED_ROUTES = ["/inbox", "/chat"];

function SortableItem({ item }: { item: { to: string; label: string } }) {
  const isProtected = PROTECTED_ROUTES.includes(item.to);
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.to, disabled: isProtected });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 1 : 0,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 p-3 dark:border-white/5 dark:bg-white/5"
    >
      <div className="flex flex-col">
        <div className="flex items-center gap-1.5">
          <span className="text-sm font-medium">{item.label}</span>
          {isProtected && (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-primary/10 px-1.5 py-0.5 text-[9px] font-medium text-primary">
              <Lock className="size-2.5" />
              پیام خصوصی
            </span>
          )}
        </div>
        <span className="text-[10px] text-muted-foreground" dir="ltr">
          {item.to}
        </span>
      </div>
      <div
        {...attributes}
        {...listeners}
        className={"cursor-grab touch-none p-2 text-muted-foreground hover:text-foreground active:cursor-grabbing" + (isProtected ? " opacity-30" : "")}
        title={isProtected ? "پیام‌های خصوصی قابل حذف نیستند" : undefined}
      >
        <GripVertical className="size-5" />
      </div>
    </div>
  );
}

export function NavOrderCard({
  settings,
}: {
  settings: Record<string, string> | undefined;
}) {
  const set = useMutation(api.settings.set);
  const [items, setItems] = useState<{ to: string; label: string }[]>([]);
  const [saving, setSaving] = useState(false);
  const [prevOrderStr, setPrevOrderStr] = useState<string | null>(null);

  const orderStr = settings?.navOrder ?? "";

  if (orderStr !== prevOrderStr) {
    setPrevOrderStr(orderStr);
    const orderArr = orderStr
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const getOrder = (to: string) => {
      const idx = orderArr.indexOf(to);
      return idx === -1 ? orderArr.length + 1000 : idx;
    };

    const sortedItems = [...ALL_NAV_ITEMS]
      .map((item: any) => ({ to: item.to, label: item.label }))
      .sort((a, b) => getOrder(a.to) - getOrder(b.to));

    setItems(sortedItems);
  }

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      setItems((items) => {
        const oldIndex = items.findIndex((i) => i.to === active.id);
        const newIndex = items.findIndex((i) => i.to === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const newOrder = items.map((i) => i.to).join(",");
      await set({ key: "navOrder", value: newOrder });
      toast.success("ترتیب منو ذخیره شد");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در ذخیره");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <h2 className="mb-2 flex items-center gap-2 text-xl font-bold">
        <ListOrdered className="size-5 text-primary" />
        ترتیب منوی سایدبار و تولبار
      </h2>
      <p className="mb-6 text-sm leading-relaxed text-muted-foreground max-w-xl">
        از قابلیت کشیدن و رها کردن (Drag & Drop) آیکون سمت چپ برای مرتب‌سازی
        صفحات استفاده کنید. این ترتیب در منوی کناری و نوار دسترسی سریع سراسر
        سیستم اعمال می‌شود.
      </p>

      <div className="mb-6 flex max-h-[500px] flex-col overflow-y-auto pr-2 rounded-xl border border-white/5 bg-background/30 p-2">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={items.map((i) => i.to)}
            strategy={verticalListSortingStrategy}
          >
            <div className="flex flex-col gap-2">
              {items.map((item) => (
                <SortableItem key={item.to} item={item} />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      </div>

      <div className="flex justify-end mt-8">
        <Button
          onClick={handleSave}
          disabled={saving}
          className="rounded-xl px-8 h-10 shadow-sm"
        >
          {saving && <Loader2 className="size-4 animate-spin me-2" />}
          ذخیره تغییرات
        </Button>
      </div>
    </div>
  );
}
