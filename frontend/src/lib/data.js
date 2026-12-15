import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { api } from "./api";

export function useData(path, enabled = true) {
  return useQuery({ queryKey: ["ledger", path], queryFn: () => api.get(path), enabled });
}
export const useGroups = () => useData("/groups");
export function useSave(mutationFn, done) {
  const client = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: async (data) => {
      await client.invalidateQueries({ queryKey: ["ledger"] });
      await done?.(data);
    },
  });
}
export const currencies = ["INR", "USD", "EUR", "GBP"];
export const categories = [
  "Food",
  "Travel",
  "Home",
  "Utilities",
  "Entertainment",
  "Shopping",
  "Health",
  "Other",
];
export const groupPath = (g) => "/app/groups/" + g._id;
export const people = (g) => g.members.map((m) => m.user).filter(Boolean);
export const formData = (form) => Object.fromEntries(new FormData(form));
export const today = () => {
  const d = new Date();
  return new Date(+d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
export { minor } from "./split";
export function nameOf(person, user) {
  return person ? (person._id === user._id ? "You" : person.name) : "Former member";
}
