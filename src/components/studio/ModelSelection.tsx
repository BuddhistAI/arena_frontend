import { useQuery } from "@tanstack/react-query";
import ModelCombobox from "../ModelCombobox";
import { contributionsApi } from "../../api/contributions";
import type { OpenRouterModel } from "../../types/arenaModel";

interface Props {
  id: string;
  models: OpenRouterModel[];
  selected: string[];
  add: (models: OpenRouterModel[]) => void;
  limit: number;
  placeholder?: string;
}

// One search box over the offered models, the most used in public
// evaluations first. Choosing for people is the model assistant's job.
export default function ModelSelection({ id, models, add, placeholder }: Props) {
  const usage = useQuery({
    queryKey: ["platform", "publicModelUsage"],
    queryFn: contributionsApi.publicModelUsage, staleTime: 300_000, retry: false,
  });
  const counts = usage.data ?? {};
  const ordered = [...models].sort((a, b) => (counts[b.id] || 0) - (counts[a.id] || 0));
  return (
    <ModelCombobox id={id} models={ordered} value="" placeholder={placeholder} onChange={modelId => {
      const model = ordered.find(m => m.id === modelId);
      if (model) add([model]);
    }} />
  );
}
