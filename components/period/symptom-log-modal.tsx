"use client";

import * as React from "react";
import { Droplet, X } from "lucide-react";
import {
  FLOW_OPTIONS,
  MOOD_OPTIONS,
  SYMPTOM_OPTIONS,
} from "@/lib/data/cycle-phases";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SymptomLogModalProps {
  dateStr: string;
  existingData: {
    flow?: string;
    mood?: string;
    symptoms?: string[];
    notes?: string;
  };
  onClose: () => void;
  onSave: (data: {
    flow?: string;
    mood?: string;
    symptoms?: string[];
    notes?: string;
  }) => void;
}

export function SymptomLogModal({
  dateStr,
  existingData,
  onClose,
  onSave,
}: SymptomLogModalProps) {
  const [flow, setFlow] = React.useState(existingData.flow || "none");
  const [mood, setMood] = React.useState(existingData.mood || "");
  const [symptoms, setSymptoms] = React.useState<string[]>(
    existingData.symptoms || []
  );
  const [notes, setNotes] = React.useState(existingData.notes || "");

  const toggleSymptom = (label: string) => {
    setSymptoms((prev) =>
      prev.includes(label) ? prev.filter((s) => s !== label) : [...prev, label]
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-3xl glass-card p-6 shadow-2xl border border-[var(--glass-border)] bg-[var(--bg-card)] max-h-[90vh] overflow-y-auto animate-fade-scale space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--glass-border)]">
          <div>
            <h3 className="text-base font-bold text-[var(--text-primary)]">
              Daily Log • {dateStr}
            </h3>
            <p className="text-xs text-[var(--text-tertiary)]">
              Track flow intensity, body sensations & emotions
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Close daily log"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* 1. Flow Intensity */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-2">
            Flow Intensity
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {FLOW_OPTIONS.map((f) => {
              const isSelected =
                (flow || "").toLowerCase() === f.label.toLowerCase() ||
                (flow || "").toLowerCase() === f.id.toLowerCase();
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFlow(f.label)}
                  className={cn(
                    "p-3 rounded-2xl border text-center transition-all flex flex-col items-center justify-between gap-1.5 active:scale-95 cursor-pointer min-h-[72px]",
                    isSelected
                      ? "border-rose-500 bg-rose-500 text-white font-black shadow-md shadow-rose-500/25 ring-2 ring-rose-300"
                      : "border-[var(--glass-border)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:border-rose-500/40 hover:bg-rose-500/5 font-semibold"
                  )}
                >
                  <div className="flex items-center justify-center gap-0.5 h-5">
                    {f.drops === 0 ? (
                      <span
                        className={cn(
                          "text-xs font-bold",
                          isSelected ? "text-rose-100" : "text-[var(--text-muted)]"
                        )}
                      >
                        —
                      </span>
                    ) : (
                      Array.from({ length: f.drops }).map((_, i) => (
                        <Droplet
                          key={i}
                          className={cn(
                            "h-3.5 w-3.5",
                            isSelected
                              ? "fill-white text-white drop-shadow-xs"
                              : "fill-rose-500 text-rose-500"
                          )}
                        />
                      ))
                    )}
                  </div>
                  <div className="text-center w-full">
                    <p
                      className={cn(
                        "text-xs font-extrabold leading-tight",
                        isSelected ? "text-white" : "text-[var(--text-primary)]"
                      )}
                    >
                      {f.label}
                    </p>
                    <p
                      className={cn(
                        "text-[10px] mt-0.5 leading-none",
                        isSelected ? "text-rose-100" : "text-[var(--text-tertiary)]"
                      )}
                    >
                      {f.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Mood Tracker */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-2">
            Mood & Emotions
          </label>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
            {MOOD_OPTIONS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMood(m.label)}
                className={cn(
                  "p-2 rounded-xl border text-center transition-all flex flex-col items-center cursor-pointer",
                  mood === m.label
                    ? "border-violet-500 bg-violet-500/15 text-violet-600 dark:text-violet-300 font-bold"
                    : "border-[var(--glass-border)] bg-[var(--glass-bg)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                )}
              >
                <span className="text-xl">{m.icon}</span>
                <span className="text-[10px] mt-1 truncate w-full">{m.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* 3. Physical Symptoms */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-2">
            Physical Symptoms
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {SYMPTOM_OPTIONS.map((s) => {
              const isSelected = symptoms.includes(s.label);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => toggleSymptom(s.label)}
                  className={cn(
                    "p-2.5 rounded-xl border text-left transition-all flex items-center gap-2 cursor-pointer",
                    isSelected
                      ? "border-rose-500/50 bg-rose-500/15 text-rose-600 dark:text-rose-400 font-bold"
                      : "border-[var(--glass-border)] bg-[var(--glass-bg)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                  )}
                >
                  <span className="text-base">{s.icon}</span>
                  <span className="text-xs truncate">{s.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. Notes */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
            Personal Notes
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="How are you feeling today? Any specific cravings or physical notes..."
            rows={2}
            className="w-full rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)] p-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500/50 resize-none transition-all"
          />
        </div>

        <div className="pt-3 border-t border-[var(--glass-border)] flex items-center justify-end gap-2">
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() => onSave({ flow, mood, symptoms, notes })}
          >
            Save Daily Log
          </Button>
        </div>
      </div>
    </div>
  );
}
