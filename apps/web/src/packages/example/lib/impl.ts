const GREETING_PREFIX = "Hello";

export const buildGreeting = (name: string): string => {
  const trimmed = name.trim();
  const target = trimmed.length > 0 ? trimmed : "stranger";

  return `${GREETING_PREFIX}, ${target}!`;
};
