"use client";

import { useRef, useState } from "react";
import { ArrowUpIcon, TrashIcon } from "@/features/catalog/icons";

/**
 * Rows an admin can add, change, move and remove, each with a stable key.
 * `onChange` is needed because buttons do not fire the form's change event.
 */
export function useRows<T extends object>(
  initial: readonly T[],
  onChange: () => void,
) {
  const nextKey = useRef(initial.length);
  const [rows, setRows] = useState(() =>
    initial.map((value, key) => ({ ...value, key })),
  );

  return {
    rows,
    add(...values: T[]) {
      const added = values.map((value) => ({
        ...value,
        key: nextKey.current++,
      }));
      setRows((current) => [...current, ...added]);
      onChange();
    },
    change(key: number, changes: Partial<T>) {
      setRows((current) =>
        current.map((row) => (row.key === key ? { ...row, ...changes } : row)),
      );
      onChange();
    },
    remove(key: number) {
      setRows((current) => current.filter((row) => row.key !== key));
      onChange();
    },
    /** Moves a row to another place; the others close up around it. */
    move(from: number, to: number) {
      setRows((current) => {
        if (to < 0 || to >= current.length) return current;
        const next = [...current];
        next.splice(to, 0, ...next.splice(from, 1));
        return next;
      });
      onChange();
    },
    clear() {
      setRows([]);
      onChange();
    },
  };
}

export function RowButtons({
  name,
  index,
  count,
  onMove,
  onRemove,
}: {
  name: string;
  index: number;
  count: number;
  onMove: (from: number, to: number) => void;
  /** Left out for rows that always stay. */
  onRemove?: () => void;
}) {
  return (
    <div className="flex shrink-0">
      <button
        type="button"
        onClick={() => onMove(index, index - 1)}
        disabled={index === 0}
        aria-label={`نقل ${name} إلى أعلى`}
        title="نقل إلى أعلى"
        className="adm-icon-btn"
      >
        <ArrowUpIcon className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => onMove(index, index + 1)}
        disabled={index === count - 1}
        aria-label={`نقل ${name} إلى أسفل`}
        title="نقل إلى أسفل"
        className="adm-icon-btn"
      >
        <ArrowUpIcon className="h-4 w-4 rotate-180" />
      </button>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`حذف ${name}`}
          title="حذف"
          className="adm-icon-btn hover:!text-hot"
        >
          <TrashIcon className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
