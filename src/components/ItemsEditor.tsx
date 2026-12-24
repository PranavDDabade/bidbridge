"use client";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Item = { name: string; quantity: number | null; unit: string | null };

export function ItemsEditor({
  items,
  onChange,
  onRemove,
  onAdd,
  flagQuantity = false,
}: {
  items: { name: string; quantity: number | null; unit?: string | null }[];
  onChange: (index: number, patch: Partial<Item>) => void;
  onRemove: (index: number) => void;
  onAdd: () => void;
  flagQuantity?: boolean;
}) {
  return (
    <div className="space-y-4">
      {items.map((item, i) => (
        <div
          key={i}
          className="grid grid-cols-[1fr_1fr_auto] items-end gap-2 border-b pb-4 last-of-type:border-b-0 last-of-type:pb-0 sm:grid-cols-[minmax(0,1fr)_7rem_8rem_auto] sm:border-b-0 sm:pb-0"
        >
          <div className="col-span-3 space-y-1.5 sm:col-span-1">
            <Label htmlFor={`item-${i}`}>Item</Label>
            <Input
              id={`item-${i}`}
              value={item.name}
              onChange={(e) => onChange(i, { name: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`quantity-${i}`}>Quantity</Label>
            <Input
              id={`quantity-${i}`}
              type="number"
              min={1}
              className={
                flagQuantity && !item.quantity
                  ? "border-red-500 font-mono focus-visible:ring-red-500"
                  : "font-mono"
              }
              value={item.quantity ?? ""}
              onChange={(e) =>
                onChange(i, {
                  quantity: e.target.value === "" ? null : Number(e.target.value),
                })
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`unit-${i}`}>Unit</Label>
            <Input
              id={`unit-${i}`}
              value={item.unit ?? ""}
              placeholder="bags, pcs, kg"
              onChange={(e) => onChange(i, { unit: e.target.value })}
            />
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-10"
            aria-label={`Remove ${item.name || "item"}`}
            disabled={items.length === 1}
            onClick={() => onRemove(i)}
          >
            <Trash2 />
          </Button>
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" onClick={onAdd}>
        <Plus /> Add item
      </Button>
    </div>
  );
}
