import { Button } from "@/shared/ui/shadcn/button";

export default function Home() {
  return (
    <main className="flex flex-col items-start gap-4 p-8">
      <h1 className="text-2xl font-semibold">Next.js FSD Standard</h1>
      <Button>shadcn Button</Button>
    </main>
  );
}
