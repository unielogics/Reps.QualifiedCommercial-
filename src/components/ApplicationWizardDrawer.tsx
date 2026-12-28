"use client";
import Drawer from "./Drawer";
import FieldApplicationForm from "./FieldApplicationForm";

export default function ApplicationWizardDrawer({ onClose, onMinimize, minimized = false }: { onClose: () => void; onMinimize?: () => void; minimized?: boolean }) {
  return <Drawer title="Start UltraFlex application" onClose={onClose} onMinimize={onMinimize} minimized={minimized} width={920} dismissOnBackdrop={false} bodyClassName="fieldApplicationBody">
    <FieldApplicationForm onClose={onClose} />
  </Drawer>;
}
