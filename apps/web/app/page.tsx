import WorkoutForm from "@/app/ui/workout-form";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-xl px-4 py-8">
      <h1 className="mb-8 text-2xl font-bold">Build your workout</h1>
      <WorkoutForm />
    </main>
  );
}
