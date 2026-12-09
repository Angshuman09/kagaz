"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";
import { WorkspaceState } from "./WorkspaceState";

interface Props {
  children: ReactNode;
}
interface State {
  error: Error | null;
}

export class WorkspaceErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Workspace failed to load", error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex h-dvh bg-[var(--bg)]">
          <WorkspaceState
            role="alert"
            title="Couldn't open this document"
            description="Something went wrong while loading the workspace. Check your connection, then reload."
            actionLabel="Reload"
            onAction={() => window.location.reload()}
          />
        </div>
      );
    }
    return this.props.children;
  }
}
