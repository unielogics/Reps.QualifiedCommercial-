"use client";
import { useState } from "react";
import { ULTRAFLEX, programName } from "@/lib/fieldDesk";
import Drawer from "./Drawer";
import FieldApplicationForm from "./FieldApplicationForm";

export default function ApplicationWizardDrawer({ onClose, onMinimize, minimized = false }: { onClose: () => void; onMinimize?: () => void; minimized?: boolean }) {
  const [program,setProgram] = useState(ULTRAFLEX);
  return <Drawer title={programName(program)+" application"} onClose={onClose} onMinimize={onMinimize} minimized={minimized} width={920} dismissOnBackdrop={false} bodyClassName="fieldApplicationBody">
    <FieldApplicationForm program={program} setProgram={setProgram} onClose={onClose} />
  </Drawer>;
}
