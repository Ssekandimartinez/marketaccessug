import { Palette, ChartColumn } from "lucide-react";

export function ThemePicker() {
  return (
    <label className="theme-picker">
      <Palette size={17} />
      <select aria-label="Dashboard theme" id="dashboard-theme">
        <option value="lime">Graphite Lime</option>
        <option value="night">Night Shift</option>
        <option value="coral">Coral Studio</option>
        <option value="teal">Teal Harbour</option>
        <option value="plum">Plum Velvet</option>
        <option value="forest">Forest Desk</option>
      </select>
    </label>
  );
}

type Point = { label: string; count: number };

export function Spotlight({
  title,
  total,
  caption,
  points,
  ranked = false,
}: {
  title: string;
  total: number;
  caption: string;
  points: Point[];
  ranked?: boolean;
}) {
  const max = Math.max(1, ...points.map((p) => p.count));
  return (
    <section className="spotlight">
      <div>
        <ChartColumn size={17} />
        {title}
      </div>
      <strong>{total.toLocaleString("en-UG")}</strong>
      <small>{caption}</small>
      {!total ? (
        <p>
          {ranked
            ? "Views will appear here when shoppers open your listings."
            : "No new listings during this period."}
        </p>
      ) : ranked ? (
        <ol>
          {points.map(({ label, count }, i) => (
            <li key={i}>
              <span title={label}>{label}</span>
              <meter min={0} max={max} value={count} aria-label={label} />
              <b>{count.toLocaleString("en-UG")}</b>
            </li>
          ))}
        </ol>
      ) : (
        <div className="daily-bars">
          {points.map(({ label, count }, i) => (
            <div key={label} title={label + " · " + count + " listings"}>
              <svg
                viewBox="0 0 10 100"
                preserveAspectRatio="none"
                role="img"
                aria-label={label + ", " + count + " listings"}
              >
                <rect
                  width="10"
                  y={100 - (100 * count) / max}
                  height={(100 * count) / max}
                />
              </svg>
              {(points.length <= 7 || i % 6 === 0) && <small>{label}</small>}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
