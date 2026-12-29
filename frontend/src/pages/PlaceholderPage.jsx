export default function PlaceholderPage({ title = "SkillConnect AI" }) {
  return (
    <main className="page-container" style={{ paddingBlock: "var(--space-8, 2rem)" }}>
      <h1>{title}</h1>
      <p>This page is coming soon.</p>
    </main>
  );
}
