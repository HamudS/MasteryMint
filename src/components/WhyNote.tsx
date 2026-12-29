import React from "react";

/** The sentence a question was made from, shown after answering. */
export const WhyNote: React.FC<{ text?: string }> = ({ text }) =>
  text ? (
    <div className="flex w-full flex-col items-start gap-1 rounded-md bg-neutral-100 px-4 py-3">
      <span className="text-caption-bold font-caption-bold text-subtext-color">From the source</span>
      <span className="text-body font-body text-default-font">{text}</span>
    </div>
  ) : null;
