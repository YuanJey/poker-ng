import { VoteValue, CARD_VALUES } from "../types";
import { useState } from "react";

type Props = {
  selectedValue: VoteValue | null;
  onSelect: (value: VoteValue) => void;
  disabled: boolean;
};

export function CardDeck({ selectedValue, onSelect, disabled }: Props) {
  const [animatingCard, setAnimatingCard] = useState<VoteValue | null>(null);

  const handleSelect = (val: VoteValue) => {
    if (disabled || selectedValue === val) return;
    setAnimatingCard(val);
    onSelect(val);
    setTimeout(() => {
      setAnimatingCard(null);
    }, 600); // match animation duration
  };

  return (
    <div className="flex gap-3 flex-wrap justify-center">
      {CARD_VALUES.map((val) => {
        const isSelected = selectedValue === val;
        const isAnimating = animatingCard === val;

        return (
          <div
            key={String(val)}
            className={`group w-[45px] h-[63px] sm:w-[50px] sm:h-[70px] md:w-[60px] md:h-[84px] [perspective:1000px] ${disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}
            onClick={() => handleSelect(val)}
          >
            <div 
              className={`relative w-full h-full transition-transform duration-300 [transform-style:preserve-3d] rounded-lg
                ${isSelected && !isAnimating ? "-translate-y-4 scale-110" : ""}
                ${!disabled && !isSelected && !isAnimating ? "group-hover:-translate-y-1.5" : ""}
                ${isAnimating ? "animate-jump-flip" : ""}
              `}
            >
              <div 
                className={`absolute w-full h-full [backface-visibility:hidden] flex items-center justify-center rounded-lg text-lg sm:text-xl md:text-[1.4rem] font-bold text-white drop-shadow-sm transition-all duration-300
                  ${isSelected ? "bg-white/30 backdrop-blur-md border-2 border-white shadow-[0_0_20px_rgba(255,255,255,0.6)]" : "bg-white/10 backdrop-blur-md border border-white/20"}
5,                  ${!disabled && !isSelected && !isAnimating ? "group-hover:shadow-[0_8px_24px_rgba(255,255,255,0.3)] group-hover:border-white/50" : ""}
                `}
              >
                {String(val)}
              </div>
              <div 
                className={`absolute w-full h-full [backface-visibility:hidden] flex items-center justify-center rounded-lg text-xl sm:text-2xl md:text-[1.8rem] font-bold transition-all duration-300 [transform:rotateY(180deg)]
                  ${isSelected ? "bg-white/20 backdrop-blur-md border border-white/40 shadow-[0_0_15px_rgba(255,255,255,0.3)] text-white opacity-100" : "bg-white/5 backdrop-blur-md border border-white/10 text-white/60 opacity-80"}
                `}
              >
                🚀
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
