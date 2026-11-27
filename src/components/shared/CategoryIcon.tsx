"use client";

import { Hammer, Package, Paintbrush, Users, Wrench, Zap } from "lucide-react";
import type { SkillCategory } from "@/types/domain";

export function CategoryIcon({
  slug,
  className = "h-5 w-5",
}: {
  slug: SkillCategory;
  className?: string;
}) {
  switch (slug) {
    case "carpenter":
      return <Hammer className={className} />;
    case "general_helper":
      return <Users className={className} />;
    case "painter":
      return <Paintbrush className={className} />;
    case "plumber":
      return <Wrench className={className} />;
    case "electrician":
      return <Zap className={className} />;
    case "loading_unloading":
      return <Package className={className} />;
  }
}
