export const AVATARS = [
  { id: "fox", label: "Fox" },
  { id: "owl", label: "Owl" },
  { id: "bear", label: "Bear" },
  { id: "frog", label: "Frog" },
  { id: "cat", label: "Cat" },
  { id: "panda", label: "Panda" },
  { id: "lion", label: "Lion" },
  { id: "penguin", label: "Penguin" },
  { id: "bunny", label: "Bunny" },
  { id: "turtle", label: "Turtle" },
  { id: "star", label: "Star" },
  { id: "rocket", label: "Rocket" },
] as const;

export type AvatarId = (typeof AVATARS)[number]["id"];

export function isAvatarId(value: string): value is AvatarId {
  return AVATARS.some((avatar) => avatar.id === value);
}

export function avatarLabel(id: string): string {
  return AVATARS.find((avatar) => avatar.id === id)?.label ?? "Player";
}
