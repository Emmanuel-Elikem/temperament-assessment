import { BrowserRouter, Link, Route, Routes } from "react-router"

import { AdminPage } from "@/pages/AdminPage.tsx"
import { ResultPage } from "@/pages/ResultPage.tsx"
import { TestPage } from "@/pages/TestPage.tsx"
import { WelcomePage } from "@/pages/Welcome.tsx"
import { Shell } from "@/components/Shell.tsx"
import { Button } from "@/components/ui/button"

function Missing() {
  return (
    <Shell>
      <h1 className="font-heading text-3xl">That page is not here</h1>
      <p className="mt-2 text-sm text-muted-foreground">The test starts from the church home page.</p>
      <Button className="mt-4" render={<Link to="/" />}>
        Go to the start
      </Button>
    </Shell>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<WelcomePage />} />
        <Route path="/test/:id" element={<TestPage />} />
        <Route path="/result/:id" element={<ResultPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="*" element={<Missing />} />
      </Routes>
    </BrowserRouter>
  )
}
