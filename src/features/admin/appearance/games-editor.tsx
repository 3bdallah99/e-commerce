"use client";

import type { Game } from "@/features/appearance/settings";
import { Section, useEditorForm } from "../editor-form";
import { RowButtons, useRows } from "../product-editor/rows";
import { saveGamesAdminAction } from "./actions";
import { EditorLayout } from "./editor-layout";
import { MAX } from "./limits";

/** `savedKey` is empty until the game is saved for the first time. */
type GameRow = Omit<Game, "key" | "match"> & {
  savedKey: string;
  match: string;
};

function GameRows({
  games,
  counts,
  onChange,
}: {
  games: readonly Game[];
  counts: Record<string, number>;
  onChange: () => void;
}) {
  const { rows, add, change, remove, move } = useRows<GameRow>(
    games.map(({ key, match, ...game }) => ({
      ...game,
      savedKey: key,
      match: match.join("، "),
    })),
    onChange,
  );

  return (
    <div className="space-y-3">
      <input
        type="hidden"
        name="games"
        value={JSON.stringify(
          rows.map(({ savedKey, label, match, words, hidden }) => ({
            key: savedKey,
            label,
            match,
            words,
            hidden,
          })),
        )}
      />
      {rows.map((row, index) => {
        const name = row.label.trim() || `الزر ${index + 1}`;
        return (
          <div
            key={row.key}
            className="space-y-3 rounded-lg border border-bone/12 p-3.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={!row.hidden}
                  onChange={(event) =>
                    change(row.key, { hidden: !event.target.checked })
                  }
                  className="h-4 w-4 accent-brand"
                />
                زر ظاهر في المتجر
              </label>
              <div className="flex items-center gap-3">
                {row.savedKey && (
                  <span
                    className={`adm-tag ${counts[row.savedKey] ? "bg-ok/15 text-ok" : "bg-tag/15 text-tag"}`}
                  >
                    {counts[row.savedKey]
                      ? `المنتجات: ${counts[row.savedKey]}`
                      : "لا منتجات له الآن"}
                  </span>
                )}
                <RowButtons
                  name={name}
                  index={index}
                  count={rows.length}
                  onMove={move}
                  onRemove={() => remove(row.key)}
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="block">
                <span className="adm-label">نص الزر</span>
                <input
                  value={row.label}
                  onChange={(event) =>
                    change(row.key, { label: event.target.value })
                  }
                  placeholder="فري فاير • Free Fire"
                  maxLength={MAX.gameLabel}
                  className="adm-input"
                />
              </label>
              <label className="block">
                <span className="adm-label">اسمها في منتجاتك</span>
                <input
                  value={row.match}
                  onChange={(event) =>
                    change(row.key, { match: event.target.value })
                  }
                  placeholder="free fire"
                  maxLength={MAX.gameMatch}
                  className="adm-input"
                />
              </label>
              <label className="block">
                <span className="adm-label">كلمات أخرى يكتبها العملاء</span>
                <input
                  value={row.words}
                  onChange={(event) =>
                    change(row.key, { words: event.target.value })
                  }
                  placeholder="فريفاير جواهر"
                  maxLength={MAX.gameWords}
                  className="adm-input"
                />
              </label>
            </div>
          </div>
        );
      })}
      {rows.length < MAX.games && (
        <button
          type="button"
          onClick={() =>
            add({
              savedKey: "",
              label: "",
              match: "",
              words: "",
              hidden: false,
            })
          }
          className="adm-btn"
        >
          إضافة لعبة
        </button>
      )}
    </div>
  );
}

export function GamesEditor({
  games,
  counts,
}: {
  games: readonly Game[];
  counts: Record<string, number>;
}) {
  const form = useEditorForm(saveGamesAdminAction);
  return (
    <EditorLayout
      form={form}
      aside={
        <Section title="كيف تعمل؟">
          <ul className="adm-hint list-disc space-y-2 ps-4">
            <li>
              «اسمها في منتجاتك» هو ما نبحث عنه في اسم المنتج واسم اللعبة
              والمنصة. لأكثر من اسم افصل بينها بفاصلة.
            </li>
            <li>
              «كلمات أخرى» تجعل البحث يجد اللعبة بها، مثل «فيبوكس» لفورتنايت.
            </li>
            <li>اللعبة التي بلا زر ظاهر تبقى مفيدة في البحث.</li>
          </ul>
        </Section>
      }
    >
      <Section
        title="أزرار الألعاب"
        hint="تظهر فوق قائمة المنتجات بهذا الترتيب."
      >
        <GameRows
          // New games get their link when saved, so the rows start again.
          key={JSON.stringify(games)}
          games={games}
          counts={counts}
          onChange={form.markDirty}
        />
      </Section>
    </EditorLayout>
  );
}
