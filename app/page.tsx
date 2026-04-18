import { Button } from "@/components/ui/button"

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24">
      <div className="text-center space-y-6">
        <h1 className="text-4xl font-bold">Atlas</h1>
        <p className="text-gray-600">Your study schedule recovery system</p>
        <Button>
          Test Button
        </Button>
      </div>
    </main>
  )
}