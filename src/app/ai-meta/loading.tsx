import { CompListLoading } from '@/components/comps/HomeLoading';

export default function AiMetaLoading() {
  return (
    <div aria-busy className="space-y-4 station-loading select-none">
      <div className="h-16 w-2/3 rounded-md bg-slot" />
      <div className="h-11 rounded-md bg-slot" />
      <CompListLoading />
    </div>
  );
}
