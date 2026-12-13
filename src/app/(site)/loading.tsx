export default function Loading() {
  return (
    <div className="stack" aria-label="A carregar" role="status">
      {[0, 1, 2].map((item) => (
        <div key={item} className="card stack">
          <div className="skeleton" style={{ height: 18, width: "40%" }} />
          <div className="skeleton" style={{ height: 14 }} />
          <div className="skeleton" style={{ height: 14, width: "80%" }} />
        </div>
      ))}
    </div>
  );
}
