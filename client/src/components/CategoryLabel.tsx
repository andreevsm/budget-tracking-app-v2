import type { Category } from "@/api/types";

type Props = {
  category: Category | undefined;
  fallback: string;
};

export const CategoryLabel = ({ category, fallback }: Props) => (
  <span className="inline-flex min-w-0 items-center gap-1.5">
    {category?.icon && <span aria-hidden>{category.icon}</span>}
    <span className="truncate">{category?.name ?? fallback}</span>
  </span>
);
