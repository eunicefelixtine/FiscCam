"use client";

import { useState, useTransition } from "react";
import type { AssistantAnswer } from "@/lib/domain/types";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { askAssistantAction } from "@/app/actions/assistant";
import { Alert, Badge, Card, CardHeader } from "@/components/ui";

const EXAMPLES_FR = [
  "Comment choisir mon régime fiscal ?",
  "Quel taux de TVA appliquer ?",
  "Quels documents conserver ?",
];
const EXAMPLES_EN = [
  "How do I choose my tax regime?",
  "Which VAT rate should I apply?",
  "Which documents should I keep?",
];

export function Assistant({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const [pending, startTransition] = useTransition();
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<AssistantAnswer | null>(null);
  const [asked, setAsked] = useState("");
  const [error, setError] = useState<string | null>(null);

  const ask = (value: string) => {
    const trimmed = value.trim();
    if (trimmed.length < 3) {
      setError(dict.assistant.placeholder);
      return;
    }
    setError(null);
    setQuestion(trimmed);
    startTransition(async () => {
      const result = await askAssistantAction({ question: trimmed, locale });
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setAsked(trimmed);
      setAnswer(result.answer);
    });
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_300px] lg:items-start">
      <Card>
        <CardHeader title={dict.assistant.title} subtitle={dict.assistant.subtitle} />
        <div className="card-pad space-y-4">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              ask(question);
            }}
            className="flex flex-col gap-2 sm:flex-row"
          >
            <label className="sr-only" htmlFor="question">
              {dict.assistant.placeholder}
            </label>
            <input
              id="question"
              className="field-input flex-1"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder={dict.assistant.placeholder}
            />
            <button type="submit" className="btn-primary" disabled={pending}>
              {pending ? dict.assistant.thinking : dict.assistant.ask}
            </button>
          </form>

          {error ? <Alert tone="danger">{error}</Alert> : null}

          {!answer && !pending ? (
            <p className="rounded-xl bg-canvas px-4 py-8 text-center text-sm text-muted">
              {dict.assistant.emptyState}
            </p>
          ) : null}

          {answer ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={answer.matched ? "success" : "warning"}>
                  {answer.matched ? dict.assistant.validatedNote : dict.assistant.noMatch}
                </Badge>
                {asked ? <span className="text-xs text-muted">« {asked} »</span> : null}
              </div>

              <div className="rounded-xl border border-line bg-canvas/60 p-4">
                <p className="text-sm leading-relaxed text-ink-soft">
                  {locale === "fr" ? answer.answerFr : answer.answerEn}
                </p>
                {answer.sources.length > 0 ? (
                  <p className="mt-3 text-xs text-muted">
                    {dict.assistant.sources} : {answer.sources.join(" · ")}
                  </p>
                ) : null}
              </div>

              {answer.suggestions.length > 0 ? (
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
                    {dict.assistant.suggestions}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {answer.suggestions.map((suggestion) => (
                      <button
                        key={suggestion.id}
                        type="button"
                        className="rounded-full border border-line bg-surface px-3 py-1.5 text-left text-xs font-medium text-ink-soft hover:border-primary hover:text-primary-dark"
                        onClick={() => ask(locale === "fr" ? suggestion.questionFr : suggestion.questionEn)}
                      >
                        {locale === "fr" ? suggestion.questionFr : suggestion.questionEn}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          <Alert tone="info" title={dict.disclaimer.badge}>
            {dict.assistant.disclaimer}
          </Alert>
        </div>
      </Card>

      <Card className="card-pad">
        <h2 className="text-sm font-semibold">{dict.assistant.examples}</h2>
        <div className="mt-3 space-y-2">
          {(locale === "fr" ? EXAMPLES_FR : EXAMPLES_EN).map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => ask(example)}
              className="block w-full rounded-xl border border-line bg-surface px-3 py-2 text-left text-xs text-ink-soft hover:border-primary hover:text-primary-dark"
            >
              {example}
            </button>
          ))}
        </div>
        <p className="mt-4 text-xs leading-relaxed text-muted">{dict.assistant.validatedNote}</p>
      </Card>
    </div>
  );
}
