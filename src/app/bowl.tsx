const ink = "#391e2d";
const beans = [
  [97, 134],
  [132, 132],
  [163, 119],
  [187, 137],
  [114, 155],
  [145, 160],
  [175, 158],
  [208, 162],
  [133, 181],
  [169, 184],
  [201, 188],
  [91, 164],
  [74, 144],
  [108, 190],
  [153, 203],
];
const cubes = [
  [270, 100],
  [304, 113],
  [247, 124],
  [277, 139],
  [333, 141],
  [305, 158],
  [245, 167],
  [272, 180],
  [318, 188],
  [228, 197],
];
function Leaf({
  x,
  y,
  a,
  s = 1,
}: {
  x: number;
  y: number;
  a: number;
  s?: number;
}) {
  return (
    <g
      transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`}
      strokeWidth="3.6"
    >
      <path
        fill="#478e51"
        d="M0 0Q-43 -13 -28 -35Q-41 -60 -19 -61Q-20 -85 4 -81Q30 -81 23 -56Q48 -43 30 -28Q37 -6 0 0Z"
      />
      <path
        fill="#85be48"
        d="M0 -3Q-34 -12 -24 -34Q-35 -53 -13 -56Q-14 -76 3 -77L0 -3"
        stroke="none"
      />
      <path fill="none" d="M0 7Q5 -27 1 -62M2 -37L-14 -46M3 -25L17 -38" />
    </g>
  );
}
function Tomato({ x, y, a }: { x: number; y: number; a: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${a})`}>
      <ellipse rx="39" ry="31" fill="#ed4934" />
      <ellipse cy="-6" rx="38" ry="27" fill="#ff8060" strokeWidth="3" />
      <path
        d="M-6 -23Q-42 -19 -22 6Q-8 14 -6 -23M6 -23Q38 -20 24 2Q14 17 6 -23"
        stroke="none"
        fill="#cc332d"
      />
      <path
        d="M-14 -10l-6 -2m33 -2l6 -3m-6 15l4 4"
        stroke="#ffe8a8"
        strokeWidth="5"
      />
      <path d="M-29 -17q7 -9 19 -10" stroke="#fff1d2" fill="none" />
    </g>
  );
}
function Broccoli({ x, y, a }: { x: number; y: number; a: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${a})`} strokeWidth={4}>
      <path
        d="M-9 40L-11 13L-31 6L-25 -9L-4 0L17 -13L28 1L11 14L10 40Z"
        fill="#a3d355"
      />
      <path
        d="M-32 6C-53 4 -46 -22 -31 -23C-34 -40 -18 -46 -6 -37C3 -53 29 -41 26 -26C51 -23 47 7 28 8C16 26 -1 11 -2 6C-15 17 -26 16 -32 6Z"
        fill="#479554"
      />
      <path
        d="M-35 -14Q-31 -26 -22 -22Q-24 -35 -10 -32M4 -32Q11 -40 19 -29"
        stroke="#a9d847"
        strokeWidth="7"
      />
      <path
        d="M-20 1Q-22 -8 -12 -7Q-8 -16 1 -11M8 -3Q14 -10 19 -3"
        strokeWidth="3"
      />
    </g>
  );
}
function Roast({ fish }: { fish: boolean }) {
  return (
    <>
      {[0, 1, 2].map((n) => (
        <Broccoli key={n} x={105 + n * 68} y={109 - n * 10} a={-42 + n * 15} />
      ))}
      <Broccoli x={308} y={123} a={45} />
      {[0, 1, 2, 3].map((n) => (
        <g
          key={n}
          transform={`translate(${110 + n * 63} ${159 + (n % 2) * 18}) rotate(${-35 + n * 15})`}
        >
          <rect
            x="-49"
            y="-10"
            rx="8"
            width="98"
            height="24"
            fill={fish ? "#ffa936" : "#f44630"}
          />
          <path d="M-29 -2h44" stroke="#ffd387" />
        </g>
      ))}
      {fish ? (
        <g transform="rotate(8 210 130)">
          <path
            d="M107 154L121 102L261 81L329 118L324 169Q253 203 161 199L111 184Z"
            fill="#e35634"
          />
          <path
            d="M110 154L125 109Q135 100 191 87L255 75Q285 73 323 115Q334 125 314 134L177 172Q139 184 110 154Z"
            fill="#ff9564"
          />
          <path
            d="M139 113q6 27 52 50m-20 -58q8 28 53 50m-16 -57q8 26 51 46m-15 -54q10 27 45 45"
            stroke="#ffdfaa"
            strokeWidth="8"
          />
          <path
            d="M153 115q10 24 48 41m-10 -52q9 22 44 39m-9 -49q9 20 38 33"
            stroke="#c3412d"
            strokeWidth="4"
          />
          <path d="M189 182L300 153" stroke="#993b2b" />
        </g>
      ) : (
        <g transform="rotate(-12 205 152)">
          {[0, 1, 2, 3, 4].map((i) => (
            <g
              key={i}
              transform={`translate(${102 + i * 42} ${136 + Math.sin(i * 0.68) * 14}) rotate(-24)`}
              strokeWidth="4"
            >
              <path
                d="M-24 19Q-20 -61 14 -51Q40 -49 39 -5L33 40Q8 59 -18 44Z"
                fill="#b44922"
              />
              <path
                d="M-26 15Q-14 -59 14 -51Q38 -45 31 5L25 28Q-7 46 -26 15Z"
                fill="#f2a441"
              />
              <path d="M-25 16Q-5 25 25 18L25 33Q4 54 -18 42Z" fill="#ffe1af" />
              <path
                d="M0 -34l19 11M-8 -19L17 -7M-10 -4L8 4"
                stroke="#87361e"
                strokeWidth="6"
              />
            </g>
          ))}
        </g>
      )}
      <Broccoli x={90} y={162} a={-68} />
    </>
  );
}
function Apple() {
  return (
    <g transform="translate(165 165)" strokeWidth="4">
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i} transform={`rotate(${i * 24 - 47})`}>
          <path
            d="M-56 -33Q0 -128 92 -81Q79 -15 -19 20Q-48 18 -56 -33Z"
            fill="#e34844"
          />
          <path d="M-48 -25Q5 -100 84 -73Q46 -9 -24 9Z" fill="#fff1cd" />
          <path d="M10 -23l5 -5" strokeWidth="7" />
        </g>
      ))}
      <Leaf x={-23} y={-45} a={-47} s={0.78} />
    </g>
  );
}

export function Bowl({ id }: { id: number }) {
  const oats = id === 4 || id === 5;
  const glaze = [
    "#68c4b5",
    "#ffa76a",
    "#ffa668",
    "#94b4ec",
    "#c7a6eb",
    "#93cabc",
    "#9f8ae6",
    "#ffa14a",
  ][id];
  const pulse = ["#ef9439", "#be653d", "#ac6438", "#91374b"][id];
  const cube = ["#ff812e", "#e8ab57", "#fff6d3", "#ffd243"][id];
  return (
    <svg
      viewBox="0 0 420 340"
      aria-hidden="true"
      fill="none"
      stroke={ink}
      strokeWidth="5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <ellipse
        cx="214"
        cy="301"
        rx="144"
        ry="16"
        stroke="none"
        fill="#7d352f"
        opacity=".19"
      />
      <g transform="rotate(-7 210 175)">
        <path
          d="M38 154Q30 271 160 299Q220 315 271 295Q372 266 382 154Z"
          fill={glaze}
        />
        <path
          d="M74 174Q78 273 186 299Q86 297 47 183Z"
          fill="#4a253f"
          opacity=".2"
          stroke="none"
        />
        <path d="M48 174Q53 285 190 300Q333 313 375 166" strokeWidth="3" />
        <ellipse cx="210" cy="148" rx="174" ry="81" fill="#fff5da" />
        <ellipse
          cx="210"
          cy="151"
          rx="159"
          ry="66"
          fill={oats ? "#fbeac6" : "#f2c171"}
        />
        {Array.from({ length: 110 }, (_, i) => (
          <path
            key={i}
            d="M-4 0Q0 -3 4 0"
            transform={`translate(${210 + Math.cos(i * 2.4) * Math.sqrt(i) * 14} ${151 + Math.sin(i * 2.4) * Math.sqrt(i) * 5.5}) rotate(${i * 57})`}
            stroke={i % 3 ? "#fffae5" : "#bc7436"}
            strokeWidth={4}
          />
        ))}
        {id === 6 || id === 7 ? (
          <Roast fish={id === 7} />
        ) : id === 5 ? (
          <Apple />
        ) : oats ? (
          <>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <g
                key={i}
                transform={`translate(${104 + i * 40} ${135 + Math.sin(i * 0.65) * 32})`}
              >
                <circle r="33" fill={id === 4 ? "#ffc841" : "#dc3f43"} />
                <circle cy="-6" r="31" fill="#fff3bd" />
                <path d="M-8 -13L2 -7L12 -14M2 -7V3" stroke="#ce872f" />
              </g>
            ))}
            <path
              d="M120 100q-16 42 17 78q-11 -64 41 -68l13 73q12 -88 59 -73l12 51q5 -56 32 -61"
              stroke="#b65c26"
              strokeWidth="12"
            />
          </>
        ) : (
          <>
            <Leaf x={116} y={138} a={-59} s={0.85} />
            <Leaf x={133} y={120} a={-28} />
            <Leaf x={168} y={109} a={15} s={0.86} />
            <Leaf x={290} y={126} a={54} />
            <Leaf x={253} y={122} a={30} s={1.18} />
            {cubes.map(([x, y], i) => (
              <g
                key={i}
                transform={`translate(${x} ${y}) rotate(${((i * 47) % 65) - 25})`}
                strokeWidth="3.3"
              >
                <path
                  d="M-23 -12L7 -22L24 -11L23 10L-6 21L-24 10Z"
                  fill={cube}
                />
                <path
                  d="M-23 -12L-6 -1L24 -11L7 -22Z"
                  fill={id === 2 ? "#ffffef" : "#ffcb64"}
                />
                <path
                  d="M-23 -12L-6 -1V21L-24 10Z"
                  fill="#8a311e"
                  opacity=".38"
                />
                <path d="M3 8l4 -2m5 -2l2 -1" stroke="#71382c" />
              </g>
            ))}
            {id !== 1 && <Tomato x={208} y={91} a={-12} />}
            {id === 1 ? (
              <Broccoli x={164} y={102} a={-20} />
            ) : (
              <Tomato x={143} y={98} a={18} />
            )}
            {beans.map(([x, y], i) => (
              <g
                key={i}
                transform={`translate(${x} ${y}) rotate(${i * 69})`}
                strokeWidth="3.2"
              >
                <path
                  d="M-16 -2C-16 -20 8 -20 14 -10Q23 3 12 12Q-2 23 -13 10L-19 8Z"
                  fill={pulse}
                />
                <path
                  d="M-10 -4Q-4 -14 5 -10"
                  stroke="#ffdf91"
                  strokeWidth="5"
                />
                <path d="M4 10Q12 8 11 2" stroke="#793333" />
              </g>
            ))}
            <Leaf x={211} y={178} a={-32} s={0.63} />
            <Leaf x={213} y={172} a={32} s={0.75} />
            <Leaf x={216} y={176} a={82} s={0.57} />
            {[92, 142, 171, 252, 282, 312, 124, 186, 266, 291, 233, 163].map(
              (x, i) => (
                <path
                  key={i}
                  stroke="#fff3c9"
                  strokeWidth="5"
                  d={`M${x} ${107 + i * 8}l${i % 2 ? 5 : -5} 3`}
                />
              ),
            )}
          </>
        )}
        <path
          d="M36 149C47 241 369 268 384 149L379 174C350 275 56 258 39 171Z"
          fill="#fff4dd"
          strokeWidth="4"
        />
        <path
          d="M71 222q11 17 27 24m-9 -24l5 4"
          stroke="#fff9df"
          strokeWidth="6"
        />
        <g strokeWidth="5">
          {id % 2 ? (
            <>
              <circle cx={171} cy={259} r={5} fill={ink} />
              <circle cx={239} cy={259} r={5} fill={ink} />
              <path d="M195 264q10 19 20 0Z" fill="#ff8776" />
            </>
          ) : (
            <path d="M164 263q6 -13 13 0m55 0q6 -13 13 0m-48 5q8 11 16 0" />
          )}
          <path stroke="#fa8873" strokeWidth="8" d="M155 272h12m75 0h12" />
        </g>
      </g>
    </svg>
  );
}
