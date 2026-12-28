import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Github } from 'lucide-react';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatFullDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export default function GitHubSection({
  data,
  handle = 'Abhishek07-NITT',
  years = [2026],
  selectedYear = 2026,
  onSelectYear,
  loading = false,
}) {
  const [hovered, setHovered] = useState(null);
  const scrollWrapRef = useRef(null);

  // On mobile horizontal scroll, default scroll position to the latest (rightmost) weeks so recent activity is immediately visible
  useEffect(() => {
    const el = scrollWrapRef.current;
    if (!el) return;
    if (window.matchMedia('(max-width: 768px)').matches) {
      requestAnimationFrame(() => {
        el.scrollLeft = el.scrollWidth;
      });
    }
  }, [data, selectedYear]);

  const computed = useMemo(() => {
    const contributions = data?.contributions || [];
    const totalObj = data?.total || {};
    const total =
      totalObj[String(selectedYear)] ??
      totalObj.lastYear ??
      contributions.reduce((acc, c) => acc + c.count, 0);

    let activeDays = 0;
    for (const day of contributions) {
      if (day.count > 0) activeDays++;
    }

    const weeks = [];
    if (contributions.length > 0) {
      const [y, m, d] = contributions[0].date.split('-').map(Number);
      const startDow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
      let currentWeek = Array(startDow).fill(null);

      for (const day of contributions) {
        currentWeek.push(day);
        if (currentWeek.length === 7) {
          weeks.push(currentWeek);
          currentWeek = [];
        }
      }
      if (currentWeek.length > 0) {
        while (currentWeek.length < 7) currentWeek.push(null);
        weeks.push(currentWeek);
      }
    }

    const rawMonthLabels = weeks.map((week, idx) => {
      const firstReal = week.find(Boolean);
      if (!firstReal) return '';
      const month = Number(firstReal.date.split('-')[1]) - 1;
      if (idx === 0) return MONTH_NAMES[month];
      const prevReal = weeks[idx - 1]?.find(Boolean);
      const prevMonth = prevReal ? Number(prevReal.date.split('-')[1]) - 1 : -1;
      return month !== prevMonth ? MONTH_NAMES[month] : '';
    });
    const nextLabelIdx = rawMonthLabels.findIndex((lbl, idx) => idx > 0 && lbl !== '');
    const monthLabels =
      nextLabelIdx > 0 && nextLabelIdx <= 2
        ? rawMonthLabels.map((lbl, idx) => (idx === 0 ? '' : lbl))
        : rawMonthLabels;

    return {
      total,
      activeDays,
      weeks,
      monthLabels,
    };
  }, [data, selectedYear]);

  return (
    <section className="section reveal-block" id="github">
      <div className="container">
        <div className="section-header">
          <h2 className="section-title">GitHub Contributions</h2>
          <a
            href={`https://github.com/${handle}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-link"
            style={{ fontSize: '0.86rem' }}
          >
            <Github size={15} aria-hidden="true" />
            @{handle}
            <ArrowUpRight size={14} aria-hidden="true" />
          </a>
        </div>

        <div className="gh-summary-row">
          <div className="gh-metrics">
            <div className="gh-metric">
              <span className="gh-metric-val">{loading ? '…' : computed.total}</span>
              <span className="gh-metric-lbl">contributions in {selectedYear}</span>
            </div>
            <div className="gh-metric">
              <span className="gh-metric-val">{loading ? '…' : computed.activeDays}</span>
              <span className="gh-metric-lbl">active days</span>
            </div>
          </div>
        </div>

        <div className="gh-layout-with-years">
          <div className="gh-board">
            <div
              ref={scrollWrapRef}
              className="gh-scroll-wrap"
              data-lenis-prevent
              style={{ '--gh-weeks-count': computed.weeks.length || 53 }}
            >
              <div className="gh-months" aria-hidden="true">
                {computed.monthLabels.map((lbl, i) => (
                  <span key={i}>{lbl}</span>
                ))}
              </div>

              <div className="gh-grid-layout">
                <div className="gh-weekdays" aria-hidden="true">
                  <span />
                  <span>Mon</span>
                  <span />
                  <span>Wed</span>
                  <span />
                  <span>Fri</span>
                  <span />
                </div>

                <div
                  className="gh-weeks"
                  role="group"
                  aria-label={`${selectedYear} GitHub contribution calendar`}
                >
                  {computed.weeks.map((week, wIdx) => (
                    <div key={wIdx} className="gh-week">
                      {week.map((day, dIdx) =>
                        day ? (
                          <button
                            key={day.date}
                            type="button"
                            className="gh-cell"
                            data-level={day.level}
                            aria-label={`${day.count} ${day.count === 1 ? 'contribution' : 'contributions'} on ${formatFullDate(day.date)}`}
                            onMouseEnter={() => setHovered(day)}
                            onFocus={() => setHovered(day)}
                            onMouseLeave={() => setHovered(null)}
                            onBlur={() => setHovered(null)}
                          />
                        ) : (
                          <span key={`empty-${wIdx}-${dIdx}`} className="gh-cell-empty" aria-hidden="true" />
                        )
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="gh-footer">
              <div aria-live="polite" style={{ color: hovered ? 'var(--ink)' : 'var(--ink-muted)' }}>
                {hovered ? (
                  `${hovered.count} ${hovered.count === 1 ? 'contribution' : 'contributions'} on ${formatFullDate(hovered.date)}`
                ) : (
                  <span className="gh-hover-hint">Hover any square to inspect daily activity</span>
                )}
              </div>

              <div className="gh-legend" aria-label="Contribution intensity from less to more">
                <span>Less</span>
                {[0, 1, 2, 3, 4].map((lvl) => (
                  <span
                    key={lvl}
                    className="gh-swatch"
                    style={{ background: `var(--gh-${lvl})` }}
                    aria-hidden="true"
                  />
                ))}
                <span>More</span>
              </div>
            </div>
          </div>

          <div className="gh-years-rail" role="group" aria-label="Contribution year">
            {years.map((yr) => (
              <button
                key={yr}
                type="button"
                className="gh-year-btn"
                aria-pressed={yr === selectedYear}
                onClick={() => onSelectYear?.(yr)}
              >
                {yr}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
