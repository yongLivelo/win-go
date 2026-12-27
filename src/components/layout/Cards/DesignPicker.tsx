import { cardDesigns, type CardDesign } from "@/utils/cardDesigns";
import { LETTERS } from "@/utils/letters";

/** A small drawing of the printed card, from the same colors as the PDF. */
function Thumbnail({ design }: { design: CardDesign }) {
  return (
    <svg viewBox="0 0 60 78" className="h-32 rounded bg-white" aria-hidden>
      <rect
        x="1.5"
        y="1.5"
        width="57"
        height="75"
        rx="2"
        fill="none"
        stroke={design.line}
        strokeWidth={design.doubleBorder ? 2 : 1}
      />
      <rect x="5" y="5" width="50" height="11" fill={design.band} />
      <text
        x="30"
        y="13.5"
        textAnchor="middle"
        fontSize="8"
        className="font-title"
        fill={design.bandText}
      >
        Bingo
      </text>
      {LETTERS.map((letter, col) => (
        <g key={letter} stroke={design.line} strokeWidth="0.4">
          <rect
            x={5 + col * 10}
            y="20"
            width="10"
            height="9"
            fill={design.letters[col]}
          />
          <text
            x={10 + col * 10}
            y="27.2"
            textAnchor="middle"
            fontSize="7.5"
            fontWeight="700"
            stroke="none"
            fill={design.letterText}
          >
            {letter}
          </text>
          {[0, 1, 2, 3, 4].map((row) => (
            <rect
              key={row}
              x={5 + col * 10}
              y={29 + row * 9}
              width="10"
              height="9"
              fill={col === 2 && row === 2 ? design.free : "#fff"}
            />
          ))}
        </g>
      ))}
    </svg>
  );
}

export default function DesignPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2 font-bold">Card design</legend>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cardDesigns.map((design) => (
          <label
            key={design.id}
            className="flex cursor-pointer flex-col items-center gap-3 rounded-lg border-2 border-ink/20 bg-board p-3 text-sm outline-2 outline-offset-2 outline-white has-[:checked]:border-accent has-[:focus-visible]:outline"
          >
            <Thumbnail design={design} />
            <span className="flex items-center gap-2 font-bold">
              <input
                type="radio"
                name="card-design"
                className="size-4 shrink-0 accent-[rgb(var(--accent))]"
                checked={value === design.id}
                onChange={() => onChange(design.id)}
              />
              {design.name}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
