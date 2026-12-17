import { createFileRoute } from "@tanstack/react-router"
import { PaceApp } from "@/components/pace/pace-app"

export const Route = createFileRoute("/")({
  component: Home,
})

function Home() {
  return <PaceApp />
}
