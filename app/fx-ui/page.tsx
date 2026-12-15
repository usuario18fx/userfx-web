"use client";

import FXThemeProvider from "../../components/FX-UI/FXThemeProvider";
import { Button } from "@astryxdesign/core/Button";

export default function FXUIPage() {
return (
<FXThemeProvider>
<main style={{ minHeight: "100vh", background: "#050505", color: "#C0C0C0", padding: 32 }}>
<h1>
FX-UI · Design System
</h1>
<Button label="FX-ROOMCALL" variant="primary" />
<Button label="ACCESSHUB" variant="secondary" />
<Button label="VAULT" variant="ghost" />
</main>
</FXThemeProvider>
);
}
