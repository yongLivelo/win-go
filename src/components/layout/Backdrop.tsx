const fireworks = [
  { left: "12%", top: "30%", color: "#f472d0", animationDelay: "0s" },
  { left: "78%", top: "20%", color: "#22d3ee", animationDelay: "1.1s" },
  { left: "45%", top: "60%", color: "#fde047", animationDelay: "2.3s" },
  { left: "90%", top: "75%", color: "#a78bfa", animationDelay: "3.1s" },
  { left: "25%", top: "85%", color: "#22d3ee", animationDelay: "4s" },
];

export default function Backdrop() {
  return (
    <div className="backdrop" aria-hidden>
      {fireworks.map((style) => (
        <span key={style.left} className="firework" style={style} />
      ))}
    </div>
  );
}
