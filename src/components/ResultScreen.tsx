interface Props {
  victory: boolean;
  text: string;
  onAgain: () => void;
  onOther: () => void;
}

export function ResultScreen({ victory, text, onAgain, onOther }: Props) {
  return (
    <div className="result-screen">
      <h2 className={`result-title ${victory ? 'win' : 'lose'}`}>{text}</h2>
      <div className="result-actions">
        <button type="button" className="result-btn again" onClick={onAgain}>
          SPILL IGJEN
        </button>
        <button type="button" className="result-btn other" onClick={onOther}>
          NY MOTSTANDER
        </button>
      </div>
    </div>
  );
}
