import type { Metadata } from "next";
import { categoryMetadata, CategoryPage } from "@/components/categories/category-page";

export const revalidate = 3600;
export const generateStaticParams = () => [];
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return categoryMetadata(`/pilgrimage-tours/${(await params).slug}`);
}
export default async function Page({ params }: Props) {
  return <CategoryPage path={`/pilgrimage-tours/${(await params).slug}`} />;
}
