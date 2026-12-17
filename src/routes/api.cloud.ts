import {createFileRoute} from "@tanstack/react-router"
import {cloud} from "../lib/cloud.server"
export const Route=createFileRoute("/api/cloud")({
 server:{handlers:{POST:({request})=>cloud(request),OPTIONS:({request})=>cloud(request)}}
})
