import type { OrderAnswer } from "@/db/schema";
import { CopyButton } from "./copy-button";

/** What the customer filled in for one order line. */
export function OrderAnswers({
  answers,
  canCopy = false,
}: {
  answers: readonly OrderAnswer[];
  canCopy?: boolean;
}) {
  if (answers.length === 0) return null;
  return (
    <dl className="mt-1.5 space-y-1 text-xs">
      {answers.map((answer) => (
        <div
          key={answer.fieldId}
          className="flex flex-wrap items-baseline gap-x-1.5"
        >
          <dt className="text-bone/60">{answer.label}:</dt>
          <dd className="whitespace-pre-line break-words font-bold text-ok">
            <bdi>{answer.value}</bdi>
          </dd>
          {canCopy && <CopyButton value={answer.value} />}
        </div>
      ))}
    </dl>
  );
}
