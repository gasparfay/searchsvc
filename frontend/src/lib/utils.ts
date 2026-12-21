import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function shortId(id: string): string {
  if (!id) return "—";
  return id.length > 8 ? `#${id.slice(-8)}` : id;
}
