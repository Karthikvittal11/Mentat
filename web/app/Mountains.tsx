// Deterministic ridges keep the panorama stable across server and browser renders.
const ridges = [
  [164, 149, 124, 128, 93, 104, 72, 102, 90, 60, 76, 42, 68, 92, 62, 74, 50],
  [
    183, 167, 151, 133, 140, 114, 120, 97, 121, 98, 112, 83, 100, 120, 96, 95,
    76,
  ],
  [
    190, 190, 164, 150, 123, 134, 108, 127, 144, 126, 136, 147, 130, 115, 130,
    100, 92,
  ],
  [
    200, 192, 187, 169, 158, 134, 145, 155, 167, 148, 159, 133, 143, 126, 109,
    113, 80,
  ],
  [
    215, 214, 196, 200, 185, 178, 159, 171, 184, 192, 169, 156, 169, 147, 152,
    121, 118,
  ],
  [
    230, 215, 208, 194, 185, 170, 161, 175, 188, 196, 206, 197, 185, 184, 172,
    158, 141,
  ],
];
function height(row: number[], x: number) {
  const i = Math.floor(x / 50),
    r = x / 50 - i;
  return (
    row[i] * (1 - r) +
    (row[i + 1] ?? row[i]) * r +
    Math.sin(x * 0.11) * 2 +
    Math.sin(x * 0.32) * 1.3 +
    Math.sin(x * 2) * 1.1
  );
}
export default function Mountains() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 800 210"
      preserveAspectRatio="none"
      className="mountains"
    >
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="#c4bafa" />
          <stop offset=".53" stopColor="#ffe0ce" />
          <stop offset="1" stopColor="#ffd1dd" />
        </linearGradient>
        <linearGradient id="veil">
          <stop stopColor="#ede9ff" />
          <stop offset=".58" stopColor="#eee9ff" stopOpacity="0" />
        </linearGradient>
        <path
          id="fir"
          d="M0 0l-2 9 1-1-3 7 2-1-4 9 3-2-5 10 4-2-5 8h18l-5-8 4 2-5-10 3 2-4-9 2 1-3-7 1 1Z"
        />
      </defs>
      <rect width="800" height="210" fill="url(#sky)" />
      <circle cx="524" cy="77" r="43" fill="#fff6d9" />
      {ridges.map((row, i) => (
        <g
          key={i}
          fill={
            ["#cbb6de", "#b3a1dc", "#a288d3", "#806ac0", "#5d539f", "#383570"][
              i
            ]
          }
        >
          <path
            d={
              "M0 220 " +
              Array.from(
                { length: 401 },
                (_, n) => "L" + n * 2 + " " + height(row, n * 2).toFixed(1),
              ).join(" ") +
              " V220Z"
            }
          />
          {i > 2 &&
            Array.from({ length: 153 }, (_, n) => {
              const x = n * 5.3,
                s =
                  (0.11 + 0.09 * Math.sin(n * 23) + 0.04 * Math.sin(n * 4)) *
                  (i - 2) *
                  (i === 5 && x > 635 ? 2.8 : 1);
              return (
                <use
                  key={n}
                  href="#fir"
                  transform={
                    "translate(" +
                    x +
                    " " +
                    (height(row, x) - s * 31).toFixed(2) +
                    ") scale(" +
                    s.toFixed(2) +
                    ")"
                  }
                />
              );
            })}
        </g>
      ))}
      <path
        d="M384 50q5 0 9 4 3-6 9-7m-38 19q4 0 6 3 3-4 7-5m38-29q4 0 7 3 2-4 6-5"
        stroke="#635484"
        fill="none"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <rect width="800" height="210" fill="url(#veil)" />
    </svg>
  );
}
