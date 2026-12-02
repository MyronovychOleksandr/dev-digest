/* Route: /skills/:id — the skill list with one skill open. */
"use client";

import React from "react";
import { useParams } from "next/navigation";
import { SkillsView } from "../_components/SkillsView";

export default function SkillPage() {
  const { id } = useParams<{ id: string }>();
  return <SkillsView selectedId={id} />;
}
