import ResearchView from "./ResearchView";

export default async function ResearchPage({ params }: { params: Promise<{ symbol: string }> }) {
  const { symbol } = await params;
  return <ResearchView symbol={symbol.toUpperCase()} />;
}
