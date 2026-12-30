import { AppShell, Stack } from "@astryxdesign/core";
import { Route, Routes } from "react-router";
import { Home } from "./pages/Home";
import { NavBar } from "./components/NavBar";


export function App() {
  return(
    <AppShell topNav={<NavBar />} contentPadding={4}>
      <Stack direction="vertical" height="100%" justify="between" gap={6}>
        <Routes>
          <Route path="/" element={<Home />} />
        </Routes>
      </Stack>
    </AppShell>
  );
}