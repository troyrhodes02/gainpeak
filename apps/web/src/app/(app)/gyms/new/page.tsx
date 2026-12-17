import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { GymForm } from "@/components/gyms/gym-form";

export const metadata = { title: "Add gym · GainPeak" };

export default function NewGymPage() {
  return (
    <section className="space-y-6">
      <Link
        href="/gyms"
        className="inline-flex items-center gap-1 text-sm text-text-secondary hover:text-foreground"
      >
        <ChevronLeft aria-hidden className="size-4" />
        Gyms
      </Link>
      <h1 className="text-[23px] leading-7 font-medium tracking-[-0.022em]">
        Add gym
      </h1>
      <GymForm />
    </section>
  );
}
