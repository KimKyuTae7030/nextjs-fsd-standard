/** 쿼리 키 — GET 만 등록한다. 상위 키로 무효화하면 하위가 모두 다시 받아진다 (invalidateQueries({ queryKey: userKeys.all })) */
export const userKeys = {
  all: ["user"] as const,
  me: () => [...userKeys.all, "me"] as const,
};
