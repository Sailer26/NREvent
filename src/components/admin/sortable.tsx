"use client";

import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useId, useState } from "react";

/**
 * Elenco riordinabile trascinando la maniglia ⋮⋮ (mouse, dito o tastiera: spazio, frecce, spazio).
 * L'ordine nuovo si vede subito; `onReorder` lo salva e la pagina si aggiorna.
 */
export function SortableList<T>({
  items,
  getId,
  disabled,
  onReorder,
  render,
}: {
  items: T[];
  getId: (item: T) => string;
  disabled?: boolean;
  onReorder: (ids: string[]) => void;
  render: (item: T, handle: React.ReactNode) => React.ReactNode;
}) {
  const ids = items.map(getId);
  const sig = ids.join("|");
  // Ordine mostrato: quello dei dati, finché l'utente non trascina; si riallinea quando arrivano dati nuovi.
  const [state, setState] = useState({ sig, order: ids });
  if (state.sig !== sig) setState({ sig, order: ids });
  const byId = new Map(items.map((i) => [getId(i), i]));
  const order = state.order.filter((id) => byId.has(id));

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const dndId = useId();

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const next = arrayMove(order, order.indexOf(String(active.id)), order.indexOf(String(over.id)));
    setState({ sig, order: next });
    onReorder(next);
  };

  if (disabled) return <>{order.map((id) => <div key={id}>{render(byId.get(id)!, null)}</div>)}</>;
  return (
    <DndContext id={dndId} sensors={sensors} collisionDetection={closestCenter} modifiers={[restrictToVerticalAxis]} onDragEnd={onDragEnd}>
      <SortableContext items={order} strategy={verticalListSortingStrategy}>
        {order.map((id) => (
          <SortableItem key={id} id={id}>
            {(handle) => render(byId.get(id)!, handle)}
          </SortableItem>
        ))}
      </SortableContext>
    </DndContext>
  );
}

function SortableItem({ id, children }: { id: string; children: (handle: React.ReactNode) => React.ReactNode }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id });
  const handle = (
    <button
      type="button"
      ref={setActivatorNodeRef}
      {...attributes}
      {...listeners}
      aria-label="Trascina per spostare la voce"
      title="Trascina per spostare"
      className="icon-btn cursor-grab touch-none text-muted active:cursor-grabbing"
    >
      ⋮⋮
    </button>
  );
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={isDragging ? "relative z-10 bg-paper shadow-[0_6px_18px_rgba(0,0,0,0.12)]" : undefined}
    >
      {children(handle)}
    </div>
  );
}
