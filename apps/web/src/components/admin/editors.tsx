"use client";

import { useState, type KeyboardEvent } from "react";
import type { FaqItem, SocialLink, TextBlock } from "@company/shared";

/** Tag/chip input for technologies, skills, features and outcomes. */
export function ChipEditor({
  idPrefix,
  label,
  values,
  onChange,
  placeholder = "Type a value and press Enter",
  helpText,
}: {
  idPrefix: string;
  label: string;
  values: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
  helpText?: string;
}) {
  const [draft, setDraft] = useState("");

  const commit = (raw: string) => {
    const additions = raw
      .split(/[,\n]+/)
      .map((item) => item.trim())
      .filter(Boolean);
    if (additions.length === 0) return;
    const next = [...values];
    for (const item of additions) {
      if (!next.includes(item)) next.push(item);
    }
    onChange(next);
    setDraft("");
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      commit(draft);
    } else if (event.key === "Backspace" && draft === "" && values.length > 0) {
      onChange(values.slice(0, -1));
    }
  };

  return (
    <div className="form-field">
      <label htmlFor={`${idPrefix}-input`}>{label}</label>
      <div className="chip-editor">
        {values.map((value, index) => (
          <span className="chip" key={`${value}-${index}`}>
            {value}
            <button
              type="button"
              aria-label={`Remove ${value}`}
              onClick={() => onChange(values.filter((_, itemIndex) => itemIndex !== index))}
            >
              ×
            </button>
          </span>
        ))}
        <input
          id={`${idPrefix}-input`}
          className="chip-input"
          value={draft}
          placeholder={values.length === 0 ? placeholder : "Add another…"}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKeyDown}
          onBlur={() => commit(draft)}
        />
      </div>
      <p className="field-hint">{helpText ?? "Press Enter or comma to add. Backspace removes the last item when empty."}</p>
    </div>
  );
}

/** Ordered list editor for title/body text blocks. */
export function TextBlockEditor({
  idPrefix,
  label,
  description,
  values,
  onChange,
  titlePlaceholder = "Title",
  bodyPlaceholder = "Body",
  addLabel = "Add block",
}: {
  idPrefix: string;
  label: string;
  description?: string;
  values: TextBlock[];
  onChange: (values: TextBlock[]) => void;
  titlePlaceholder?: string;
  bodyPlaceholder?: string;
  addLabel?: string;
}) {
  const update = (index: number, patch: Partial<TextBlock>) => {
    onChange(values.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  };
  return (
    <div className="form-field form-field-full">
      <div className="form-section-head" style={{ padding: 0 }}>
        <span className="form-label">{label}</span>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => onChange([...values, { title: "", body: "" }])}
        >
          {addLabel}
        </button>
        {description ? <p>{description}</p> : null}
      </div>
      {values.length === 0 ? <p className="field-hint">No blocks yet.</p> : null}
      <div className="list-editor">
        {values.map((item, index) => (
          <div className="list-editor-row" key={index}>
            <input
              className="input"
              aria-label={`${titlePlaceholder} ${index + 1}`}
              placeholder={titlePlaceholder}
              value={item.title}
              onChange={(event) => update(index, { title: event.target.value })}
            />
            <textarea
              className="textarea textarea-sm"
              aria-label={`${bodyPlaceholder} ${index + 1}`}
              placeholder={bodyPlaceholder}
              value={item.body}
              onChange={(event) => update(index, { body: event.target.value })}
            />
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              aria-label={`Remove ${label.toLowerCase()} item ${index + 1}`}
              onClick={() => onChange(values.filter((_, i) => i !== index))}
            >
              Remove
            </button>
          </div>
        ))}
      </div>
      <span className="sr-only" id={`${idPrefix}-hint`}>
        {description ?? label}
      </span>
    </div>
  );
}

export function FaqEditor({
  values,
  onChange,
}: {
  values: FaqItem[];
  onChange: (values: FaqItem[]) => void;
}) {
  const update = (index: number, patch: Partial<FaqItem>) => {
    onChange(values.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  };
  return (
    <div className="form-field form-field-full">
      <div className="form-section-head" style={{ padding: 0 }}>
        <span className="form-label">FAQs</span>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => onChange([...values, { question: "", answer: "" }])}
        >
          Add FAQ
        </button>
      </div>
      {values.length === 0 ? <p className="field-hint">No FAQs yet.</p> : null}
      <div className="list-editor">
        {values.map((item, index) => (
          <div className="list-editor-row" key={index}>
            <input
              className="input"
              aria-label={`Question ${index + 1}`}
              placeholder="Question"
              value={item.question}
              onChange={(event) => update(index, { question: event.target.value })}
            />
            <textarea
              className="textarea textarea-sm"
              aria-label={`Answer ${index + 1}`}
              placeholder="Answer"
              value={item.answer}
              onChange={(event) => update(index, { answer: event.target.value })}
            />
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              aria-label={`Remove FAQ ${index + 1}`}
              onClick={() => onChange(values.filter((_, i) => i !== index))}
            >
              Remove
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SocialsEditor({
  values,
  onChange,
}: {
  values: SocialLink[];
  onChange: (values: SocialLink[]) => void;
}) {
  const update = (index: number, patch: Partial<SocialLink>) => {
    onChange(values.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  };
  return (
    <div className="form-field form-field-full">
      <div className="form-section-head" style={{ padding: 0 }}>
        <span className="form-label">Social links</span>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => onChange([...values, { label: "", url: "" }])}
        >
          Add link
        </button>
      </div>
      {values.length === 0 ? <p className="field-hint">No social links yet.</p> : null}
      <div className="list-editor">
        {values.map((item, index) => (
          <div className="list-editor-row two-col" key={index}>
            <input
              className="input"
              aria-label={`Social label ${index + 1}`}
              placeholder="Label (e.g. LinkedIn)"
              value={item.label}
              onChange={(event) => update(index, { label: event.target.value })}
            />
            <input
              className="input"
              aria-label={`Social URL ${index + 1}`}
              placeholder="https://…"
              value={item.url}
              onChange={(event) => update(index, { url: event.target.value })}
            />
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              aria-label={`Remove social link ${index + 1}`}
              onClick={() => onChange(values.filter((_, i) => i !== index))}
            >
              Remove
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

/** A single-line list editor for simple link lists. */
export function LineListEditor({
  label,
  values,
  onChange,
  placeholder = "https://…",
  addLabel = "Add item",
}: {
  label: string;
  values: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
  addLabel?: string;
}) {
  return (
    <div className="form-field form-field-full">
      <div className="form-section-head" style={{ padding: 0 }}>
        <span className="form-label">{label}</span>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => onChange([...values, ""])}
        >
          {addLabel}
        </button>
      </div>
      {values.length === 0 ? <p className="field-hint">No items yet.</p> : null}
      <div className="list-editor">
        {values.map((value, index) => (
          <div className="list-editor-row one-col" key={index}>
            <input
              className="input"
              aria-label={`${label} item ${index + 1}`}
              placeholder={placeholder}
              value={value}
              onChange={(event) =>
                onChange(values.map((item, i) => (i === index ? event.target.value : item)))
              }
            />
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              aria-label={`Remove ${label.toLowerCase()} item ${index + 1}`}
              onClick={() => onChange(values.filter((_, i) => i !== index))}
            >
              Remove
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
