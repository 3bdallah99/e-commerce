/** The slogan with one part of it in yellow. */
export function Slogan({
  slogan,
  highlight,
}: {
  slogan: string;
  highlight: string;
}) {
  const start = highlight ? slogan.indexOf(highlight) : -1;
  if (start === -1) return slogan;
  return (
    <>
      {slogan.slice(0, start)}
      <span className="text-tag">{highlight}</span>
      {slogan.slice(start + highlight.length)}
    </>
  );
}
