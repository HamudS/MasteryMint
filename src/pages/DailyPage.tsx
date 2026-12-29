import React, { useCallback, useEffect, useState } from "react";
import { FeatherArrowRight, FeatherBookOpen, FeatherCheck, FeatherRepeat, FeatherX } from "@subframe/core";
import { WhyNote } from "../components/WhyNote";
import { studyStreak } from "../lib/localDb";
import { dailyService, SessionItem } from "../services/daily";
import { deckStats, flashcardsService } from "../services/flashcards";
import { studyModulesService } from "../services/studyModules";
import { NavigationProps } from "../types";
import { Badge } from "../ui/components/Badge";
import { Button } from "../ui/components/Button";
import { IconWithBackground } from "../ui/components/IconWithBackground";
import { Loader } from "../ui/components/Loader";
import { Progress } from "../ui/components/Progress";

interface Step {
  item: SessionItem;
  /** Shown again in the same session after a miss. */
  again: boolean;
}

const countMastered = async () => {
  const owners = [...(await flashcardsService.getDecks()), ...(await studyModulesService.getStudyModules())];
  let mastered = 0;
  let total = 0;
  for (const owner of owners) {
    const stats = deckStats(await flashcardsService.getCards(owner.id));
    mastered += Math.round((stats.mastery / 100) * stats.total);
    total += stats.total;
  }
  return { mastered, total };
};

export const DailyPage: React.FC<NavigationProps> = ({ onNavigate }) => {
  const [steps, setSteps] = useState<Step[] | null>(null);
  const [position, setPosition] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [missed, setMissed] = useState<SessionItem[]>([]);
  const [cards, setCards] = useState({ mastered: 0, total: 0 });

  const start = useCallback(async () => {
    setSteps(null);
    const items = await dailyService.buildSession();
    setPosition(0);
    setPicked(null);
    setFlipped(false);
    setMissed([]);
    setSteps(items.map((item) => ({ item, again: false })));
  }, []);

  useEffect(() => {
    start();
  }, [start]);

  const step = steps?.[position];
  const finished = steps !== null && steps.length > 0 && !step;

  useEffect(() => {
    if (!finished) return;
    dailyService.finish();
    countMastered().then(setCards);
  }, [finished]);

  const answer = (right: boolean, difficulty?: number) => {
    if (!step) return;
    if (!step.again) dailyService.record(step.item, right, difficulty);
    if (!right) {
      if (!step.again) setMissed((items) => [...items, step.item]);
      // Ask once more before the session ends
      if (!step.again) setSteps((list) => [...(list ?? []), { item: step.item, again: true }]);
    }
  };

  const next = () => {
    setPosition(position + 1);
    setPicked(null);
    setFlipped(false);
  };

  const pick = (index: number) => {
    if (picked !== null || step?.item.kind !== "question") return;
    setPicked(index);
    answer(index === step.item.question.correctAnswer);
  };

  const rate = (difficulty: number) => {
    answer(difficulty > 0, difficulty);
    next();
  };

  if (steps === null) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-default-background">
        <Loader size="large" />
      </div>
    );
  }

  if (steps.length === 0) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-4 bg-default-background px-4 text-center">
        <IconWithBackground size="large" icon={<FeatherBookOpen />} />
        <span className="text-heading-2 font-heading-2 text-default-font">Nothing to practise yet</span>
        <span className="text-body font-body text-subtext-color">Make a study module and your first session will be ready.</span>
        <Button onClick={() => onNavigate?.("home")}>Make a Module</Button>
      </div>
    );
  }

  if (!step) {
    const total = steps.filter((item) => !item.again).length;
    const right = total - missed.length;
    const streak = studyStreak();
    const topics = [...new Set(missed.map((item) => item.topic))];
    return (
      <div className="flex w-full flex-col items-center bg-default-background px-4 md:px-8 py-8 md:py-16">
        <div className="flex w-full max-w-[576px] flex-col items-center gap-8">
          <div className="flex flex-col items-center gap-3 text-center">
            <IconWithBackground size="large" variant="success" icon={<FeatherCheck />} />
            <h1 className="text-heading-1 font-heading-1 text-default-font">Done for today</h1>
            <span className="text-body font-body text-subtext-color">
              You knew {right} of {total} the first time.
            </span>
          </div>

          <div className="grid w-full grid-cols-2 gap-4">
            <div className="flex flex-col items-center gap-1 rounded-md bg-brand-50 px-4 py-6 text-center">
              <span className="text-heading-1 font-heading-1 text-brand-700">{streak}</span>
              <span className="text-body font-body text-default-font">day{streak === 1 ? "" : "s"} in a row</span>
            </div>
            <div className="flex flex-col items-center gap-1 rounded-md bg-brand-50 px-4 py-6 text-center">
              <span className="text-heading-1 font-heading-1 text-brand-700">{cards.mastered}</span>
              <span className="text-body font-body text-default-font">of {cards.total} cards mastered</span>
            </div>
          </div>

          {topics.length > 0 && (
            <div className="flex w-full flex-col items-start gap-3 rounded-md border border-solid border-neutral-border px-4 md:px-6 py-4 md:py-6">
              <span className="text-heading-3 font-heading-3 text-default-font">Coming back tomorrow</span>
              <span className="text-body font-body text-subtext-color">
                {missed.length} you missed, from {topics.join(", ")}.
              </span>
            </div>
          )}

          <div className="flex w-full flex-col sm:flex-row items-center justify-center gap-3">
            <Button className="w-full sm:w-auto" onClick={() => onNavigate?.("home")}>
              Learn Something New
            </Button>
            <Button className="w-full sm:w-auto" variant="neutral-secondary" icon={<FeatherRepeat />} onClick={start}>
              Practise More
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const { item, again } = step;

  return (
    <div className="flex w-full flex-col items-center bg-default-background px-4 md:px-8 py-6 md:py-12">
      <div className="flex w-full max-w-[640px] flex-col items-start gap-6">
        <div className="flex w-full items-center gap-4">
          <Progress value={(position / steps.length) * 100} />
          <span className="flex-none text-caption-bold font-caption-bold text-subtext-color">
            {position + 1} of {steps.length}
          </span>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2">
          <Badge>{item.topic}</Badge>
          {(again || (item.kind === "question" && item.wasMissed)) && (
            <Badge variant="warning" icon={<FeatherRepeat />}>
              {again ? "One more try" : "You missed this before"}
            </Badge>
          )}
        </div>

        {item.kind === "question" ? (
          <>
            <h1 className="text-heading-3 font-heading-3 md:text-heading-2 md:font-heading-2 text-default-font">{item.question.question}</h1>
            <div className="flex w-full flex-col items-start gap-3">
              {item.question.options.map((option, index) => {
                const isAnswer = index === item.question.correctAnswer;
                const tone =
                  picked === null
                    ? "border-neutral-border bg-default-background hover:border-brand-600 hover:bg-brand-50"
                    : isAnswer
                    ? "border-success-600 bg-success-50"
                    : picked === index
                    ? "border-error-600 bg-error-50"
                    : "border-neutral-border bg-default-background";
                return (
                  <button
                    key={option}
                    type="button"
                    className={`flex min-h-[52px] w-full items-center justify-between gap-3 rounded-md border border-solid px-4 py-3 text-left text-body-bold font-body-bold text-default-font ${tone}`}
                    onClick={() => pick(index)}
                    disabled={picked !== null}
                  >
                    {option}
                    {picked !== null && isAnswer && <FeatherCheck className="flex-none text-success-700" aria-label="Correct answer" />}
                    {picked === index && !isAnswer && <FeatherX className="flex-none text-error-700" aria-label="Your answer" />}
                  </button>
                );
              })}
            </div>
            {picked !== null && (
              <div className="flex w-full flex-col items-start gap-4" role="status">
                <span className="text-body-bold font-body-bold text-default-font">
                  {picked === item.question.correctAnswer
                    ? item.wasMissed || again
                      ? "You’ve got it now."
                      : "Correct."
                    : `Not quite. It’s ${item.question.options[item.question.correctAnswer]}.${again ? "" : " You’ll see it again before you finish."}`}
                </span>
                <WhyNote text={item.question.explanation} />
                <Button className="w-full sm:w-auto" iconRight={<FeatherArrowRight />} onClick={next}>
                  Next
                </Button>
              </div>
            )}
          </>
        ) : (
          <>
            <div
              className={`flex min-h-[220px] w-full flex-col items-center justify-center gap-4 rounded-lg border border-solid px-4 md:px-8 py-8 text-center ${
                flipped ? "border-brand-200 bg-brand-50" : "border-neutral-border bg-neutral-50"
              }`}
            >
              <h1 className="text-heading-3 font-heading-3 md:text-heading-2 md:font-heading-2 text-default-font">{item.card.front}</h1>
              {flipped && (
                <span className="w-full border-t border-solid border-brand-200 pt-4 text-body font-body text-default-font">{item.card.back}</span>
              )}
            </div>
            {flipped ? (
              <div className="flex w-full flex-col items-center gap-3">
                <span className="text-body font-body text-subtext-color">Did you remember it?</span>
                <div className="grid w-full grid-cols-3 gap-2">
                  <Button className="w-full" size="large" variant="destructive-secondary" onClick={() => rate(0)}>
                    No
                  </Button>
                  <Button className="w-full" size="large" variant="neutral-secondary" onClick={() => rate(2)}>
                    Almost
                  </Button>
                  <Button className="w-full" size="large" onClick={() => rate(4)}>
                    Yes
                  </Button>
                </div>
              </div>
            ) : (
              <Button className="w-full" size="large" onClick={() => setFlipped(true)}>
                Show Answer
              </Button>
            )}
          </>
        )}
      </div>
    </div>
  );
};
