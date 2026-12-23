"use client";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Select } from "@/components/ui/select";
import { t, categoryName } from "@/lib/locale";
import { Children, useEffect, useState, type ReactNode } from "react";
export function Filters({
  categories,
  children,
}: {
  categories: string[];
  children: ReactNode;
}) {
  const [filter, set] = useState("Tous");
  const count = categories.filter(
    (x) => filter === "Tous" || x === filter,
  ).length;
  return (
    <div data-filter={filter}>
      <ToggleGroup
        className="filters"
        label={t("Filtrer les cours", "Filter classes")}
        value={filter}
        onValueChange={set}
      >
        {["Tous", ...new Set(categories)].map((name) => (
          <ToggleGroupItem key={name} value={name}>
            {categoryName(name)}
          </ToggleGroupItem>
        ))}
        <span role="status">
          {count}{" "}
          {count === 1
            ? t("discipline", "discipline")
            : t("disciplines", "disciplines")}
        </span>
      </ToggleGroup>
      {children}
    </div>
  );
}

const cycling = t("Bike", "Cycling");
const strength = t("Renforcement", "Strength");
const subjects: Record<string, string[]> = {
  ruth: ["Pilates", "Reformer"],
  gael: [t("Préparation sportive", "Sports performance")],
  adrien: [cycling, strength],
  petra: ["Yoga"],
  maxime: [t("Course", "Running"), cycling],
  leonie: ["Cardio", cycling],
  coline: ["Pilates"],
  daniele: [t("Danse", "Dance"), strength],
  sergio: [cycling, strength, "Pilates"],
  sebastien: [strength],
  mateo: [cycling, strength],
  elodie: ["Yoga", "Pilates"],
};
export function TeamFilter({
  people,
  children,
}: {
  people: string[][];
  children: ReactNode;
}) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const [topic, setTopic] = useState("");
  const [language, setLanguage] = useState("");
  const data = people.map(([id, , , languages]) => [
    subjects[id] ?? [],
    languages.split(", ").map((l) => l[0].toUpperCase() + l.slice(1)),
  ]);
  const visible = Children.toArray(children).filter(
    (_, i) =>
      (!topic || data[i][0].includes(topic)) &&
      (!language || data[i][1].includes(language)),
  );
  return (
    <>
      <div className="directory">
        {[t("Spécialité", "Speciality"), t("Langue", "Language")].map(
          (label, i) => (
            <label key={label} className="pick">
              {label}
              <Select
                label={label}
                disabled={!ready}
                value={i ? language : topic}
                onValueChange={i ? setLanguage : setTopic}
                options={[
                  { value: "", label: t("Toutes", "All") },
                  ...[...new Set(data.flatMap((row) => row[i]))]
                    .sort()
                    .map((v) => ({ value: v, label: v })),
                ]}
              />
            </label>
          ),
        )}
        <span role="status">
          {visible.length === 0
            ? t(
                "Aucun profil pour ces critères",
                "No coaches match these filters",
              )
            : visible.length === 1
              ? "1 coach"
              : visible.length + t(" coachs", " coaches")}
        </span>
        <Button
          variant="plain"
          hidden={!language && !topic}
          onClick={() => {
            setLanguage("");
            setTopic("");
          }}
        >
          {t("Tout afficher", "Show all")}
        </Button>
      </div>
      <div className="profiles staff">{visible}</div>
    </>
  );
}
