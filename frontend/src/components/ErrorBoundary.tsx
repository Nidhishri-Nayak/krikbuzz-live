import { Component, ReactNode } from 'react'

export default class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="max-w-md mx-auto text-center px-4 py-16">
        <p className="text-white/60 mb-4">This page could not load.</p>
        <button onClick={() => window.location.reload()} className="btn-secondary text-sm py-2 px-4">
          Retry
        </button>
      </div>
    )
  }
}
