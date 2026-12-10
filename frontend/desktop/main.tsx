import { createRoot } from "react-dom/client"
import ScreenTimeApp from "@/app/page"
import "@/app/globals.css"
import "./fonts.css"

createRoot(document.getElementById("root")!).render(<ScreenTimeApp />)
