import { ReferrerPortalView } from '@/components/public/ReferrerPortalView';

interface PortalPageProps {
  searchParams: Promise<{ ref?: string }>;
}

export default async function PortalPage({ searchParams }: PortalPageProps) {
  const { ref } = await searchParams;
  return <ReferrerPortalView initialRef={ref} />;
}
