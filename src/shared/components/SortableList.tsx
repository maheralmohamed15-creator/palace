import React from 'react';
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ArrowDown, ArrowUp, GripVertical } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface SortableItemBase {
  id: string;
}

interface SortableRowProps<T extends SortableItemBase> {
  item: T;
  index: number;
  total: number;
  onMoveUp: () => void;
  onMoveDown: () => void;
  disabled?: boolean;
  renderItem: (item: T) => React.ReactNode;
}

function SortableRow<T extends SortableItemBase>({
  item,
  index,
  total,
  onMoveUp,
  onMoveDown,
  disabled,
  renderItem,
}: SortableRowProps<T>) {
  const { t } = useTranslation('common');
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
    disabled,
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 20 : undefined,
    opacity: isDragging ? 0.85 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center gap-3 bg-white border border-[#E5E1D8] p-3.5"
    >
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          {...attributes}
          {...listeners}
          disabled={disabled}
          aria-label={t('dragToReorder')}
          className="p-1.5 text-[#656058] hover:text-[#1A1A1A] cursor-grab active:cursor-grabbing disabled:opacity-40"
        >
          <GripVertical className="w-4 h-4" />
        </button>
        <div className="flex flex-col">
          <button
            type="button"
            onClick={onMoveUp}
            disabled={disabled || index === 0}
            aria-label={t('moveUp')}
            className="p-0.5 text-[#656058] hover:text-[#1A1A1A] disabled:opacity-30 cursor-pointer"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onMoveDown}
            disabled={disabled || index === total - 1}
            aria-label={t('moveDown')}
            className="p-0.5 text-[#656058] hover:text-[#1A1A1A] disabled:opacity-30 cursor-pointer"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="flex-1 min-w-0">{renderItem(item)}</div>
    </div>
  );
}

interface SortableListProps<T extends SortableItemBase> {
  items: T[];
  onReorder: (nextItems: T[]) => void;
  renderItem: (item: T) => React.ReactNode;
  disabled?: boolean;
}

export function SortableList<T extends SortableItemBase>({
  items,
  onReorder,
  renderItem,
  disabled = false,
}: SortableListProps<T>) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = items.findIndex((i) => i.id === String(active.id));
    const newIndex = items.findIndex((i) => i.id === String(over.id));
    if (oldIndex < 0 || newIndex < 0) return;
    onReorder(arrayMove(items, oldIndex, newIndex));
  };

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
        <div className="space-y-2.5">
          {items.map((item, index) => (
            <SortableRow
              key={item.id}
              item={item}
              index={index}
              total={items.length}
              disabled={disabled}
              onMoveUp={() => {
                if (index > 0) onReorder(arrayMove(items, index, index - 1));
              }}
              onMoveDown={() => {
                if (index < items.length - 1) onReorder(arrayMove(items, index, index + 1));
              }}
              renderItem={renderItem}
            />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}
