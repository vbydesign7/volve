// Tiny renderer for the knowledge-base article format: paragraphs, "## " headings and "- " bullets.
export function renderArticle(body) {
  const blocks = body.trim().split(/\n\s*\n/);
  return blocks.map((block, i) => {
    const lines = block.split('\n');
    if (lines[0].startsWith('## ')) {
      const rest = lines.slice(1);
      return (
        <section key={i}>
          <h2>{lines[0].slice(3)}</h2>
          {rest.length > 0 && renderList(rest, `${i}-l`)}
        </section>
      );
    }
    if (lines.every((l) => l.startsWith('- '))) return renderList(lines, i);
    return <p key={i}>{block}</p>;
  });
}

function renderList(lines, key) {
  const items = lines.filter((l) => l.startsWith('- '));
  const text = lines.filter((l) => !l.startsWith('- ')).join(' ');
  return (
    <div key={key}>
      {text && <p>{text}</p>}
      {items.length > 0 && <ul>{items.map((l, j) => <li key={j}>{l.slice(2)}</li>)}</ul>}
    </div>
  );
}
